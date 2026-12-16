import Link from "next/link";
import { and, desc, eq, gte, lt } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDatabase } from "@/lib/db";
import { competitions, fixtures, matchResults, resultConflicts, sourceRecords, teams } from "@/lib/db/schema";
import { getOwnerSession } from "@/lib/auth/guard";
import { getLagosDayWindow } from "@/lib/dates/lagos";

export const dynamic = "force-dynamic";
function stripScope(value:string){return value.split("::").at(-1) ?? value;}

export default async function ResultsPage() {
  const access = await getOwnerSession();
  if (access.status === "not_configured") redirect("/setup-required");
  if (access.status === "unauthenticated") redirect("/sign-in");
  if (access.status === "forbidden") redirect("/access-denied");

  const {localDate,startUtc,endUtc}=getLagosDayWindow(new Date(),-1);
  const db=getDatabase();
  const homeTeams=(await import("drizzle-orm/pg-core")).alias(teams,"result_home_teams");
  const awayTeams=(await import("drizzle-orm/pg-core")).alias(teams,"result_away_teams");
  const rows=await db.select({
    competition:competitions.canonicalName,homeTeam:homeTeams.canonicalName,awayTeam:awayTeams.canonicalName,
    kickoffAt:fixtures.kickoffAt,homeGoals:matchResults.homeGoals,awayGoals:matchResults.awayGoals,
    sourceCode:sourceRecords.sourceCode
  }).from(matchResults)
    .innerJoin(fixtures,eq(matchResults.fixtureId,fixtures.id))
    .innerJoin(competitions,eq(fixtures.competitionId,competitions.id))
    .innerJoin(homeTeams,eq(fixtures.homeTeamId,homeTeams.id))
    .innerJoin(awayTeams,eq(fixtures.awayTeamId,awayTeams.id))
    .leftJoin(sourceRecords,eq(matchResults.sourceRecordId,sourceRecords.id))
    .where(and(gte(fixtures.kickoffAt,startUtc),lt(fixtures.kickoffAt,endUtc)))
    .orderBy(desc(fixtures.kickoffAt));
  const [conflictCount]=await db.select({count:resultConflicts.id}).from(resultConflicts).where(eq(resultConflicts.resolutionStatus,"open"));
  const time=new Intl.DateTimeFormat("en-NG",{timeZone:"Africa/Lagos",hour:"2-digit",minute:"2-digit"});
  return (
    <main className="shell">
      <header className="topbar"><Link href="/" className="brand-mark">P</Link><div><p className="eyebrow">PUNTER AI</p><h1>Results</h1></div><Link href="/">Dashboard</Link></header>
      <section className="intro"><p className="eyebrow">PREVIOUS LOCAL DAY · {localDate}</p><h2>Confirmed full-time results.</h2><p className="intro-copy">Conflicting scores are quarantined. The first confirmed result is never silently overwritten.</p></section>
      <section className="metrics"><article><span>Confirmed results</span><strong>{rows.length}</strong></article><article><span>Open score conflicts</span><strong>{Number(conflictCount?.count ?? 0)}</strong></article></section>
      <section className="module-grid">
        {rows.map((row,index)=><article className="module-card" key={row.competition+row.homeTeam+row.kickoffAt.toISOString()+index}>
          <div className="module-card-top"><h3>{stripScope(row.homeTeam)} {row.homeGoals} – {row.awayGoals} {stripScope(row.awayTeam)}</h3><span className="status-dot"/></div>
          <p>{row.competition} · {time.format(row.kickoffAt)}</p><small>Source: {row.sourceCode ?? "unavailable"}</small>
        </article>)}
        {rows.length===0?<article className="module-card"><h3>No results settled for this date</h3><p>The daily sync settles only confirmed full-time scores.</p></article>:null}
      </section>
      <footer><span>PUNTER AI · PRIVATE INSTANCE</span><span><a href="https://sportscore.com" target="_blank">Powered by SportScore</a></span></footer>
    </main>
  );
}
