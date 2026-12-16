import { describe, expect, it } from "vitest";
import { predictElo1X2, updateEloAfterResult } from "./elo";

describe("Elo model", () => {
  it("returns a normalized three-way probability distribution", () => {
    const p = predictElo1X2({ home: 1500, away: 1500 });
    expect(p.homeWin + p.draw + p.awayWin).toBeCloseTo(1, 12);
    expect(p.homeWin).toBeGreaterThan(p.awayWin);
  });

  it("updates ratings only from the supplied settled result", () => {
    const before = { home: 1500, away: 1500 };
    const after = updateEloAfterResult(before, "home");
    expect(after.home).toBeGreaterThan(before.home);
    expect(after.away).toBeLessThan(before.away);
    expect(after.home + after.away).toBeCloseTo(before.home + before.away, 12);
  });

  it("rejects invalid ratings and draw probabilities", () => {
    expect(() => predictElo1X2({ home: -1, away: 1500 })).toThrow(RangeError);
    expect(() => predictElo1X2({ home: 1500, away: 1500 }, { drawProbability: 1 })).toThrow(RangeError);
  });
});
