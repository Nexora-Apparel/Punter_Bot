import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { inArray, eq, sql } from "drizzle-orm";
import { getDatabase } from "@/lib/db";
import {
  competitions,
  imports,
  modelStateSnapshots,
  modelVersions,
  sources,
  teams
} from "@/lib/db/schema";

type SeedSummary = {
  model: string;
  trainedThrough: string;
  trainingRows: number;
  competitions: number;
  teams: number;
  ensembleEloWeight: number;
  eloK: number;
  eloHomeAdvantage: number;
  halfLifeDays: number;
  shrinkGames: number;
  baseHomeGoals: number;
  baseAwayGoals: number;
  bttsPublicationApproved?: boolean;
  metrics?: Record<string, unknown>;
  bttsCalibration?: Record<string, unknown>;
  sourceMerge?: Record<string, unknown>;
};

type SeedCompetition = {
  leagueHomeGoals: number;
  leagueAwayGoals: number;
  drawRate: number;
  matchesEffective: number;
  teams: Record<string, Record<string, number>>;
};

type SeedArtifact = {
  summary: SeedSummary;
  modelState: Record<string, SeedCompetition>;
  validationSummary?: Record<string, unknown>;
  holdoutSummary?: Record<string, unknown>;
  sourceMerge?: Record<string, unknown>;
};

const PREVIEW_MARKER = "punter_preview_branch_probe";
const CHUNK_SIZE = 400;

function assertFinite(value: unknown, label: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("Historical model seed contains an invalid " + label + ".");
  }
}

function validateSeed(value: unknown): SeedArtifact {
  if (!value || typeof value !== "object") throw new Error("Historical model seed is not an object.");
  const artifact = value as Partial<SeedArtifact>;
  const summary = artifact.summary;
  const state = artifact.modelState;
  if (!summary || !state || typeof state !== "object") throw new Error("Historical model seed is missing summary or model state.");
  if (!summary.model || !/^\d{4}-\d{2}-\d{2}$/.test(summary.trainedThrough ?? "")) {
    throw new Error("Historical model seed metadata is invalid.");
  }
  for (const key of ["trainingRows", "competitions", "teams", "ensembleEloWeight", "eloK", "eloHomeAdvantage", "halfLifeDays", "shrinkGames", "baseHomeGoals", "baseAwayGoals"] as const) {
    assertFinite(summary[key], "summary." + key);
  }
  const entries = Object.entries(state);
  if (entries.length !== summary.competitions || entries.length === 0) {
    throw new Error("Historical model seed competition count does not match its metadata.");
  }
  let teamCount = 0;
  for (const [competition, item] of entries) {
    if (!competition || !item || typeof item.teams !== "object" || !item.teams) {
      throw new Error("Historical model seed contains an invalid competition state.");
    }
    assertFinite(item.leagueHomeGoals, competition + ".leagueHomeGoals");
    assertFinite(item.leagueAwayGoals, competition + ".leagueAwayGoals");
    assertFinite(item.drawRate, competition + ".drawRate");
    assertFinite(item.matchesEffective, competition + ".matchesEffective");
    for (const [team, ratings] of Object.entries(item.teams)) {
      if (!team || !ratings || typeof ratings !== "object") throw new Error("Historical model seed contains an invalid team state.");
      for (const [field, rating] of Object.entries(ratings)) assertFinite(rating, competition + "." + team + "." + field);
      teamCount += 1;
    }
  }
  if (teamCount !== summary.teams) {
    throw new Error("Historical model seed team count does not match its metadata.");
  }
  return artifact as SeedArtifact;
}

function fingerprintSeed(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

function versionForSeed(artifact: SeedArtifact, fingerprint: string): string {
  const version = artifact.summary.model + "-r" + fingerprint.slice(0, 12);
  if (version.length > 80) throw new Error("Historical model version exceeds the database limit.");
  return version;
}

function configurationForSeed(artifact: SeedArtifact, fingerprint: string): Record<string, unknown> {
  return {
    trainedThrough: artifact.summary.trainedThrough,
    trainingRows: artifact.summary.trainingRows,
    competitions: artifact.summary.competitions,
    teams: artifact.summary.teams,
    ensembleEloWeight: artifact.summary.ensembleEloWeight,
    eloK: artifact.summary.eloK,
    eloHomeAdvantage: artifact.summary.eloHomeAdvantage,
    halfLifeDays: artifact.summary.halfLifeDays,
    shrinkGames: artifact.summary.shrinkGames,
    baseHomeGoals: artifact.summary.baseHomeGoals,
    baseAwayGoals: artifact.summary.baseAwayGoals,
    bttsCalibration: artifact.summary.bttsCalibration,
    bttsPublicationApproved: artifact.summary.bttsPublicationApproved === true,
    sourceMerge: artifact.sourceMerge ?? artifact.summary.sourceMerge,
    validationSummary: artifact.validationSummary ?? null,
    holdoutSummary: artifact.holdoutSummary ?? artifact.summary.metrics ?? null,
    seedFingerprint: fingerprint,
    competitionMappingRevision: "cup-isolation-v2"
  };
}

function sourceCoverageForSeed(artifact: SeedArtifact, fingerprint: string): Record<string, unknown> {
  return {
    archive: "openfootball+world-football-database",
    trainingRows: artifact.summary.trainingRows,
    trainingCutoff: artifact.summary.trainedThrough,
    seedFingerprint: fingerprint,
    competitionMappingRevision: "cup-isolation-v2"
  };
}

/**
 * Bootstrap the pre-trained historical model only on the explicitly marked Neon
 * Preview branch. Production already has its own model version and is never seeded
 * by this fallback.
 */
export async function seedPreviewModelIfEmpty(): Promise<boolean> {
  const db = getDatabase();
  const [marker] = await db.select({ id: sources.id })
    .from(sources).where(eq(sources.code, PREVIEW_MARKER)).limit(1);
  if (!marker) return false;

  const [existing] = await db.select({ id: modelVersions.id })
    .from(modelVersions).limit(1);
  if (existing) return false;

  const filePath = path.join(process.cwd(), "data", "model-state-seed.json");
  const raw = await readFile(filePath, "utf8");
  const artifact = validateSeed(JSON.parse(raw));
  const fingerprint = fingerprintSeed(raw);
  const modelVersion = versionForSeed(artifact, fingerprint);
  const competitionNames = Object.keys(artifact.modelState);
  const teamValues = competitionNames.flatMap((competition) =>
    Object.keys(artifact.modelState[competition].teams).map((team) => ({
      canonicalName: competition + "::" + team,
      countryCode: null as string | null
    }))
  );

  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(731904221)`);

    const [currentMarker] = await tx.select({ id: sources.id })
      .from(sources).where(eq(sources.code, PREVIEW_MARKER)).limit(1);
    if (!currentMarker) throw new Error("Preview database marker disappeared; model seed was not applied.");

    const [currentModel] = await tx.select({ id: modelVersions.id })
      .from(modelVersions).limit(1);
    if (currentModel) return;

    const existingCompetitions = await tx.select({ canonicalName: competitions.canonicalName })
      .from(competitions).where(inArray(competitions.canonicalName, competitionNames));
    const existingCompetitionNames = new Set(existingCompetitions.map((item) => item.canonicalName));
    const missingCompetitions = competitionNames
      .filter((name) => !existingCompetitionNames.has(name))
      .map((canonicalName) => ({ canonicalName, countryCode: null }));

    for (let offset = 0; offset < missingCompetitions.length; offset += CHUNK_SIZE) {
      await tx.insert(competitions).values(missingCompetitions.slice(offset, offset + CHUNK_SIZE));
    }

    for (let offset = 0; offset < teamValues.length; offset += CHUNK_SIZE) {
      await tx.insert(teams).values(teamValues.slice(offset, offset + CHUNK_SIZE)).onConflictDoNothing();
    }

    const competitionRows = await tx.select({
      id: competitions.id,
      canonicalName: competitions.canonicalName
    }).from(competitions).where(inArray(competitions.canonicalName, competitionNames));
    const competitionIds = new Map(competitionRows.map((item) => [item.canonicalName, item.id]));
    if (competitionIds.size !== competitionNames.length) {
      throw new Error("Not all historical model competitions could be resolved.");
    }

    const [version] = await tx.insert(modelVersions).values({
      version: modelVersion,
      codeRevision: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
      configuration: configurationForSeed(artifact, fingerprint),
      validationSummary: artifact.validationSummary ?? null
    }).returning({ id: modelVersions.id });
    if (!version) throw new Error("Unable to create initial Preview model version.");

    const trainedThrough = new Date(artifact.summary.trainedThrough + "T23:59:59.000Z");
    const snapshots = competitionNames.map((competition) => ({
      modelVersionId: version.id,
      competitionId: competitionIds.get(competition)!,
      trainedThrough,
      state: artifact.modelState[competition],
      sourceCoverage: sourceCoverageForSeed(artifact, fingerprint)
    }));

    for (let offset = 0; offset < snapshots.length; offset += 100) {
      await tx.insert(modelStateSnapshots).values(snapshots.slice(offset, offset + 100)).onConflictDoNothing();
    }

    await tx.insert(imports).values({
      fileName: "data/model-state-seed.json",
      status: "completed",
      rowsRead: artifact.summary.trainingRows,
      rowsAccepted: snapshots.length,
      rowsRejected: 0,
      validationReport: {
        kind: "historical-model-state-bootstrap",
        modelVersion,
        trainedThrough: artifact.summary.trainedThrough,
        trainingRows: artifact.summary.trainingRows,
        competitionCount: competitionNames.length,
        teamCount: teamValues.length,
        sourceMerge: artifact.sourceMerge ?? artifact.summary.sourceMerge,
        seedFingerprint: fingerprint
      }
    });
  });

  return true;
}


/**
 * Installs a newly fingerprinted historical seed on the marked Preview branch
 * or on a Vercel Production runtime connected to the unmarked Production DB.
 * Existing model versions and their predictions remain immutable. Refresh writes
 * competition rows and snapshots only; it does not bulk-import fixtures.
 */
export async function refreshRuntimeModelFromSeed(): Promise<boolean> {
  const db = getDatabase();
  const [marker] = await db.select({ id: sources.id })
    .from(sources).where(eq(sources.code, PREVIEW_MARKER)).limit(1);
  const isPreviewDatabase = Boolean(marker);
  const isProductionRuntime = process.env.VERCEL_ENV === "production";
  // A marked Preview database is never refreshed by a Production deployment,
  // and an unmarked database is never refreshed by Preview or local runtimes.
  if (isPreviewDatabase === isProductionRuntime) return false;

  const filePath = path.join(process.cwd(), "data", "model-state-seed.json");
  const raw = await readFile(filePath, "utf8");
  const artifact = validateSeed(JSON.parse(raw));
  const fingerprint = fingerprintSeed(raw);
  const modelVersion = versionForSeed(artifact, fingerprint);
  const [alreadyInstalled] = await db.select({ id: modelVersions.id })
    .from(modelVersions).where(eq(modelVersions.version, modelVersion)).limit(1);
  if (alreadyInstalled) return false;

  const [currentModel] = await db.select({ id: modelVersions.id }).from(modelVersions).limit(1);
  if (!currentModel) return seedPreviewModelIfEmpty();

  let refreshed = false;
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(731904221)`);

    const [currentMarker] = await tx.select({ id: sources.id })
      .from(sources).where(eq(sources.code, PREVIEW_MARKER)).limit(1);
    if (isPreviewDatabase && !currentMarker) throw new Error("Preview database marker disappeared; model refresh was not applied.");
    if (!isPreviewDatabase && currentMarker) throw new Error("Production database marker changed; model refresh was not applied.");

    const [existingVersion] = await tx.select({ id: modelVersions.id })
      .from(modelVersions).where(eq(modelVersions.version, modelVersion)).limit(1);
    if (existingVersion) return;

    const competitionNames = Object.keys(artifact.modelState);
    const existingCompetitions = await tx.select({ canonicalName: competitions.canonicalName })
      .from(competitions).where(inArray(competitions.canonicalName, competitionNames));
    const existingNames = new Set(existingCompetitions.map((item) => item.canonicalName));
    const missingCompetitions = competitionNames.filter((name) => !existingNames.has(name))
      .map((canonicalName) => ({ canonicalName, countryCode: null }));
    for (let offset = 0; offset < missingCompetitions.length; offset += CHUNK_SIZE) {
      await tx.insert(competitions).values(missingCompetitions.slice(offset, offset + CHUNK_SIZE));
    }

    const competitionRows = await tx.select({
      id: competitions.id,
      canonicalName: competitions.canonicalName
    }).from(competitions).where(inArray(competitions.canonicalName, competitionNames));
    const competitionIds = new Map(competitionRows.map((item) => [item.canonicalName, item.id]));
    if (competitionIds.size !== competitionNames.length) {
      throw new Error("Not all refreshed historical model competitions could be resolved.");
    }

    const [version] = await tx.insert(modelVersions).values({
      version: modelVersion,
      codeRevision: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
      configuration: configurationForSeed(artifact, fingerprint),
      validationSummary: artifact.validationSummary ?? null
    }).returning({ id: modelVersions.id });
    if (!version) throw new Error("Unable to create refreshed Preview model version.");

    const trainedThrough = new Date(artifact.summary.trainedThrough + "T23:59:59.000Z");
    const snapshots = competitionNames.map((competition) => ({
      modelVersionId: version.id,
      competitionId: competitionIds.get(competition)!,
      trainedThrough,
      state: artifact.modelState[competition],
      sourceCoverage: sourceCoverageForSeed(artifact, fingerprint)
    }));
    for (let offset = 0; offset < snapshots.length; offset += 100) {
      await tx.insert(modelStateSnapshots).values(snapshots.slice(offset, offset + 100)).onConflictDoNothing();
    }

    await tx.insert(imports).values({
      fileName: "data/model-state-seed.json",
      status: "completed",
      rowsRead: artifact.summary.trainingRows,
      rowsAccepted: snapshots.length,
      rowsRejected: 0,
      validationReport: {
        kind: "historical-model-state-refresh",
        modelVersion,
        trainedThrough: artifact.summary.trainedThrough,
        trainingRows: artifact.summary.trainingRows,
        competitionCount: competitionNames.length,
        teamCount: artifact.summary.teams,
        seedFingerprint: fingerprint,
        sourceMerge: artifact.sourceMerge ?? artifact.summary.sourceMerge
      }
    });
    refreshed = true;
  });
  return refreshed;
}
