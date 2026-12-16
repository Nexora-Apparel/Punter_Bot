import { describe, expect, it } from "vitest";
import { parseFootballTxt } from "./football-txt";

describe("parseFootballTxt", () => {
  it("parses OpenFootball headers, matchdays, dates and scores", () => {
    const input = `= Nigeria | Professional Football League 2003

# Date Sat Feb 01 2003 - Sun Sep 14 2003 (225d)
# Teams 18

▪ Matchday 1
  Sat Feb 1 2003
           Jigawa Golden Stars FC   v Bendel FC                 1-0
           Wikki Tourists FC        v Sunshine Stars FC         1-1
  Sun Feb 2
           Ifeanyi Ubah FC          v Enyimba FC                2-1
`;
    const result = parseFootballTxt(input, { sourceCode: "openfootball-world", countryCode: "NG" });
    expect(result.competitionName).toBe("Nigeria");
    expect(result.season).toBe("Professional Football League 2003");
    expect(result.results).toHaveLength(3);
    expect(result.results[0]).toMatchObject({ homeGoals: 1, awayGoals: 0 });
    expect(result.fixtures[2].kickoffAt).toBe("2003-02-02T00:00:00.000Z");
  });

  it("excludes awarded or otherwise annotated scorelines", () => {
    const input = `= Nigeria | Professional Football League 2003
# Date Sat Feb 01 2003 - Sun Sep 14 2003
▪ Matchday 1
  Sat Feb 1 2003
    Home FC v Away FC 3-0 [awarded]
    Home Two v Away Two 1-0
`;
    const result = parseFootballTxt(input, { sourceCode: "openfootball-world" });
    expect(result.results).toHaveLength(1);
    expect(result.issues[0].code).toBe("INVALID_SCORE");
  });

  it("rejects missing year metadata rather than guessing", () => {
    const result = parseFootballTxt("= League\n  Sat Feb 1\n    A v B 1-0", { sourceCode: "x" });
    expect(result.results).toHaveLength(0);
    expect(result.issues[0].code).toBe("MISSING_COLUMN");
  });
});
