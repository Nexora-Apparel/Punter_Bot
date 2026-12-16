import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDatabase } from "@/lib/db";
import { predictionOutcomes, predictions } from "@/lib/db/schema";
import { getOwnerSession } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

export default async function PerformancePage() {
  const access = await getOwnerSession();
  if (access.status === "not_configured") redirect("/setup-required");
  if (access.status === "unauthenticated") redirect("/sign-in");
  if (access.status === "forbidden") redirect("/access-denied");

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
      <header className="topbar"><Link href="/" className="brand-mark">P</Link><div><p className="eyebrow">PUNTER AI</p><h1>Performance</h1></div><Link href="/">Dashboard</Link></header>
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
      <footer><span>PUNTER AI · PRIVATE INSTANCE</span><span>Live metrics are not a guarantee of future accuracy.</span></footer>
    </main>
  );
}
