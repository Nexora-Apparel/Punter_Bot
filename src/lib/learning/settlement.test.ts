import { describe, expect, it } from "vitest";
import { resolveActualOutcome } from "./settlement-domain";

describe("prediction settlement", () => {
  it("settles 1X2 scores", () => {
    expect(resolveActualOutcome("1x2", 3, 1)).toBe("home");
    expect(resolveActualOutcome("1x2", 2, 2)).toBe("draw");
    expect(resolveActualOutcome("1x2", 0, 2)).toBe("away");
  });

  it("settles BTTS", () => {
    expect(resolveActualOutcome("btts", 1, 1)).toBe("yes");
    expect(resolveActualOutcome("btts", 0, 2)).toBe("no");
  });

  it("settles all total-goal thresholds", () => {
    expect(resolveActualOutcome("over_under_15", 1, 1)).toBe("over");
    expect(resolveActualOutcome("over_under_25", 1, 1)).toBe("under");
    expect(resolveActualOutcome("over_under_25", 2, 1)).toBe("over");
    expect(resolveActualOutcome("over_under_35", 2, 2)).toBe("over");
    expect(resolveActualOutcome("over_under_35", 2, 1)).toBe("under");
  });

  it("rejects unsupported markets and invalid scores", () => {
    expect(resolveActualOutcome("unknown", 1, 0)).toBeNull();
    expect(resolveActualOutcome("1x2", -1, 0)).toBeNull();
  });
});
