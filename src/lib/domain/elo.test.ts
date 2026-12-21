import { describe, expect, it } from "vitest";
import { predictElo1X2, updateEloAfterResult } from "./elo";

describe("Elo model", () => {
  it("returns a normalized three-way probability distribution", () => {
    const p = predictElo1X2({ home: 1500, away: 1500 });
    expect(p.homeWin + p.draw + p.awayWin).toBeCloseTo(1, 12);
    expect(p.homeWin).toBeCloseTo(p.awayWin, 12);
  });


  it("does not assign a home or away advantage to equal ratings by default", () => {
    const p = predictElo1X2({ home: 1500, away: 1500 });
    expect(p.homeWin).toBeCloseTo(p.awayWin, 12);
    const after = updateEloAfterResult({ home: 1500, away: 1500 }, "home");
    expect(after.home).toBeGreaterThan(after.away);
    expect(after.home).toBeCloseTo(1510, 12);
    expect(after.away).toBeCloseTo(1490, 12);
  });

  it("does not bake a home-side advantage into a settled-result rating update", () => {
    const homeWin = updateEloAfterResult({ home: 1500, away: 1500 }, "home");
    const awayWin = updateEloAfterResult({ home: 1500, away: 1500 }, "away");
    expect(homeWin.home - 1500).toBeCloseTo(1500 - awayWin.home, 12);
    expect(1500 - homeWin.away).toBeCloseTo(awayWin.away - 1500, 12);
  });

  it("updates ratings only from the supplied settled result", () => {
    const before = { home: 1500, away: 1500 };
    const after = updateEloAfterResult(before, "home");
    expect(after.home).toBeGreaterThan(before.home);
    expect(after.away).toBeLessThan(before.away);
    expect(after.home + after.away).toBeCloseTo(before.home + before.away, 12);
  });


  it("maps Elo expected score and competition draw rate to three-way probabilities", () => {
    const p = predictElo1X2({ home: 1600, away: 1400 }, { homeAdvantage: 0, drawProbability: 0.25 });
    const expectedHomeScore = 1 / (1 + 10 ** ((1400 - 1600) / 400));
    expect(p.homeWin).toBeCloseTo(expectedHomeScore - 0.125, 12);
    expect(p.draw).toBe(0.25);
    expect(p.homeWin + p.draw + p.awayWin).toBeCloseTo(1, 12);
  });

  it("rejects invalid ratings and draw probabilities", () => {
    expect(() => predictElo1X2({ home: -1, away: 1500 })).toThrow(RangeError);
    expect(() => predictElo1X2({ home: 1500, away: 1500 }, { drawProbability: 1 })).toThrow(RangeError);
  });
});
