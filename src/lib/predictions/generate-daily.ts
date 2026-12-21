import { and, eq, gte, inArray, lt } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDatabase } from "@/lib/db";
import { competitions, fixtures, matchResults, predictionOutcomes, predictions as predictionRows, teams } from "@/lib/db/schema";
import { buildDailySlate } from "@/lib/domain/daily-slate";
import { hasSufficientTeamHistory, predictFromHistoricalModel, type HistoricalForecast, type MarketForecast } from "@/lib/domain/predictor";
import { loadLatestHistoricalModel } from "@/lib/model/load-artifact";
import { getLagosDayWindow } from "@/lib/dates/lagos";
import { competitionModelKey } from "@/lib/ingestion/competition-model-key";

function stripTeamScope(value: string): string {
  const separator = value.lastIndexOf("::");
  return separator >= 0 ? value.slice(separator + 2) : value;
}

function historicalCompetitionKey(value: string): string {
  const separator = value.lastIndexOf("::");
  if (separator < 0) return value;
  return competitionModelKey(value.slice(separator + 2), value.slice(0, separator));
}

function marketRows(forecast: HistoricalForecast): Array<{ market: string; value: MarketForecast }> {
  return [
    { market: "1x2", value: forecast.markets.oneXTwo },
    { market: "btts", value: forecast.markets.btts },
    { market: "over_under_15", value: forecast.markets.overUnder15 },
    { market: "over_under_25", value: forecast.markets.overUnder25 },
    { market: "over_under_35", value: forecast.markets.overUnder35 }
  ];
}

export type DailyPredictionRun = {
  localDate: string;
  eligibleFixtures: number;
  sourceEligibleFixtures: number;
  unsupportedFixtures: number;
  selectedFixtures: number;
  targetMet: boolean;
  modelVersion: string;
  trainedThrough: string;
  forecastsCreated: number;
  marketsPublished: number;
  fixturesWithQualifiedMarkets: number;
  skipped: Array<{ fixtureId: string; reason: string }>;
  forecasts: Array<{
    fixtureId: string;
    competition: string;
    homeTeam: string;
    awayTeam: string;
    kickoffAt: string;
    expectedGoals: { home: number; away: number };
    teamHistoryAvailable: boolean;
    markets: Record<string, { selection: string; confidence: number; status: string; publishable: boolean; probabilities: Record<string, number> }>;
  }>;
};

export async function generateDailyPredictions(now = new Date()): Promise<DailyPredictionRun> {
  const db = getDatabase();
  const homeTeams = alias(teams, "home_teams");
  const awayTeams = alias(teams, "away_teams");
  const { startUtc, endUtc } = getLagosDayWindow(now);

  const rows = await db.select({
    id: fixtures.id,
    competition: competitions.canonicalName,
    homeTeam: homeTeams.canonicalName,
    awayTeam: awayTeams.canonicalName,
    kickoffAt: fixtures.kickoffAt,
    status: fixtures.status,
    settledFixtureId: matchResults.fixtureId
  }).from(fixtures)
    .innerJoin(competitions, eq(fixtures.competitionId, competitions.id))
    .innerJoin(homeTeams, eq(fixtures.homeTeamId, homeTeams.id))
    .innerJoin(awayTeams, eq(fixtures.awayTeamId, awayTeams.id))
    .leftJoin(matchResults, eq(fixtures.id, matchResults.fixtureId))
    .where(and(
      gte(fixtures.kickoffAt, startUtc),
      lt(fixtures.kickoffAt, endUtc),
      inArray(fixtures.status, ["scheduled", "not_started"])
    ));

  const candidates = rows.map((row) => ({
    id: row.id,
    competition: row.competition,
    homeTeam: stripTeamScope(row.homeTeam),
    awayTeam: stripTeamScope(row.awayTeam),
    kickoffAt: row.kickoffAt.toISOString(),
    status: row.status,
    hasConfirmedResult: row.settledFixtureId !== null
  }));
  // Apply the real daily-slate rules before measuring model coverage. The DB
  // query intentionally loads the whole Lagos day, including already-started
  // fixtures; counting those as "unsupported" inflated the coverage blocker.
  const sourceSlate = buildDailySlate({ fixtures: candidates, now, timezone: "Africa/Lagos" });
  const model = await loadLatestHistoricalModel();
  const supportedCandidates = sourceSlate.fixtures.map((fixture) => ({
    ...fixture,
    modelCompetition: historicalCompetitionKey(fixture.competition)
  })).filter((fixture) => hasSufficientTeamHistory({
    artifact: model.artifact,
    competition: fixture.modelCompetition,
    homeTeam: fixture.homeTeam,
    awayTeam: fixture.awayTeam
  }));
  const slate = buildDailySlate({ fixtures: supportedCandidates, now, timezone: "Africa/Lagos" });
  const selectedIds = slate.fixtures.map((fixture) => fixture.id);
  const generatedAt = new Date();

  const existing = selectedIds.length
    ? await db.select({ fixtureId: predictionRows.fixtureId, market: predictionRows.market })
        .from(predictionRows)
        .where(and(eq(predictionRows.modelVersionId, model.modelVersionId), inArray(predictionRows.fixtureId, selectedIds)))
    : [];
  const existingKeys = new Set(existing.map((row) => row.fixtureId + "|" + row.market));
  const rowById = new Map(rows.map((row) => [row.id, row]));

  const skipped: DailyPredictionRun["skipped"] = [];
  const forecasts: DailyPredictionRun["forecasts"] = [];
  const pendingInserts: Array<typeof predictionRows.$inferInsert> = [];
  let marketsPublished = 0;
  let fixturesWithQualifiedMarkets = 0;

  for (const candidate of slate.fixtures) {
    const row = rowById.get(candidate.id);
    if (!row) continue;
    try {
      const forecast = predictFromHistoricalModel({
        artifact: model.artifact,
        competition: historicalCompetitionKey(candidate.competition),
        homeTeam: stripTeamScope(row.homeTeam),
        awayTeam: stripTeamScope(row.awayTeam)
      });
      const outputMarkets: DailyPredictionRun["forecasts"][number]["markets"] = {};
      let fixtureHasQualifiedMarket = false;

      for (const market of marketRows(forecast)) {
        outputMarkets[market.market] = {
          selection: market.value.selection,
          confidence: market.value.confidence,
          status: market.value.status,
          publishable: market.value.publishable,
          probabilities: market.value.probabilities
        };
        if (market.value.publishable) {
          marketsPublished += 1;
          fixtureHasQualifiedMarket = true;
        }
        const key = candidate.id + "|" + market.market;
        if (existingKeys.has(key)) continue;
        const probabilities = market.value.probabilities;
        pendingInserts.push({
          fixtureId: candidate.id,
          market: market.market,
          probabilities,
          modelVersionId: model.modelVersionId,
          generatedAt,
          publishedAt: market.value.publishable ? generatedAt : null,
          inputSnapshot: {
            modelVersion: forecast.modelVersion,
            trainedThrough: forecast.trainedThrough,
            competition: forecast.competition,
            modelCompetition: forecast.modelCompetition,
            homeTeam: forecast.homeTeam,
            awayTeam: forecast.awayTeam,
            expectedGoals: forecast.expectedGoals,
            teamHistoryAvailable: forecast.teamHistoryAvailable,
            selection: market.value.selection,
            confidence: market.value.confidence,
            threshold: market.value.threshold,
            publishable: market.value.publishable,
            status: market.value.status,
            poissonOneXTwo: forecast.poissonOneXTwo,
            eloOneXTwo: forecast.eloOneXTwo,
            ensembleOneXTwo: forecast.ensembleOneXTwo
          }
        });
      }

      if (fixtureHasQualifiedMarket) fixturesWithQualifiedMarkets += 1;
      forecasts.push({
        fixtureId: candidate.id,
        competition: candidate.competition,
        homeTeam: candidate.homeTeam,
        awayTeam: candidate.awayTeam,
        kickoffAt: candidate.kickoffAt,
        expectedGoals: forecast.expectedGoals,
        teamHistoryAvailable: forecast.teamHistoryAvailable,
        markets: outputMarkets
      });
    } catch (error) {
      skipped.push({
        fixtureId: candidate.id,
        reason: error instanceof Error ? error.message : "Prediction generation failed."
      });
    }
  }

  let forecastsCreated = 0;
  if (pendingInserts.length > 0) {
    await db.transaction(async (tx) => {
      const inserted = await tx.insert(predictionRows).values(pendingInserts).returning({ id: predictionRows.id });
      forecastsCreated = inserted.length;
      if (inserted.length > 0) {
        await tx.insert(predictionOutcomes).values(inserted.map((row) => ({
          predictionId: row.id,
          settlementStatus: "pending"
        })));
      }
    });
  }

  return {
    localDate: slate.localDate,
    eligibleFixtures: slate.eligibleCount,
    sourceEligibleFixtures: sourceSlate.eligibleCount,
    unsupportedFixtures: sourceSlate.eligibleCount - supportedCandidates.length,
    selectedFixtures: slate.fixtures.length,
    targetMet: slate.targetMet,
    modelVersion: model.artifact.summary.model,
    trainedThrough: model.artifact.summary.trainedThrough,
    forecastsCreated,
    marketsPublished,
    fixturesWithQualifiedMarkets,
    skipped,
    forecasts
  };
}
