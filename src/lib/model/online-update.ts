import { and, asc, eq, gt, lt, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDatabase } from "@/lib/db";
import {
  competitions,
  fixtures,
  learningEvents,
  matchResults,
  modelStateSnapshots,
  resultConflicts,
  teams
} from "@/lib/db/schema";
import { loadLatestHistoricalModel } from "@/lib/model/load-artifact";
import type { CompetitionStrength } from "@/lib/domain/predictor";
import { applyOnlineResultToModelState, normalizeCompetition } from "./online-update-domain";
export { applyOnlineResultToModelState } from "./online-update-domain";
export type { OnlineResult, OnlineUpdateDetails } from "./online-update-domain";

const EVENT_TYPE = "online_model_update";

export type OnlineLearningRun = {
  modelVersion: string;
  baselineTrainedThrough: string;
  resultsAvailable: number;
  resultsApplied: number;
  resultsSkippedAlreadyApplied: number;
  resultsSkippedConflict: number;
  resultsSkippedMissingProvenance: number;
  resultsSkippedMissingModelState: number;
  updatedThrough: string | null;
};

export async function updateModelFromNewResults(now = new Date()): Promise<OnlineLearningRun> {
  const model = await loadLatestHistoricalModel();
  const baselineTrainedThrough = model.artifact.summary.trainedThrough;
  const baselineCutoff = new Date(baselineTrainedThrough + "T23:59:59.999Z");
  const db = getDatabase();
  const homeTeams = alias(teams, "online_home_teams");
  const awayTeams = alias(teams, "online_away_teams");

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(731904223)`);

    const snapshotRows = await tx.select({
      id: modelStateSnapshots.id,
      competitionId: competitions.id,
      competition: competitions.canonicalName,
      state: modelStateSnapshots.state,
      trainedThrough: modelStateSnapshots.trainedThrough,
      sourceCoverage: modelStateSnapshots.sourceCoverage
    }).from(modelStateSnapshots).innerJoin(
      competitions, eq(modelStateSnapshots.competitionId, competitions.id)
    ).where(eq(modelStateSnapshots.modelVersionId, model.modelVersionId));

    const modelState: Record<string, CompetitionStrength> = {};
    const snapshotsByCompetition = new Map<string, typeof snapshotRows[number]>();
    for (const snapshot of snapshotRows) {
      const key = normalizeCompetition(snapshot.competition);
      modelState[key] = snapshot.state as CompetitionStrength;
      snapshotsByCompetition.set(key, snapshot);
    }

    const appliedRows = await tx.select({ fixtureId: learningEvents.fixtureId })
      .from(learningEvents).where(and(
        eq(learningEvents.modelVersionId, model.modelVersionId),
        eq(learningEvents.eventType, EVENT_TYPE)
      ));
    const conflictRows = await tx.select({ fixtureId: resultConflicts.fixtureId })
      .from(resultConflicts).where(eq(resultConflicts.resolutionStatus, "open"));
    const appliedIds = new Set(appliedRows.map((row) => row.fixtureId));
    const conflictIds = new Set(conflictRows.map((row) => row.fixtureId));

    const rows = await tx.select({
      fixtureId: fixtures.id,
      competitionId: competitions.id,
      competition: competitions.canonicalName,
      homeTeam: homeTeams.canonicalName,
      awayTeam: awayTeams.canonicalName,
      kickoffAt: fixtures.kickoffAt,
      homeGoals: matchResults.homeGoals,
      awayGoals: matchResults.awayGoals,
      confirmedAt: matchResults.confirmedAt,
      sourceRecordId: matchResults.sourceRecordId
    }).from(matchResults)
      .innerJoin(fixtures, eq(matchResults.fixtureId, fixtures.id))
      .innerJoin(competitions, eq(fixtures.competitionId, competitions.id))
      .innerJoin(homeTeams, eq(fixtures.homeTeamId, homeTeams.id))
      .innerJoin(awayTeams, eq(fixtures.awayTeamId, awayTeams.id))
      .where(and(
        gt(matchResults.confirmedAt, baselineCutoff),
        gt(fixtures.kickoffAt, baselineCutoff),
        lt(fixtures.kickoffAt, now)
      ))
      .orderBy(asc(fixtures.kickoffAt), asc(matchResults.confirmedAt));

    const eligible = rows.filter((row) => !appliedIds.has(row.fixtureId) && !conflictIds.has(row.fixtureId));
    const skippedAlreadyApplied = rows.filter((row) => appliedIds.has(row.fixtureId)).length;
    const skippedConflict = rows.filter((row) => conflictIds.has(row.fixtureId)).length;
    const skippedMissingProvenance = eligible.filter((row) => !row.sourceRecordId).length;
    const skippedMissingModelState = eligible.filter((row) =>
      row.sourceRecordId !== null && !modelState[normalizeCompetition(row.competition)]
    ).length;
    // Never create a pseudo-trained competition from a generic prior. Results
    // remain eligible for learning after a validated historical snapshot is added.
    const toApply = eligible.filter((row) =>
      row.sourceRecordId !== null && Boolean(modelState[normalizeCompetition(row.competition)])
    );

    const eventRows: Array<typeof learningEvents.$inferInsert> = [];
    const affected = new Map<string, {
      competitionId: number;
      latestDate: string;
      updates: number;
      sourceCoverage: Record<string, unknown> | null;
    }>();

    for (const row of toApply) {
      const competitionKey = normalizeCompetition(row.competition);
      const homeKey = row.homeTeam.slice(row.homeTeam.lastIndexOf("::") + 2);
      const awayKey = row.awayTeam.slice(row.awayTeam.lastIndexOf("::") + 2);
      const kickoffAt = row.kickoffAt.toISOString();
      const update = applyOnlineResultToModelState(modelState, {
        competition: competitionKey,
        homeTeam: homeKey,
        awayTeam: awayKey,
        homeGoals: row.homeGoals,
        awayGoals: row.awayGoals,
        kickoffAt
      }, baselineTrainedThrough);

      const existing = affected.get(competitionKey);
      const latestDate = kickoffAt.slice(0, 10);
      affected.set(competitionKey, {
        competitionId: row.competitionId,
        latestDate: existing && existing.latestDate > latestDate ? existing.latestDate : latestDate,
        updates: (existing?.updates ?? 0) + 1,
        sourceCoverage: existing?.sourceCoverage ?? (snapshotsByCompetition.get(competitionKey)?.sourceCoverage as Record<string, unknown> | null ?? null)
      });

      eventRows.push({
        fixtureId: row.fixtureId,
        modelVersionId: model.modelVersionId,
        eventType: EVENT_TYPE,
        payload: {
          sourceRecordId: row.sourceRecordId,
          confirmedAt: row.confirmedAt.toISOString(),
          kickoffAt,
          competition: competitionKey,
          homeTeam: homeKey,
          awayTeam: awayKey,
          score: { home: row.homeGoals, away: row.awayGoals },
          ...update
        }
      });
    }

    for (const [competitionKey, change] of affected) {
      const snapshot = snapshotsByCompetition.get(competitionKey);
      const state = modelState[competitionKey];
      const sourceCoverage = {
        ...(change.sourceCoverage ?? {}),
        onlineResultUpdates: Number(change.sourceCoverage?.onlineResultUpdates ?? 0) + change.updates,
        onlineUpdatedThrough: change.latestDate
      };
      const values = {
        modelVersionId: model.modelVersionId,
        competitionId: change.competitionId,
        trainedThrough: new Date(change.latestDate + "T23:59:59.000Z"),
        state,
        sourceCoverage
      };
      if (snapshot) {
        await tx.update(modelStateSnapshots).set({
          trainedThrough: values.trainedThrough,
          state: values.state,
          sourceCoverage: values.sourceCoverage
        }).where(eq(modelStateSnapshots.id, snapshot.id));
      } else {
        throw new Error("Online learning cannot write a snapshot without an existing trained competition state.");
      }
    }

    if (eventRows.length > 0) {
      await tx.insert(learningEvents).values(eventRows).onConflictDoNothing();
    }

    return {
      modelVersion: model.artifact.summary.model,
      baselineTrainedThrough,
      resultsAvailable: rows.length,
      resultsApplied: eventRows.length,
      resultsSkippedAlreadyApplied: skippedAlreadyApplied,
      resultsSkippedConflict: skippedConflict,
      resultsSkippedMissingProvenance: skippedMissingProvenance,
      resultsSkippedMissingModelState: skippedMissingModelState,
      updatedThrough: affected.size > 0
        ? [...affected.values()].map((item) => item.latestDate).sort().at(-1) ?? null
        : null
    };
  });
}
