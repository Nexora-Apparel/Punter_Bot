import Link from "next/link";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDatabase } from "@/lib/db";
import { competitions, fixtures, matchResults, teams } from "@/lib/db/schema";
import { getLagosDayWindow } from "@/lib/dates/lagos";
import { buildDailySlate } from "@/lib/domain/daily-slate";

export const dynamic = "force-dynamic";

export default async function FixturesPage() {
  const now = new Date();
  const { localDate, startUtc, endUtc } = getLagosDayWindow(now);
  const db = getDatabase();
  const homeTeams = alias(teams, "fixture_home_teams");
  const awayTeams = alias(teams, "fixture_away_teams");
  const rows = await db.select({
    id: fixtures.id, competition: competitions.canonicalName,
    homeTeam: homeTeams.canonicalName, awayTeam: awayTeams.canonicalName,
    kickoffAt: fixtures.kickoffAt, status: fixtures.status,
    homeGoals: matchResults.homeGoals, awayGoals: matchResults.awayGoals
  }).from(fixtures)
    .innerJoin(competitions, eq(fixtures.competitionId, competitions.id))
    .innerJoin(homeTeams, eq(fixtures.homeTeamId, homeTeams.id))
    .innerJoin(awayTeams, eq(fixtures.awayTeamId, awayTeams.id))
    .leftJoin(matchResults, eq(fixtures.id, matchResults.fixtureId))
    .where(and(gte(fixtures.kickoffAt, startUtc), lt(fixtures.kickoffAt, endUtc)))
    .orderBy(asc(fixtures.kickoffAt));

  const slate = buildDailySlate({
    now,
    timezone: "Africa/Lagos",
    fixtures: rows.map((row) => ({
      id: row.id,
      competition: row.competition,
      homeTeam: row.homeTeam.split("::").at(-1) ?? row.homeTeam,
      awayTeam: row.awayTeam.split("::").at(-1) ?? row.awayTeam,
      kickoffAt: row.kickoffAt.toISOString(),
      status: row.status,
      hasConfirmedResult: row.homeGoals !== null
    }))
  });
  const selectedIds = new Set(slate.fixtures.map((fixture) => fixture.id));
  const displayRows = rows.filter((row) => selectedIds.has(row.id));
  const time = new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" });
  return (
    <main className="shell">
      <header className="topbar"><Link href="/" className="brand-mark">P</Link><div><p className="eyebrow">PUNTER AI</p><h1>Fixtures</h1></div><nav className="site-nav" aria-label="Main navigation"><Link href="/predictions">Predictions</Link><Link href="/fixtures">Fixtures</Link><Link href="/results">Results</Link><Link href="/performance">Performance</Link></nav></header>
      <section className="intro"><p className="eyebrow">AFRICA/LAGOS · {localDate}</p><h2>Today&rsquo;s verified fixture schedule.</h2><p className="intro-copy">Only fixtures returned by the source and normalized with provenance are shown. The list is never padded to reach a target.</p></section>
      <section className="metrics"><article><span>Selected today</span><strong>{slate.fixtures.length}</strong></article><article><span>Eligible before cap</span><strong>{slate.eligibleCount}</strong></article><article><span>Daily maximum</span><strong>{slate.maximum}</strong></article><article><span>21-match target</span><strong>{slate.targetMet ? "Met" : "Not met"}</strong></article></section>
      <section className="module-grid">
        {displayRows.map((row) => (
          <article className="module-card" key={row.id}>
            <div className="module-card-top"><h3>{row.homeTeam.split("::").at(-1)} vs {row.awayTeam.split("::").at(-1)}</h3><span className="status-dot" /></div>
            <p>{row.competition} · {time.format(row.kickoffAt)}</p>
            <strong>{row.homeGoals === null ? row.status : row.homeGoals + " – " + row.awayGoals}</strong>
          </article>
        ))}
        {displayRows.length === 0 ? <article className="module-card"><h3>No eligible upcoming fixtures</h3><p>Today&apos;s senior fixtures are filtered to the Lagos calendar day and capped at 25. The list is never padded with finished, youth, women&apos;s, or friendly matches.</p></article> : null}
      </section>
      <footer><span>PUNTER AI · PUBLIC FIXTURES</span><span><a href="https://sportscore.com" target="_blank">Powered by SportScore</a></span></footer>
    </main>
  );
}
