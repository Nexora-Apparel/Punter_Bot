import Link from "next/link";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDatabase } from "@/lib/db";
import { competitions, fixtures, matchResults, teams } from "@/lib/db/schema";
import { getOwnerSession } from "@/lib/auth/guard";
import { getLagosDayWindow } from "@/lib/dates/lagos";

export const dynamic = "force-dynamic";

export default async function FixturesPage() {
  const access = await getOwnerSession();
  if (access.status === "not_configured") redirect("/setup-required");
  if (access.status === "unauthenticated") redirect("/sign-in");
  if (access.status === "forbidden") redirect("/access-denied");

  const { localDate, startUtc, endUtc } = getLagosDayWindow();
  const db = getDatabase();
  const homeTeams = (await import("drizzle-orm/pg-core")).alias(teams, "fixture_home_teams");
  const awayTeams = (await import("drizzle-orm/pg-core")).alias(teams, "fixture_away_teams");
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

  const time = new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" });
  return (
    <main className="shell">
      <header className="topbar"><Link href="/" className="brand-mark">P</Link><div><p className="eyebrow">PUNTER AI</p><h1>Fixtures</h1></div><Link href="/">Dashboard</Link></header>
      <section className="intro"><p className="eyebrow">AFRICA/LAGOS · {localDate}</p><h2>Today's verified fixture schedule.</h2><p className="intro-copy">Only fixtures returned by the source and normalized with provenance are shown. The list is never padded to reach a target.</p></section>
      <section className="metrics"><article><span>Fixtures today</span><strong>{rows.length}</strong></article><article><span>Scheduled</span><strong>{rows.filter((r) => r.status === "scheduled").length}</strong></article><article><span>Finished</span><strong>{rows.filter((r) => r.status === "finished").length}</strong></article><article><span>Results stored</span><strong>{rows.filter((r) => r.homeGoals !== null).length}</strong></article></section>
      <section className="module-grid">
        {rows.map((row) => (
          <article className="module-card" key={row.id}>
            <div className="module-card-top"><h3>{row.homeTeam.split("::").at(-1)} vs {row.awayTeam.split("::").at(-1)}</h3><span className="status-dot" /></div>
            <p>{row.competition} · {time.format(row.kickoffAt)}</p>
            <strong>{row.homeGoals === null ? row.status : row.homeGoals + " – " + row.awayGoals}</strong>
          </article>
        ))}
        {rows.length === 0 ? <article className="module-card"><h3>No fixtures imported</h3><p>The keyless daily sync has not populated today's schedule yet.</p></article> : null}
      </section>
      <footer><span>PUNTER AI · PRIVATE INSTANCE</span><span><a href="https://sportscore.com" target="_blank">Powered by SportScore</a></span></footer>
    </main>
  );
}
