import { describe, expect, it } from "vitest";
import { normalizeTeamName } from "./team-name";

describe("shared team identity normalization", () => {
  it("normalizes Nigerian provider naming variants to one stable identity", () => {
    expect(normalizeTeamName("Shooting Stars Sports Club (3SC)")).toBe("shooting stars");
    expect(normalizeTeamName("Shooting Stars")).toBe("shooting stars");
    expect(normalizeTeamName("Enugu Rangers International")).toBe("rangers international");
    expect(normalizeTeamName("Wikki Tourist")).toBe("wikki tourists");
  });

  it("normalizes provider variants to audited historical team identities", () => {
    expect(normalizeTeamName("Ibri SCC")).toBe("ibri");
    expect(normalizeTeamName("Montego Bay Utd")).toBe("montego bay united");
    expect(normalizeTeamName("Olympiakos Nicosia")).toBe("olympiakos nikosia");
    expect(normalizeTeamName("Pafos")).toBe("paphos");
  });

  it("normalizes verified Mauritanian and Norwegian club naming variants", () => {
    expect(normalizeTeamName("AS Armee")).toBe("asc armee");
    expect(normalizeTeamName("AS Douanes Nouakchott")).toBe("as douanes");
    expect(normalizeTeamName("ASC SNIM")).toBe("snim");
    expect(normalizeTeamName("FC Tevragh Zeina")).toBe("tevragh zeine");
    expect(normalizeTeamName("Ham Kam")).toBe("hamkam");
    expect(normalizeTeamName("Kongsvinger")).toBe("kongsvinger il");
  });

  it("normalizes verified Bahrain and Romanian club naming variants", () => {
    expect(normalizeTeamName("Al Muharraq")).toBe("muharraq");
    expect(normalizeTeamName("Al Ittifaq")).toBe("al ittifaq maqaba");
    expect(normalizeTeamName("FC Otelul Galati")).toBe("otelul galati");
  });

  it("preserves explicit audited international aliases", () => {
    expect(normalizeTeamName("Royal Antwerp")).toBe("antwerp");
    expect(normalizeTeamName("Inter Milan")).toBe("inter");
    expect(normalizeTeamName("DHJ Difaa Hassani Jadidi")).toBe("difaa el jadida");
  });
});
