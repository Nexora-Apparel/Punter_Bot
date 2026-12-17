import Link from "next/link";
import { and, desc, eq, gte, lt } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { redirect } from "next/navigation";
import { getDatabase } from "@/lib/db";
import { competitions, fixtures, modelVersions, predictions, sources, teams } from "@/lib/db/schema";
import { getOwnerSession } from "@/lib/auth/guard";
import { getLagosDayWindow } from "@/lib/dates/lagos";
import { GeneratePredictionsButton } from "./generate-button";
import { SyncFixturesButton } from "./sync-fixtures-button";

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
  const access = await getOwnerSession();
  if (access.status === "not_configured") redirect("/setup-required");
  if (access.status === "unauthenticated") redirect("/sign-in");
  if (access.status === "forbidden") redirect("/access-denied");

  const { localDate, startUtc, endUtc } = getLagosDayWindow();
  const db = getDatabase();
  const [previewMarker] = await db.select({ id: sources.id }).from(sources)
    .where(eq(sources.code, "punter_preview_branch_probe")).limit(1);
  const [model] = await db.select({ id: modelVersions.id, version: modelVersions.version })
    .from(modelVersions).orderBy(desc(modelVersions.createdAt)).limit(1);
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
    .where(and(eq(predictions.modelVersionId, model.id), gte(fixtures.kickoffAt, startUtc), lt(fixtures.kickoffAt, endUtc)))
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
      <header className="topbar"><Link href="/" className="brand-mark">P</Link><div><p className="eyebrow">PUNTER AI</p><h1>Predictions</h1></div><Link href="/">Dashboard</Link></header>
      <section className="intro"><p className="eyebrow">AFRICA/LAGOS · {localDate}</p><h2>Market forecasts with publication gates.</h2><p className="intro-copy">A probability is not a promise. Only markets passing their own confidence, team-history and calibration checks are published.</p>{previewMarker ? <SyncFixturesButton /> : null}<GeneratePredictionsButton /></section>
      <section className="section-heading"><div><p className="eyebrow">MODEL</p><h2>{model?.version ?? "No trained model"}</h2></div><span className="muted">{grouped.size} fixtures with forecast records</span></section>
      <section className="module-grid">
        {[...grouped.values()].map((fixture) => (
          <article className="module-card" key={fixture.fixtureId}>
            <div className="module-card-top"><h3>{fixture.homeTeam} vs {fixture.awayTeam}</h3><span className="status-dot" /></div>
            <p>{fixture.competition} · {time.format(fixture.kickoffAt)} · Expected goals {fixture.expectedGoals ? fixture.expectedGoals.home.toFixed(2) + " – " + fixture.expectedGoals.away.toFixed(2) : "—"}</p>
            <p>{fixture.teamHistoryAvailable ? "Historical team state available" : "Insufficient team history for publication"}</p>
            {fixture.markets.map((market) => (
              <div className="market-line" key={market.market}>
                <div><strong>{marketLabel(market.market)}</strong><span>{market.publishable ? "Published" : "Gated · " + market.status}</span></div>
                <p>{market.publishable ? market.selection + " · " + Math.round(market.confidence * 100) + "% confidence" : "No published pick"}</p>
                <small>{probabilityText(market.market, market.probabilities)}</small>
              </div>
            ))}
          </article>
        ))}
        {grouped.size === 0 ? <article className="module-card"><h3>No forecasts for today</h3><p>Import today&rsquo;s fixtures first, then generate forecasts. No fixtures or probabilities are fabricated to meet a daily target.</p></article> : null}
      </section>
      <footer><span>PUNTER AI · PRIVATE INSTANCE</span><span><a href="https://sportscore.com" target="_blank">Powered by SportScore</a></span></footer>
    </main>
  );
}
