import { describe, expect, it, vi } from "vitest";
import { SportScoreProvider } from "./provider";
import type { SportScoreClient, SportScoreDayResponse, SportScoreMatch } from "./client";
const fixture: SportScoreMatch = {
  home:"Inter Lagos",away:"Rivers United",home_slug:"inter-lagos",away_slug:"rivers-united",
  competition:"Nigeria Premier League",competition_slug:"nigeria-premier-league",
  home_score:"2",away_score:"3",status:"finished",time:"2026-12-14T15:00:00+00:00",
  url:"/football/match/inter-lagos-rivers-united"
};
describe("SportScore provider", () => {
  it("queries each UTC date intersecting a half-open time window", async () => {
    const getDayFixtures = vi.fn(async (date:string):Promise<SportScoreDayResponse> => ({
      sport:"football",date,count:date==="2026-12-15"?1:0,matches:date==="2026-12-15"?[{...fixture,time:"2026-12-15T01:00:00+00:00"}]:[]
    }));
    const provider = new SportScoreProvider({getDayFixtures} as unknown as SportScoreClient);
    const page = await provider.fetchFixtures("2026-12-14T23:00:00Z","2026-12-15T23:00:00Z");
    expect(getDayFixtures).toHaveBeenCalledTimes(6);
    expect(getDayFixtures).toHaveBeenNthCalledWith(1, "2026-12-14", { status: "finished" });
    expect(getDayFixtures).toHaveBeenNthCalledWith(2, "2026-12-14", { status: "live" });
    expect(getDayFixtures).toHaveBeenNthCalledWith(3, "2026-12-14", { status: "upcoming" });
    expect(getDayFixtures).toHaveBeenNthCalledWith(4, "2026-12-15", { status: "finished" });
    expect(getDayFixtures).toHaveBeenNthCalledWith(5, "2026-12-15", { status: "live" });
    expect(getDayFixtures).toHaveBeenNthCalledWith(6, "2026-12-15", { status: "upcoming" });
    expect(page.records).toHaveLength(1);
    expect(page.records[0].kickoffAt).toBe("2026-12-15T01:00:00.000Z");
    expect(page.complete).toBe(true);
  });
  it("keeps the upcoming fixture slate complete when only finished history is truncated", async () => {
    const getDayFixtures = vi.fn(async (date:string, options?:{status:string}):Promise<SportScoreDayResponse> => {
      if (options?.status === "finished") {
        return { sport:"football",date,count:201,matches:Array.from({length:200},(_,i)=>({...fixture,url:"/finished/"+i})) };
      }
      if (options?.status === "upcoming") {
        return { sport:"football",date,count:1,matches:[{...fixture,status:"scheduled",time:"2026-12-14T18:00:00Z"}] };
      }
      return { sport:"football",date,count:0,matches:[] };
    });
    const provider = new SportScoreProvider({getDayFixtures} as unknown as SportScoreClient);
    const page = await provider.fetchFixtures("2026-12-14T00:00:00Z","2026-12-15T00:00:00Z");
    expect(page.complete).toBe(true);
    expect(page.warnings).toContain("provider_day_may_be_truncated:2026-12-14:finished");
    expect(page.records.some((record) => record.status === "scheduled")).toBe(true);
  });
  it("blocks fixture generation when the upcoming feed itself is truncated", async () => {
    const getDayFixtures = vi.fn(async (date:string, options?:{status:string}):Promise<SportScoreDayResponse> => ({
      sport:"football",date,count:options?.status === "upcoming" ? 201 : 0,
      matches:options?.status === "upcoming" ? Array.from({length:200},(_,i)=>({...fixture,status:"scheduled",time:"2026-12-14T18:00:00Z",url:"/upcoming/"+i})) : []
    }));
    const provider = new SportScoreProvider({getDayFixtures} as unknown as SportScoreClient);
    const page = await provider.fetchFixtures("2026-12-14T00:00:00Z","2026-12-15T00:00:00Z");
    expect(page.complete).toBe(false);
    expect(page.warnings).toContain("provider_day_may_be_truncated:2026-12-14:upcoming");
  });
  it("maps only finished results and flags the 200-row ceiling", async () => {
    const matches = Array.from({length:200},(_,i)=>({...fixture,url:"/football/match/"+i}));
    const getDayFixtures = vi.fn(async (date:string):Promise<SportScoreDayResponse> => ({sport:"football",date,count:200,matches}));
    const provider = new SportScoreProvider({getDayFixtures} as unknown as SportScoreClient);
    const page = await provider.fetchResults("2026-12-14T00:00:00Z","2026-12-15T00:00:00Z");
    expect(page.records).toHaveLength(200);
    expect(page.records[0]).toMatchObject({homeGoals:2,awayGoals:3});
    expect(page.complete).toBe(false);
    expect(page.warnings).toContain("provider_day_may_be_truncated:2026-12-14");
  });
  it("rejects accidental large backfill windows", async () => {
    const provider = new SportScoreProvider();
    await expect(provider.fetchFixtures("2026-01-01T00:00:00Z","2026-02-01T00:00:00Z")).rejects.toThrow(/14 UTC calendar days/);
  });
});
