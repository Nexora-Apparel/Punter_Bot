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


  it("parses compact day-month dates, kickoff times and half-time score suffixes", () => {
    const input = `= Nigeria | Premier Football League 2016/2017
# Date Thu Jan 14 2016 - Fri Sep 16 2016
▪ Matchday 1
  14.01.
    16:00  Kano Pillars FC v Ifeanyi Ubah FC 3-0
  15.01.
    16:00  ABS FC v Akwa United FC 3-1 (2-1)
`;
    const result = parseFootballTxt(input, { sourceCode: "openfootball-world", season: "2016-17" });
    expect(result.results).toHaveLength(2);
    expect(result.fixtures[0].kickoffAt).toBe("2016-01-14T00:00:00.000Z");
    expect(result.fixtures[1].kickoffAt).toBe("2016-01-15T00:00:00.000Z");
    expect(result.results[1]).toMatchObject({ homeGoals: 3, awayGoals: 1 });
  });

  it("advances the inferred calendar year when a season crosses December", () => {
    const input = `= League | Season 2023/2024
▪ Matchday 1
  29.12.
    Home FC v Away FC 1-0
  02.01.
    Home Two v Away Two 2-1
`;
    const result = parseFootballTxt(input, { sourceCode: "openfootball-world" });
    expect(result.fixtures.map((fixture) => fixture.kickoffAt)).toEqual([
      "2023-12-29T00:00:00.000Z",
      "2024-01-02T00:00:00.000Z"
    ]);
  });


  it("keeps every date inside the correct season year even when matchday dates are out of order", () => {
    const input = `= League | Season 2023/2024
# Date Sat Sep 30 2023 - Sun Jun 30 2024
  Sat Sep 30 2023
    First FC v Second FC 1-0
  12.01.
    Third FC v Fourth FC 2-1
  23.06.
    Fifth FC v Sixth FC 0-0
  28.04.
    Seventh FC v Eighth FC 3-2
`;
    const result = parseFootballTxt(input, { sourceCode: "openfootball-world" });
    expect(result.fixtures.map((fixture) => fixture.kickoffAt)).toEqual([
      "2023-09-30T00:00:00.000Z",
      "2024-01-12T00:00:00.000Z",
      "2024-06-23T00:00:00.000Z",
      "2024-04-28T00:00:00.000Z"
    ]);
  });


  it("parses timed matchday headers and date ranges declared with plural Dates", () => {
    const input = `= England | Premier League 2025/26
# Dates Fri Aug 15 2025 - Sun May 24 2026 (282d)
▪ Regular Season - 1
Fri Aug 15 19:00 UTC+0 @ Anfield, Liverpool
  Liverpool v Bournemouth 4-2 (1-0)
Sat Aug 16 12:30 UTC+1 @ Villa Park, Birmingham
  Aston Villa v Newcastle United 0-0 (0-0)
`;
    const result = parseFootballTxt(input, { sourceCode: "openfootball-england", season: "2025-26" });
    expect(result.results).toHaveLength(2);
    expect(result.fixtures.map((fixture) => fixture.kickoffAt)).toEqual([
      "2025-08-15T00:00:00.000Z",
      "2025-08-16T00:00:00.000Z"
    ]);
  });

  it("rejects missing year metadata rather than guessing", () => {
    const result = parseFootballTxt("= League\n  Sat Feb 1\n    A v B 1-0", { sourceCode: "x" });
    expect(result.results).toHaveLength(0);
    expect(result.issues[0].code).toBe("MISSING_COLUMN");
  });
});
