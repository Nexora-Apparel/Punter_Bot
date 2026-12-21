import { describe, expect, it } from "vitest";
import { parseHistoricalResultsCsv } from "./csv-results";

describe("parseHistoricalResultsCsv", () => {
  const options = { sourceCode: "test-csv", competitionName: "Premier League", countryCode: "GB", season: "2024-25" };

  it("parses common Football-Data CSV columns and preserves quoted commas", () => {
    const csv = 'Date,HomeTeam,AwayTeam,FTHG,FTAG,Referee\n16/08/24,"A, United",Town,2,1,Ref A\n';
    const result = parseHistoricalResultsCsv(csv, options);
    expect(result.fixtures).toHaveLength(1);
    expect(result.fixtures[0].homeTeamName).toBe("A, United");
    expect(result.fixtures[0].status).toBe("finished");
    expect(result.results[0]).toMatchObject({ homeGoals: 2, awayGoals: 1 });
    expect(result.fixtures[0].raw.datePrecision).toBe("date");
  });

  it("parses ISO dates and optional UTC kickoff times", () => {
    const result = parseHistoricalResultsCsv("Date,Time,Home,Away,HG,AG\n2025-02-01,19:45,Home FC,Away FC,0,0", options);
    expect(result.fixtures[0].kickoffAt).toBe("2025-02-01T19:45:00.000Z");
    expect(result.fixtures[0].status).toBe("finished");
  });

  it("keeps unscored fixtures but does not create results", () => {
    const result = parseHistoricalResultsCsv("Date,HomeTeam,AwayTeam,FTHG,FTAG\n10/08/25,Home,Away,,", options);
    expect(result.fixtures[0].status).toBe("scheduled");
    expect(result.results).toHaveLength(0);
  });

  it("rejects invalid scores, dates, and duplicate identities", () => {
    const csv = "Date,HomeTeam,AwayTeam,FTHG,FTAG\n31/02/25,A,B,1,0\n01/03/25,A,B,-1,0\n02/03/25,A,B,2,0\n02/03/25,A,B,2,0";
    const result = parseHistoricalResultsCsv(csv, options);
    expect(result.issues.map((issue) => issue.code)).toEqual(["INVALID_DATE", "INVALID_SCORE", "DUPLICATE_ROW"]);
    expect(result.results).toHaveLength(1);
  });

  it("reports missing required columns without guessing", () => {
    const result = parseHistoricalResultsCsv("Date,HomeTeam,AwayTeam\n01/01/25,A,B", options);
    expect(result.issues[0].code).toBe("MISSING_COLUMN");
  });
});
