import Link from "next/link";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDatabase } from "@/lib/db";
import { competitions, fixtures, matchResults, resultConflicts, sourceRecords, teams } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

function stripScope(value: string) {
  return value.split("::").at(-1) ?? value;
}

export default async function ResultsPage() {
  const now = new Date();
  const since = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  const db = getDatabase();
  const homeTeams = alias(teams, "history_home_teams");
  const awayTeams = alias(teams, "history_away_teams");
  const rows = await db.select({
    fixtureId: fixtures.id,
    competition: competitions.canonicalName,
    homeTeam: homeTeams.canonicalName,
    awayTeam: awayTeams.canonicalName,
    kickoffAt: fixtures.kickoffAt,
    homeGoals: matchResults.homeGoals,
    awayGoals: matchResults.awayGoals,
    sourceCode: sourceRecords.sourceCode
  }).from(matchResults)
    .innerJoin(fixtures, eq(matchResults.fixtureId, fixtures.id))
    .innerJoin(competitions, eq(fixtures.competitionId, competitions.id))
    .innerJoin(homeTeams, eq(fixtures.homeTeamId, homeTeams.id))
    .innerJoin(awayTeams, eq(fixtures.awayTeamId, awayTeams.id))
    .leftJoin(sourceRecords, eq(matchResults.sourceRecordId, sourceRecords.id))
    .where(gte(fixtures.kickoffAt, since))
    .orderBy(desc(fixtures.kickoffAt))
    .limit(200);
  const [conflicts] = await db.select({
    count: sql<number>`count(*)::int`
  }).from(resultConflicts).where(eq(resultConflicts.resolutionStatus, "open"));
  const dateTime = new Intl.DateTimeFormat("en-NG", {
    timeZone: "Africa/Lagos", day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });

  return (
    <main className="shell">
      <header className="topbar">
        <Link href="/" className="brand-mark">P</Link>
        <div><p className="eyebrow">PUNTER AI</p><h1>Match History</h1></div>
        <nav className="site-nav" aria-label="Main navigation">
          <Link href="/predictions">Predictions</Link>
          <Link href="/fixtures">Fixtures</Link>
          <Link href="/results" aria-current="page">Results</Link>
          <Link href="/performance">Performance</Link>
        </nav>
      </header>
      <section className="intro">
        <p className="eyebrow">CONFIRMED RESULTS · LAST 90 DAYS</p>
        <h2>Historical match results.</h2>
        <p className="intro-copy">Scores appear only after a result has been confirmed and stored. This page shows the latest 200 confirmed results in the production match archive; it does not expose the model-training seed as a full match-by-match archive.</p>
      </section>
      <section className="metrics">
        <article><span>Results shown</span><strong>{rows.length}</strong></article>
        <article><span>Open score conflicts</span><strong>{Number(conflicts?.count ?? 0)}</strong></article>
      </section>
      <section className="module-grid">
        {rows.map((row) => (
          <article className="module-card" key={row.fixtureId}>
            <div className="module-card-top">
              <h3>{stripScope(row.homeTeam)} {row.homeGoals} – {row.awayGoals} {stripScope(row.awayTeam)}</h3>
              <span className="status-dot" />
            </div>
            <p>{stripScope(row.competition)} · {dateTime.format(row.kickoffAt)}</p>
            <small>Verified source: {row.sourceCode ?? "source not recorded"}</small>
          </article>
        ))}
        {rows.length === 0 ? <article className="module-card"><h3>No confirmed results in this period</h3><p>Results appear here after the daily sync confirms and stores full-time scores.</p></article> : null}
      </section>
      <footer>
        <span>PUNTER AI · CONFIRMED MATCH HISTORY</span>
        <span><Link href="/performance">View prediction accuracy</Link></span>
      </footer>
    </main>
  );
}
