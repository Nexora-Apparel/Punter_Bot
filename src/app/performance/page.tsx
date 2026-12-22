import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { getDatabase } from "@/lib/db";
import { predictionOutcomes, predictions } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export default async function PerformancePage() {
  const db=getDatabase();
  const rows=await db.select({
    market:predictions.market,
    settled:sql<number>`count(*)::int`,
    correct:sql<number>`count(*) FILTER (WHERE ${predictions.inputSnapshot} ->> 'selection' = ${predictionOutcomes.outcome})::int`,
    published:sql<number>`count(*) FILTER (WHERE ${predictions.publishedAt} IS NOT NULL)::int`,
    publishedCorrect:sql<number>`count(*) FILTER (WHERE ${predictions.publishedAt} IS NOT NULL AND ${predictions.inputSnapshot} ->> 'selection' = ${predictionOutcomes.outcome})::int`
  }).from(predictions).innerJoin(predictionOutcomes,eq(predictions.id,predictionOutcomes.predictionId))
    .where(eq(predictionOutcomes.settlementStatus,"settled")).groupBy(predictions.market);

  return (
    <main className="shell">
      <header className="topbar"><Link href="/" className="brand-mark">P</Link><div><p className="eyebrow">PUNTER AI</p><h1>Performance</h1></div><nav className="site-nav" aria-label="Main navigation"><Link href="/predictions">Predictions</Link><Link href="/fixtures">Fixtures</Link><Link href="/results">Results</Link><Link href="/performance">Performance</Link></nav></header>
      <section className="intro"><p className="eyebrow">LIVE SETTLEMENT LEDGER</p><h2>Measure every market separately.</h2><p className="intro-copy">Accuracy is calculated only from settled predictions. Published-pick accuracy and all-forecast accuracy are kept separate; small samples are not treated as proof of skill.</p></section>
      <section className="module-grid">
        {rows.map((row)=><article className="module-card" key={row.market}>
          <div className="module-card-top"><h3>{row.market.toUpperCase()}</h3><span className="status-dot"/></div>
          <p>All forecasts: {row.correct}/{row.settled} correct · {row.settled ? (100*row.correct/row.settled).toFixed(1)+"%" : "—"}</p>
          <p>Published: {row.publishedCorrect}/{row.published} correct · {row.published ? (100*row.publishedCorrect/row.published).toFixed(1)+"%" : "—"}</p>
          <small>Sample size: {row.settled} settled · Published coverage: {row.settled ? (100*row.published/row.settled).toFixed(1)+"%" : "—"}</small>
        </article>)}
        {rows.length===0?<article className="module-card"><h3>No settled predictions yet</h3><p>Performance metrics will appear after forecasts and verified full-time results have both been recorded.</p></article>:null}
      </section>
      <footer><span>PUNTER AI · PUBLIC PERFORMANCE</span><span>Live metrics are not a guarantee of future accuracy. <a href="https://sportscore.com" target="_blank" rel="dofollow">Powered by SportScore</a>.</span></footer>
    </main>
  );
}
