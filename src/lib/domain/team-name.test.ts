import { describe, expect, it } from "vitest";
import { normalizeTeamName } from "./team-name";

describe("shared team identity normalization", () => {
  it("normalizes Nigerian provider naming variants to one stable identity", () => {
    expect(normalizeTeamName("Shooting Stars Sports Club (3SC)")).toBe("shooting stars");
    expect(normalizeTeamName("Shooting Stars")).toBe("shooting stars");
    expect(normalizeTeamName("Enugu Rangers International")).toBe("rangers international");
    expect(normalizeTeamName("Wikki Tourist")).toBe("wikki tourists");
  });

  it("preserves explicit audited international aliases", () => {
    expect(normalizeTeamName("Royal Antwerp")).toBe("antwerp");
    expect(normalizeTeamName("Inter Milan")).toBe("inter");
    expect(normalizeTeamName("DHJ Difaa Hassani Jadidi")).toBe("difaa el jadida");
  });
});
