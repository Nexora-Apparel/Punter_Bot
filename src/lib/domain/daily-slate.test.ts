import { describe, expect, it } from "vitest";
import { buildDailySlate, type DailyFixtureCandidate } from "./daily-slate";

const fixture = (id: string, kickoffAt: string, competition = "League A"): DailyFixtureCandidate => ({ id, competition, homeTeam: "Home FC", awayTeam: "Away FC", kickoffAt, status: "scheduled" });

describe("daily fixture slate", () => {
 const now = new Date("2026-12-16T10:00:00.000Z");
 it("includes only not-yet-started fixtures on the current Lagos calendar day", () => {
  const slate = buildDailySlate({ now, fixtures: [fixture("today-later","2026-12-16T15:00:00.000Z"),fixture("today-earlier","2026-12-16T09:00:00.000Z"),fixture("tomorrow","2026-12-17T12:00:00.000Z"),fixture("yesterday","2026-12-15T12:00:00.000Z"),{...fixture("finished","2026-12-16T16:00:00.000Z"),status:"finished"}] });
  expect(slate.localDate).toBe("2026-12-16"); expect(slate.fixtures.map(x=>x.id)).toEqual(["today-later"]); expect(slate.targetMet).toBe(false);
 });
 it("excludes futsal, women's, youth, and friendly competitions from the senior slate", () => {
  const excluded = ["Spanish Futsal Division de Honor", "France Women's Division 1", "UAE U21 League", "International Club Friendly"];
  const slate = buildDailySlate({ now, fixtures: excluded.map((competition, i) => fixture("excluded-" + i, "2026-12-16T15:00:00.000Z", competition)) });
  expect(slate.fixtures).toHaveLength(0);
  expect(slate.eligibleCount).toBe(0);
 });
 it("excludes reserve B and II teams from the senior slate", () => {
  const reserveTeams: DailyFixtureCandidate[] = [
   {...fixture("celta-b","2026-12-16T15:00:00.000Z"),homeTeam:"Celta Vigo B"},
   {...fixture("hilal-b","2026-12-16T15:00:00.000Z"),awayTeam:"Al Hilal Omdurman B"},
   {...fixture("united-ii","2026-12-16T15:00:00.000Z"),homeTeam:"Manchester United II"}
  ];
  const slate = buildDailySlate({ now, fixtures: reserveTeams });
  expect(slate.fixtures).toHaveLength(0);
  expect(slate.eligibleCount).toBe(0);
 });
 it("excludes localized women's leagues and youth markers in competition or team names", () => {
  const excluded: DailyFixtureCandidate[] = [
   fixture("frauen","2026-12-16T15:00:00.000Z","German Frauen Bundesliga"),
   fixture("feminin","2026-12-16T15:00:00.000Z","Morocco Division 1 Féminin"),
   fixture("primavera","2026-12-16T15:00:00.000Z","Italian Campionato Primavera 1"),
   {...fixture("team-youth","2026-12-16T15:00:00.000Z"),homeTeam:"Torino U20"},
   {...fixture("team-women","2026-12-16T15:00:00.000Z"),awayTeam:"Union Berlin Women"},
   {...fixture("team-heroines","2026-12-16T15:00:00.000Z"),awayTeam:"Chitoliro Heroines"}
  ];
  const slate = buildDailySlate({ now, fixtures: excluded });
  expect(slate.fixtures).toHaveLength(0);
  expect(slate.eligibleCount).toBe(0);
 });
 it("caps at 25 and spreads selections across competitions", () => {
  const fixtures = Array.from({length:30},(_,i)=>fixture("f-"+i,"2026-12-16T"+String(11+Math.floor(i/3)).padStart(2,"0")+":00:00.000Z",i%2?"League B":"League A"));
  const slate=buildDailySlate({now,fixtures}); expect(slate.fixtures).toHaveLength(25); expect(slate.capped).toBe(true); expect(new Set(slate.fixtures.map(x=>x.competition)).size).toBe(2);
 });
 it("reports fewer than 21 when fewer real eligible fixtures exist",()=>{ const slate=buildDailySlate({now,fixtures:Array.from({length:7},(_,i)=>fixture("f-"+i,"2026-12-16T"+String(12+i).padStart(2,"0")+":00:00.000Z"))}); expect(slate.fixtures).toHaveLength(7); expect(slate.targetMet).toBe(false); });
 it("excludes settled and invalid same-team fixtures",()=>{ const slate=buildDailySlate({now,fixtures:[{...fixture("settled","2026-12-16T14:00:00.000Z"),hasConfirmedResult:true},{...fixture("same","2026-12-16T14:00:00.000Z"),awayTeam:"Home FC"}]}); expect(slate.fixtures).toHaveLength(0); });
 it("uses Lagos local-day boundaries",()=>{ const slate=buildDailySlate({now:new Date("2026-12-16T20:00:00.000Z"),fixtures:[fixture("today","2026-12-16T21:00:00.000Z"),fixture("tomorrow","2026-12-16T23:00:00.000Z")]}); expect(slate.localDate).toBe("2026-12-16"); expect(slate.fixtures.map(x=>x.id)).toEqual(["today"]); });
});
