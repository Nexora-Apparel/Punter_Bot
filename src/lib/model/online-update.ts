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
import type { CompetitionStrength, TeamStrength } from "@/lib/domain/predictor";

type OnlineTeam = TeamStrength & { lastDate?: string };

type OnlineCompetition = Omit<CompetitionStrength, "teams"> & {
  teams: Record<string, OnlineTeam>;
  lastUpdatedDate?: string;
};

export type OnlineResult = {
  competition: string;
  homeTeam: string;
  awayTeam: string;
  homeGoals: number;
  awayGoals: number;
  kickoffAt: string;
};

export type OnlineUpdateDetails = {
  expectedHomeWin: number;
  actualHomeResult: number;
  eloDelta: number;
  homeRatingBefore: number;
  awayRatingBefore: number;
  homeRatingAfter: number;
  awayRatingAfter: number;
};

const HALF_LIFE_DAYS = 730;
const SHRINK_GAMES = 5;
const ELO_K = 20;
const DEFAULT_HOME_GOALS = 1.3;
const DEFAULT_AWAY_GOALS = 1.3;
const DEFAULT_DRAW_RATE = 0.26;
const EVENT_TYPE = "online_model_update";

function normalizeCompetition(value: string): string {
  return value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function normalizeTeam(value: string): string {
  const normalized = value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const parts = normalized.replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
  while (parts.length > 0 && ["fc", "afc", "cf", "sc", "ac", "club"].includes(parts[parts.length - 1])) {
    parts.pop();
  }
  const key = parts.join(" ");
  const aliases: Record<string, string> = {
    "enugu rangers international": "rangers international",
    "enugu rangers": "rangers international",
    "wikki tourist": "wikki tourists"
  };
  return aliases[key] ?? key;
}

function dayNumber(value: string): number {
  const parsed = Date.parse(value + "T00:00:00.000Z");
  return Number.isFinite(parsed) ? Math.floor(parsed / 86_400_000) : 0;
}

function decayFactor(fromDate: string, toDate: string): number {
  const days = Math.max(0, dayNumber(toDate) - dayNumber(fromDate));
  return 2 ** (-days / HALF_LIFE_DAYS);
}

function recoveredTotal(rate: number, leagueRate: number, games: number): number {
  return Math.max(0, rate * leagueRate * (games + SHRINK_GAMES) - SHRINK_GAMES * leagueRate);
}

function defaultTeam(date: string): OnlineTeam {
  return {
    homeAttack: 1,
    homeDefence: 1,
    homeGamesEffective: 0,
    awayAttack: 1,
    awayDefence: 1,
    awayGamesEffective: 0,
    eloRating: 1500,
    lastDate: date
  };
}

function defaultCompetition(date: string): OnlineCompetition {
  return {
    leagueHomeGoals: DEFAULT_HOME_GOALS,
    leagueAwayGoals: DEFAULT_AWAY_GOALS,
    drawRate: DEFAULT_DRAW_RATE,
    matchesEffective: 30,
    teams: {},
    lastUpdatedDate: date
  };
}

/**
 * Applies one finished match to a neutral, recency-decayed Poisson/Elo state.
 * The baseline has zero fixed venue advantage; Elo updates are zero-sum.
 */
export function applyOnlineResultToModelState(
  modelState: Record<string, CompetitionStrength>,
  result: OnlineResult,
  baselineDate: string
): OnlineUpdateDetails {
  if (!Number.isInteger(result.homeGoals) || !Number.isInteger(result.awayGoals) ||
      result.homeGoals < 0 || result.awayGoals < 0) {
    throw new RangeError("Online result scores must be non-negative integers.");
  }

  const competitionKey = normalizeCompetition(result.competition);
  const homeKey = normalizeTeam(result.homeTeam);
  const awayKey = normalizeTeam(result.awayTeam);
  if (!competitionKey || !homeKey || !awayKey || homeKey === awayKey) {
    throw new RangeError("Online result requires distinct normalized team identities.");
  }

  const matchDate = result.kickoffAt.slice(0, 10);
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(matchDate)) throw new RangeError("Online result kickoff date is invalid.");

  const competition = (modelState[competitionKey] as OnlineCompetition | undefined) ?? defaultCompetition(baselineDate);
  const oldLeagueHome = Math.max(0.1, competition.leagueHomeGoals);
  const oldLeagueAway = Math.max(0.1, competition.leagueAwayGoals);
  const oldMatches = Math.max(0, competition.matchesEffective);
  const competitionDecay = decayFactor(competition.lastUpdatedDate ?? baselineDate, matchDate);
  const decayedMatches = oldMatches * competitionDecay;
  const decayedHomeTotal = oldLeagueHome * oldMatches * competitionDecay;
  const decayedAwayTotal = oldLeagueAway * oldMatches * competitionDecay;
  const decayedDrawTotal = competition.drawRate * oldMatches * competitionDecay;

  const homeTeam = competition.teams[homeKey] ?? defaultTeam(baselineDate);
  const awayTeam = competition.teams[awayKey] ?? defaultTeam(baselineDate);
  const homeTeamDecay = decayFactor(homeTeam.lastDate ?? baselineDate, matchDate);
  const awayTeamDecay = decayFactor(awayTeam.lastDate ?? baselineDate, matchDate);

  const homeHomeGames = Math.max(0, homeTeam.homeGamesEffective) * homeTeamDecay;
  const homeHomeFor = recoveredTotal(homeTeam.homeAttack, oldLeagueHome, homeTeam.homeGamesEffective) * homeTeamDecay;
  const homeHomeAgainst = recoveredTotal(homeTeam.homeDefence, oldLeagueAway, homeTeam.homeGamesEffective) * homeTeamDecay;
  const homeAwayGames = Math.max(0, homeTeam.awayGamesEffective) * homeTeamDecay;
  const homeAwayFor = recoveredTotal(homeTeam.awayAttack, oldLeagueAway, homeTeam.awayGamesEffective) * homeTeamDecay;
  const homeAwayAgainst = recoveredTotal(homeTeam.awayDefence, oldLeagueHome, homeTeam.awayGamesEffective) * homeTeamDecay;

  const awayHomeGames = Math.max(0, awayTeam.homeGamesEffective) * awayTeamDecay;
  const awayHomeFor = recoveredTotal(awayTeam.homeAttack, oldLeagueHome, awayTeam.homeGamesEffective) * awayTeamDecay;
  const awayHomeAgainst = recoveredTotal(awayTeam.homeDefence, oldLeagueAway, awayTeam.homeGamesEffective) * awayTeamDecay;
  const awayAwayGames = Math.max(0, awayTeam.awayGamesEffective) * awayTeamDecay;
  const awayAwayFor = recoveredTotal(awayTeam.awayAttack, oldLeagueAway, awayTeam.awayGamesEffective) * awayTeamDecay;
  const awayAwayAgainst = recoveredTotal(awayTeam.awayDefence, oldLeagueHome, awayTeam.awayGamesEffective) * awayTeamDecay;

  const newMatches = decayedMatches + 1;
  const newLeagueHome = (decayedHomeTotal + result.homeGoals) / newMatches;
  const newLeagueAway = (decayedAwayTotal + result.awayGoals) / newMatches;
  const isDraw = result.homeGoals === result.awayGoals;
  const newDrawRate = (decayedDrawTotal + (isDraw ? 1 : 0)) / newMatches;

  const newHomeHomeGames = homeHomeGames + 1;
  const newAwayAwayGames = awayAwayGames + 1;
  const homeRatingBefore = homeTeam.eloRating;
  const awayRatingBefore = awayTeam.eloRating;
  const expectedHomeWin = 1 / (1 + 10 ** ((awayRatingBefore - homeRatingBefore) / 400));
  const actualHomeResult = result.homeGoals > result.awayGoals ? 1 : isDraw ? 0.5 : 0;
  const eloDelta = ELO_K * (actualHomeResult - expectedHomeWin);

  competition.leagueHomeGoals = newLeagueHome;
  competition.leagueAwayGoals = newLeagueAway;
  competition.drawRate = newDrawRate;
  competition.matchesEffective = newMatches;
  competition.lastUpdatedDate = matchDate;

  homeTeam.homeAttack = ((homeHomeFor + result.homeGoals + SHRINK_GAMES * newLeagueHome) /
    (newHomeHomeGames + SHRINK_GAMES)) / Math.max(newLeagueHome, 0.1);
  homeTeam.homeDefence = ((homeHomeAgainst + result.awayGoals + SHRINK_GAMES * newLeagueAway) /
    (newHomeHomeGames + SHRINK_GAMES)) / Math.max(newLeagueAway, 0.1);
  homeTeam.homeGamesEffective = newHomeHomeGames;
  homeTeam.awayAttack = ((homeAwayFor + SHRINK_GAMES * newLeagueAway) /
    (homeAwayGames + SHRINK_GAMES)) / Math.max(newLeagueAway, 0.1);
  homeTeam.awayDefence = ((homeAwayAgainst + SHRINK_GAMES * newLeagueHome) /
    (homeAwayGames + SHRINK_GAMES)) / Math.max(newLeagueHome, 0.1);
  homeTeam.awayGamesEffective = homeAwayGames;
  homeTeam.lastDate = matchDate;
  homeTeam.eloRating = homeRatingBefore + eloDelta;

  awayTeam.homeAttack = ((awayHomeFor + SHRINK_GAMES * newLeagueHome) /
    (awayHomeGames + SHRINK_GAMES)) / Math.max(newLeagueHome, 0.1);
  awayTeam.homeDefence = ((awayHomeAgainst + SHRINK_GAMES * newLeagueAway) /
    (awayHomeGames + SHRINK_GAMES)) / Math.max(newLeagueAway, 0.1);
  awayTeam.homeGamesEffective = awayHomeGames;
  awayTeam.awayAttack = ((awayAwayFor + result.awayGoals + SHRINK_GAMES * newLeagueAway) /
    (newAwayAwayGames + SHRINK_GAMES)) / Math.max(newLeagueAway, 0.1);
  awayTeam.awayDefence = ((awayAwayAgainst + result.homeGoals + SHRINK_GAMES * newLeagueHome) /
    (newAwayAwayGames + SHRINK_GAMES)) / Math.max(newLeagueHome, 0.1);
  awayTeam.awayGamesEffective = newAwayAwayGames;
  awayTeam.lastDate = matchDate;
  awayTeam.eloRating = awayRatingBefore - eloDelta;

  competition.teams[homeKey] = homeTeam;
  competition.teams[awayKey] = awayTeam;
  modelState[competitionKey] = competition;

  return {
    expectedHomeWin,
    actualHomeResult,
    eloDelta,
    homeRatingBefore,
    awayRatingBefore,
    homeRatingAfter: homeTeam.eloRating,
    awayRatingAfter: awayTeam.eloRating
  };
}

export type OnlineLearningRun = {
  modelVersion: string;
  baselineTrainedThrough: string;
  resultsAvailable: number;
  resultsApplied: number;
  resultsSkippedAlreadyApplied: number;
  resultsSkippedConflict: number;
  resultsSkippedMissingProvenance: number;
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

    const [appliedRows, conflictRows] = await Promise.all([
      tx.select({ fixtureId: learningEvents.fixtureId }).from(learningEvents).where(and(
        eq(learningEvents.modelVersionId, model.modelVersionId),
        eq(learningEvents.eventType, EVENT_TYPE)
      )),
      tx.select({ fixtureId: resultConflicts.fixtureId }).from(resultConflicts)
        .where(eq(resultConflicts.resolutionStatus, "open"))
    ]);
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
    const toApply = eligible.filter((row) => row.sourceRecordId !== null);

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
        await tx.insert(modelStateSnapshots).values(values).onConflictDoNothing();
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
      updatedThrough: affected.size > 0
        ? [...affected.values()].map((item) => item.latestDate).sort().at(-1) ?? null
        : null
    };
  });
}
