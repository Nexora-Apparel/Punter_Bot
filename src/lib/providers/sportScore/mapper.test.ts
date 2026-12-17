import { describe, expect, it } from "vitest";
import { mapSportScoreFixture, mapSportScoreResult } from "./mapper";
import type { SportScoreMatch } from "./client";
const fixture: SportScoreMatch = {
  home:"Inter Lagos",away:"Rivers United",home_slug:"inter-lagos",away_slug:"rivers-united",
  competition:"Nigeria Premier League",competition_slug:"nigeria-premier-league",country:"Nigeria",
  home_score:"2",away_score:"3",status:"finished",status_text:"Finished",
  time:"2026-12-14T15:00:00+00:00",url:"/football/match/inter-lagos-rivers-united"
};
describe("SportScore normalization", () => {
  it("maps stable slugs, names, UTC kickoff and calendar-year partition", () => {
    expect(mapSportScoreFixture(fixture)).toMatchObject({
      externalId:fixture.url,competitionExternalId:"nigeria-premier-league",season:"CY2026",
      homeTeamExternalId:"inter-lagos",awayTeamExternalId:"rivers-united",
      kickoffAt:"2026-12-14T15:00:00.000Z",status:"finished"
    });
  });
  it("maps upcoming to scheduled", () => expect(mapSportScoreFixture({...fixture,status:"upcoming"}).status).toBe("scheduled"));
  it("accepts digit-string scores only for finished status", () => {
    expect(mapSportScoreResult(fixture)).toMatchObject({fixtureExternalId:fixture.url,homeGoals:2,awayGoals:3});
    expect(() => mapSportScoreResult({...fixture,status:"upcoming"})).toThrow(/not confirmed finished/);
  });
  it("rejects malformed scores and timestamps without explicit timezone", () => {
    expect(() => mapSportScoreResult({...fixture,home_score:"2.5"})).toThrow(/home_score/);
    expect(() => mapSportScoreFixture({...fixture,time:"2026-12-14 15:00:00"})).toThrow(/explicit timezone/);
  });
  it("rejects identical teams", () => expect(() => mapSportScoreFixture({...fixture,away_slug:fixture.home_slug})).toThrow(/identical/));
});
