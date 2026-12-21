import { desc, eq } from "drizzle-orm";
import { getDatabase } from "@/lib/db";
import { competitions, modelStateSnapshots, modelVersions } from "@/lib/db/schema";
import type { CompetitionStrength, HistoricalModelArtifact } from "@/lib/domain/predictor";
import { seedPreviewModelIfEmpty } from "@/lib/model/seed-preview";

function normalizeCompetitionKey(value: string): string {
  return value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function numericConfig(config: Record<string, unknown>, key: string, fallback: number): number {
  const value = Number(config[key]);
  return Number.isFinite(value) ? value : fallback;
}

export type LoadedHistoricalModel = {
  modelVersionId: number;
  artifact: HistoricalModelArtifact;
};

export async function loadLatestHistoricalModel(): Promise<LoadedHistoricalModel> {
  const db = getDatabase();
  let [model] = await db.select({
    id: modelVersions.id,
    version: modelVersions.version,
    configuration: modelVersions.configuration,
    validationSummary: modelVersions.validationSummary
  }).from(modelVersions).orderBy(desc(modelVersions.createdAt), desc(modelVersions.id)).limit(1);

  if (!model) {
    await seedPreviewModelIfEmpty();
    [model] = await db.select({
      id: modelVersions.id,
      version: modelVersions.version,
      configuration: modelVersions.configuration,
      validationSummary: modelVersions.validationSummary
    }).from(modelVersions).orderBy(desc(modelVersions.createdAt)).limit(1);
  }
  if (!model) throw new Error("No trained PUNTER AI model version is stored in the database.");
  const config = model.configuration as Record<string, unknown>;
  const snapshots = await db.select({
    competition: competitions.canonicalName,
    trainedThrough: modelStateSnapshots.trainedThrough,
    state: modelStateSnapshots.state
  }).from(modelStateSnapshots).innerJoin(
    competitions, eq(modelStateSnapshots.competitionId, competitions.id)
  ).where(eq(modelStateSnapshots.modelVersionId, model.id));

  const modelState: Record<string, CompetitionStrength> = {};
  let latestTrainedThrough = "";
  for (const snapshot of snapshots) {
    modelState[normalizeCompetitionKey(snapshot.competition)] = snapshot.state as CompetitionStrength;
    const trainedThrough = snapshot.trainedThrough.toISOString().slice(0, 10);
    if (trainedThrough > latestTrainedThrough) latestTrainedThrough = trainedThrough;
  }

  if (Object.keys(modelState).length === 0) {
    throw new Error("The latest model version has no competition state snapshots.");
  }

  const configuredTrainingDate = typeof config.trainedThrough === "string" ? config.trainedThrough : "";
  const validationSummary = (config.validationSummary ?? model.validationSummary ?? undefined) as Record<string, unknown> | undefined;
  const holdoutSummary = (config.holdoutSummary ?? undefined) as Record<string, unknown> | undefined;
  const artifact: HistoricalModelArtifact = {
    summary: {
      model: model.version,
      trainedThrough: configuredTrainingDate || latestTrainedThrough,
      ensembleEloWeight: numericConfig(config, "ensembleEloWeight", 0.5),
      eloK: numericConfig(config, "eloK", 20),
      eloHomeAdvantage: numericConfig(config, "eloHomeAdvantage", 0),
      dixonColesRho: numericConfig(config, "dixonColesRho", 0),
      bttsPublicationApproved: config.bttsPublicationApproved === true,
      bttsCalibration: config.bttsCalibration as HistoricalModelArtifact["summary"]["bttsCalibration"]
    },
    modelState,
    validationSummary,
    holdoutSummary,
    sourceMerge: config.sourceMerge as Record<string, unknown> | undefined
  };

  return { modelVersionId: model.id, artifact };
}
