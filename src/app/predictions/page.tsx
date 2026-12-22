import Link from "next/link";
import { and, asc, desc, eq, gte, gt, inArray, lt, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDatabase } from "@/lib/db";
import { competitions, fixtures, modelVersions, predictions, teams } from "@/lib/db/schema";
import { buildDailySlate } from "@/lib/domain/daily-slate";
import { getLagosDayWindow } from "@/lib/dates/lagos";

export const dynamic = "force-dynamic";

function stripScope(value: string) { return value.split("::").at(-1) ?? value; }
function marketLabel(market: string) {
  return ({ "1x2": "1X2", btts: "Both Teams To Score", over_under_15: "Over/Under 1.5", over_under_25: "Over/Under 2.5", over_under_35: "Over/Under 3.5" } as Record<string,string>)[market] ?? market;
}
function probabilityText(market: string, probabilities: Record<string, number>) {
  const labels: Record<string,string> = market === "1x2"
    ? { home: "Home", draw: "Draw", away: "Away" }
    : market === "btts"
      ? { yes: "Yes", no: "No" }
      : { over: "Over", under: "Under" };
  return Object.entries(probabilities).map(([key,value]) => (labels[key] ?? key) + " " + Math.round(value * 100) + "%").join(" · ");
}

export default async function PredictionsPage() {
  const now = new Date();
  const { localDate, startUtc, endUtc } = getLagosDayWindow(now);
  const db = getDatabase();
  const [model] = await db.select({ id: modelVersions.id, version: modelVersions.version })
    .from(modelVersions).orderBy(desc(modelVersions.createdAt)).limit(1);
  const fixtureHomeTeams = alias(teams, "slate_home_teams");
  const fixtureAwayTeams = alias(teams, "slate_away_teams");
  const fixtureCandidates = await db.select({
    id: fixtures.id,
    competition: competitions.canonicalName,
    homeTeam: fixtureHomeTeams.canonicalName,
    awayTeam: fixtureAwayTeams.canonicalName,
    kickoffAt: fixtures.kickoffAt,
    status: fixtures.status,
    hasConfirmedResult: sql<boolean>`exists (select 1 from match_results mr where mr.fixture_id = ${fixtures.id})`
  }).from(fixtures)
    .innerJoin(competitions, eq(fixtures.competitionId, competitions.id))
    .innerJoin(fixtureHomeTeams, eq(fixtures.homeTeamId, fixtureHomeTeams.id))
    .innerJoin(fixtureAwayTeams, eq(fixtures.awayTeamId, fixtureAwayTeams.id))
    .where(and(
      gte(fixtures.kickoffAt, startUtc),
      lt(fixtures.kickoffAt, endUtc),
      inArray(fixtures.status, ["scheduled", "not_started"])
    ))
    .orderBy(asc(fixtures.kickoffAt));
  const slate = buildDailySlate({
    now,
    timezone: "Africa/Lagos",
    fixtures: fixtureCandidates.map((fixture) => ({
      id: fixture.id,
      competition: fixture.competition,
      homeTeam: stripScope(fixture.homeTeam),
      awayTeam: stripScope(fixture.awayTeam),
      kickoffAt: fixture.kickoffAt.toISOString(),
      status: fixture.status,
      hasConfirmedResult: fixture.hasConfirmedResult
    }))
  });

  const homeTeams = alias(teams, "prediction_home_teams");
  const awayTeams = alias(teams, "prediction_away_teams");
  const rows = model ? await db.select({
    fixtureId: predictions.fixtureId, market: predictions.market,
    probabilities: predictions.probabilities, inputSnapshot: predictions.inputSnapshot,
    publishedAt: predictions.publishedAt, generatedAt: predictions.generatedAt,
    competition: competitions.canonicalName, homeTeam: homeTeams.canonicalName,
    awayTeam: awayTeams.canonicalName, kickoffAt: fixtures.kickoffAt
  }).from(predictions)
    .innerJoin(fixtures, eq(predictions.fixtureId, fixtures.id))
    .innerJoin(competitions, eq(fixtures.competitionId, competitions.id))
    .innerJoin(homeTeams, eq(fixtures.homeTeamId, homeTeams.id))
    .innerJoin(awayTeams, eq(fixtures.awayTeamId, awayTeams.id))
    .where(and(eq(predictions.modelVersionId, model.id), gte(fixtures.kickoffAt, startUtc), lt(fixtures.kickoffAt, endUtc), gt(fixtures.kickoffAt, now)))
    .orderBy(desc(predictions.generatedAt)) : [];

  const grouped = new Map<string, {
    fixtureId: string; competition: string; homeTeam: string; awayTeam: string; kickoffAt: Date;
    expectedGoals: { home: number; away: number } | null; teamHistoryAvailable: boolean;
    markets: Array<{ market: string; selection: string; confidence: number; status: string; publishable: boolean; probabilities: Record<string,number> }>;
  }>();
  for (const row of rows) {
    const snapshot = row.inputSnapshot as Record<string, unknown>;
    let fixture = grouped.get(row.fixtureId);
    if (!fixture) {
      const expected = snapshot.expectedGoals as {home?:number;away?:number} | undefined;
      fixture = {
        fixtureId: row.fixtureId, competition: row.competition,
        homeTeam: stripScope(row.homeTeam), awayTeam: stripScope(row.awayTeam),
        kickoffAt: row.kickoffAt,
        expectedGoals: expected && typeof expected.home === "number" && typeof expected.away === "number" ? {home:expected.home,away:expected.away} : null,
        teamHistoryAvailable: snapshot.teamHistoryAvailable === true,
        markets: []
      };
      grouped.set(row.fixtureId, fixture);
    }
    if (fixture.markets.some((item) => item.market === row.market)) continue;
    fixture.markets.push({
      market: row.market,
      selection: String(snapshot.selection ?? "—"),
      confidence: Number(snapshot.confidence ?? 0),
      status: String(snapshot.status ?? "unknown"),
      publishable: row.publishedAt !== null && snapshot.publishable === true,
      probabilities: row.probabilities as Record<string,number>
    });
  }
  const time = new Intl.DateTimeFormat("en-NG", {timeZone:"Africa/Lagos",hour:"2-digit",minute:"2-digit"});
  return (
    <main className="shell">
      <header className="topbar"><Link href="/" className="brand-mark">P</Link><div><p className="eyebrow">PUNTER AI</p><h1>Predictions</h1></div><nav className="site-nav" aria-label="Main navigation"><Link href="/predictions">Predictions</Link><Link href="/fixtures">Fixtures</Link><Link href="/results">Results</Link><Link href="/performance">Performance</Link></nav></header>
      <section className="intro"><p className="eyebrow">AFRICA/LAGOS · {localDate}</p><h2>Market forecasts with publication gates.</h2><p className="intro-copy">A probability is not a promise. Only markets passing their own confidence, team-history and calibration checks are published.</p></section>
      <section className="section-heading"><div><p className="eyebrow">MODEL</p><h2>{model?.version ?? "No trained model"}</h2></div><span className="muted">{slate.eligibleCount} eligible · {slate.fixtures.length} shown · {grouped.size} model-backed</span></section>
      <section className="module-grid">
        {slate.fixtures.map((candidate) => {
          const fixture = grouped.get(candidate.id);
          return (
            <article className="module-card" key={candidate.id}>
              <div className="module-card-top"><h3>{stripScope(candidate.homeTeam)} vs {stripScope(candidate.awayTeam)}</h3><span className="status-dot" /></div>
              <p>{stripScope(candidate.competition)} · {time.format(new Date(candidate.kickoffAt))}</p>
              {fixture ? (
                <>
                  <p>Historical team state validated · Expected goals {fixture.expectedGoals ? fixture.expectedGoals.home.toFixed(2) + " – " + fixture.expectedGoals.away.toFixed(2) : "—"}</p>
                  {fixture.markets.map((market) => (
                    <div className="market-line" key={market.market}>
                      <div><strong>{marketLabel(market.market)}</strong><span>{market.publishable ? "Published" : "Gated · " + market.status}</span></div>
                      <p>{market.publishable ? market.selection + " · " + Math.round(market.confidence * 100) + "% confidence" : "No published pick"}</p>
                      <small>{probabilityText(market.market, market.probabilities)}</small>
                    </div>
                  ))}
                </>
              ) : (
                <div className="market-line">
                  <div><strong>Forecast withheld</strong><span>Validated-history gate</span></div>
                  <p>No probabilities published. One or both teams lack the required validated venue history in a compatible competition model.</p>
                </div>
              )}
            </article>
          );
        })}
        {slate.fixtures.length === 0 ? <article className="module-card"><h3>No eligible upcoming fixtures</h3><p>There are no verified senior fixtures remaining today in the Africa/Lagos calendar. Fixtures are never borrowed from another date or fabricated.</p></article> : null}
      </section>
      <footer><span>PUNTER AI · PUBLIC PREDICTIONS</span><span><a href="https://sportscore.com" target="_blank">Powered by SportScore</a></span></footer>
    </main>
  );
}
