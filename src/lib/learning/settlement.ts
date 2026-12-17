import { and, asc, eq } from "drizzle-orm";
import { getDatabase } from "@/lib/db";
import {
  learningEvents,
  matchResults,
  predictionOutcomes,
  predictions
} from "@/lib/db/schema";

export type SettledMarket = "home" | "draw" | "away" | "yes" | "no" | "over" | "under";

export function resolveActualOutcome(market: string, homeGoals: number, awayGoals: number): SettledMarket | null {
  if (!Number.isInteger(homeGoals) || !Number.isInteger(awayGoals) || homeGoals < 0 || awayGoals < 0) return null;
  if (market === "1x2") return homeGoals > awayGoals ? "home" : homeGoals === awayGoals ? "draw" : "away";
  if (market === "btts") return homeGoals > 0 && awayGoals > 0 ? "yes" : "no";
  if (market === "over_under_15") return homeGoals + awayGoals >= 2 ? "over" : "under";
  if (market === "over_under_25") return homeGoals + awayGoals >= 3 ? "over" : "under";
  if (market === "over_under_35") return homeGoals + awayGoals >= 4 ? "over" : "under";
  return null;
}

function mostLikelySelection(probabilities: Record<string, number>): string | null {
  const entries = Object.entries(probabilities).filter(([, value]) => Number.isFinite(value));
  if (entries.length === 0) return null;
  return entries.reduce((best, item) => item[1] > best[1] ? item : best)[0];
}

export type SettlementRun = {
  pendingWithResults: number;
  settled: number;
  correct: number;
  incorrect: number;
  skippedUnknownMarket: number;
};

export async function settlePendingPredictions(): Promise<SettlementRun> {
  const db = getDatabase();
  const rows = await db.select({
    outcomeId: predictionOutcomes.id,
    predictionId: predictions.id,
    fixtureId: predictions.fixtureId,
    modelVersionId: predictions.modelVersionId,
    market: predictions.market,
    probabilities: predictions.probabilities,
    inputSnapshot: predictions.inputSnapshot,
    generatedAt: predictions.generatedAt,
    homeGoals: matchResults.homeGoals,
    awayGoals: matchResults.awayGoals,
    sourceRecordId: matchResults.sourceRecordId,
    confirmedAt: matchResults.confirmedAt
  }).from(predictionOutcomes)
    .innerJoin(predictions, eq(predictionOutcomes.predictionId, predictions.id))
    .innerJoin(matchResults, eq(predictions.fixtureId, matchResults.fixtureId))
    .where(eq(predictionOutcomes.settlementStatus, "pending"))
    .orderBy(asc(matchResults.confirmedAt));

  const result: SettlementRun = {
    pendingWithResults: rows.length,
    settled: 0,
    correct: 0,
    incorrect: 0,
    skippedUnknownMarket: 0
  };
  if (rows.length === 0) return result;

  await db.transaction(async (tx) => {
    for (const row of rows) {
      const actual = resolveActualOutcome(row.market, row.homeGoals, row.awayGoals);
      if (!actual) {
        result.skippedUnknownMarket += 1;
        continue;
      }

      const snapshot = row.inputSnapshot as Record<string, unknown>;
      const probabilities = row.probabilities as Record<string, number>;
      const selection = typeof snapshot.selection === "string"
        ? snapshot.selection
        : mostLikelySelection(probabilities);
      const wasCorrect = selection === actual;
      const settledAt = new Date();

      const updated = await tx.update(predictionOutcomes).set({
        settlementStatus: "settled",
        outcome: actual,
        settledAt,
        settlementSourceRecordId: row.sourceRecordId
      }).where(and(
        eq(predictionOutcomes.id, row.outcomeId),
        eq(predictionOutcomes.settlementStatus, "pending")
      )).returning({ id: predictionOutcomes.id });

      if (updated.length === 0) continue;

      await tx.insert(learningEvents).values({
        fixtureId: row.fixtureId,
        modelVersionId: row.modelVersionId,
        eventType: "prediction_settled_" + row.market,
        payload: {
          predictionId: row.predictionId,
          market: row.market,
          selection,
          actual,
          wasCorrect,
          probabilities,
          score: { home: row.homeGoals, away: row.awayGoals },
          sourceRecordId: row.sourceRecordId,
          generatedAt: row.generatedAt.toISOString(),
          confirmedAt: row.confirmedAt.toISOString(),
          settledAt: settledAt.toISOString()
        }
      }).onConflictDoNothing();

      result.settled += 1;
      if (wasCorrect) result.correct += 1;
      else result.incorrect += 1;
    }
  });

  return result;
}
