import { describe, expect, it } from "vitest";
import { applyOnlineResultToModelState } from "./online-update-domain";
import type { CompetitionStrength } from "@/lib/domain/predictor";

function makeState(): Record<string, CompetitionStrength> {
  return {
    england: {
      leagueHomeGoals: 1.3,
      leagueAwayGoals: 1.3,
      drawRate: 0.26,
      matchesEffective: 30,
      teams: {
        home: {
          homeAttack: 1,
          homeDefence: 1,
          homeGamesEffective: 5,
          awayAttack: 1,
          awayDefence: 1,
          awayGamesEffective: 5,
          eloRating: 1500
        },
        away: {
          homeAttack: 1,
          homeDefence: 1,
          homeGamesEffective: 5,
          awayAttack: 1,
          awayDefence: 1,
          awayGamesEffective: 5,
          eloRating: 1500
        }
      }
    }
  };
}

describe("online historical model updates", () => {
  it("updates Elo ratings in opposite directions without a fixed home advantage", () => {
    const state = makeState();
    const result = applyOnlineResultToModelState(state, {
      competition: "england",
      homeTeam: "home fc",
      awayTeam: "away",
      homeGoals: 2,
      awayGoals: 0,
      kickoffAt: "2026-12-14T15:00:00.000Z"
    }, "2026-10-12");

    expect(result.expectedHomeWin).toBeCloseTo(0.5, 10);
    expect(result.eloDelta).toBeCloseTo(10, 10);
    expect(result.homeRatingAfter + result.awayRatingAfter).toBeCloseTo(3000, 10);
    expect(result.homeRatingAfter).toBeGreaterThan(result.homeRatingBefore);
    expect(result.awayRatingAfter).toBeLessThan(result.awayRatingBefore);
  });

  it("does not change equal Elo ratings after a draw", () => {
    const state = makeState();
    const result = applyOnlineResultToModelState(state, {
      competition: "england",
      homeTeam: "home fc",
      awayTeam: "away",
      homeGoals: 1,
      awayGoals: 1,
      kickoffAt: "2026-12-14T15:00:00.000Z"
    }, "2026-10-12");

    expect(result.eloDelta).toBe(0);
    expect(result.homeRatingAfter).toBe(1500);
    expect(result.awayRatingAfter).toBe(1500);
  });

  it("decays stale effective samples and updates scoring rates", () => {
    const state = makeState();
    applyOnlineResultToModelState(state, {
      competition: "england",
      homeTeam: "home fc",
      awayTeam: "away",
      homeGoals: 2,
      awayGoals: 0,
      kickoffAt: "2028-10-11T15:00:00.000Z"
    }, "2026-10-12");

    expect(state.england.matchesEffective).toBeCloseTo(16, 8);
    expect(state.england.teams.home.homeGamesEffective).toBeCloseTo(3.5, 8);
    expect(state.england.leagueHomeGoals).toBeGreaterThan(1.3);
    expect(state.england.leagueAwayGoals).toBeLessThan(1.3);
  });

  it("initializes new teams with neutral ratings and no publishable history", () => {
    const state = makeState();
    applyOnlineResultToModelState(state, {
      competition: "england",
      homeTeam: "new home",
      awayTeam: "new away",
      homeGoals: 0,
      awayGoals: 1,
      kickoffAt: "2026-12-14T15:00:00.000Z"
    }, "2026-10-12");

    expect(state.england.teams["new home"].eloRating).toBeLessThan(1500);
    expect(state.england.teams["new away"].eloRating).toBeGreaterThan(1500);
    expect(state.england.teams["new home"].homeGamesEffective).toBe(1);
    expect(state.england.teams["new away"].awayGamesEffective).toBe(1);
  });
  it("rejects results for an untrained competition instead of inventing league priors", () => {
    const state = makeState();
    expect(() => applyOnlineResultToModelState(state, {
      competition: "unknown competition",
      homeTeam: "new home",
      awayTeam: "new away",
      homeGoals: 1,
      awayGoals: 0,
      kickoffAt: "2026-12-14T15:00:00.000Z"
    }, "2026-10-12")).toThrow("No trained model state exists for this competition.");
    expect(state).not.toHaveProperty("unknown-competition");
  });

});
