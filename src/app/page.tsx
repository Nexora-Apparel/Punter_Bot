import { desc, sql } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDatabase } from "@/lib/db";
import { fixtures, matchResults, modelVersions, predictions, sources } from "@/lib/db/schema";
import { getOwnerSession } from "@/lib/auth/guard";
import { SignOutButton } from "@/app/sign-out-button";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const access = await getOwnerSession();
  if (access.status === "not_configured") redirect("/setup-required");
  if (access.status === "unauthenticated") redirect("/sign-in");
  if (access.status === "forbidden") redirect("/access-denied");

  let metrics = {
    sources: 0,
    fixtures: 0,
    results: 0,
    forecasts: 0,
    modelVersion: "No trained model"
  };

  if (process.env.DATABASE_URL) {
    try {
      const db = getDatabase();
      const [sourceCount, fixtureCount, resultCount, predictionCount, model] = await Promise.all([
        db.select({ count: sql<number>`count(*)::int` }).from(sources).where(sql`enabled = true`),
        db.select({ count: sql<number>`count(*)::int` }).from(fixtures),
        db.select({ count: sql<number>`count(*)::int` }).from(matchResults),
        db.select({ count: sql<number>`count(*)::int` }).from(predictions),
        db.select({ version: modelVersions.version }).from(modelVersions).orderBy(desc(modelVersions.createdAt)).limit(1)
      ]);
      metrics = {
        sources: Number(sourceCount[0]?.count ?? 0),
        fixtures: Number(fixtureCount[0]?.count ?? 0),
        results: Number(resultCount[0]?.count ?? 0),
        forecasts: Number(predictionCount[0]?.count ?? 0),
        modelVersion: model[0]?.version ?? "No trained model"
      };
    } catch {
      // Keep the private dashboard available while exposing the database as unverified.
    }
  }

  const sections = [
    { title: "Fixtures", href: "/fixtures", description: "Daily fixtures with source freshness, competition coverage and kickoff verification.", status: metrics.fixtures ? "Stored and awaiting forecast gates" : "No fixtures imported" },
    { title: "Predictions", href: "/predictions", description: "Independent Poisson, Elo and calibrated market probabilities.", status: metrics.forecasts ? "Forecast records stored" : "Publication remains gated" },
    { title: "Results", href: "/results", description: "Confirmed full-time results, immutable settlement and conflict quarantine.", status: metrics.results ? "Results stored" : "Awaiting verified results" },
    { title: "Performance", href: "/performance", description: "Chronological accuracy, Brier score, log loss, calibration and coverage.", status: "Research metrics; no accuracy guarantee" }
  ];

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand-mark">P</div>
        <div>
          <p className="eyebrow">PRIVATE FOOTBALL ANALYTICS</p>
          <h1>PUNTER AI</h1>
        </div>
        <span className="environment">PRIVATE</span>
        <SignOutButton />
      </header>

      <section className="intro">
        <p className="eyebrow">PROJECT COMMAND CENTRE</p>
        <h2>Build decisions from verified match data.</h2>
        <p className="intro-copy">
          Signed in as {access.session.user.email}. Forecast publication remains disabled for any market that has not passed its data and calibration gates.
        </p>
      </section>

      <section className="metrics" aria-label="Live database status">
        <article><span>Enabled sources</span><strong>{metrics.sources}</strong></article>
        <article><span>Stored fixtures</span><strong>{metrics.fixtures.toLocaleString("en-US")}</strong></article>
        <article><span>Verified results</span><strong>{metrics.results.toLocaleString("en-US")}</strong></article>
        <article><span>Forecast records</span><strong>{metrics.forecasts.toLocaleString("en-US")}</strong></article>
      </section>

      <section className="section-heading">
        <div><p className="eyebrow">WORKSPACE</p><h2>System modules</h2></div>
        <span className="muted">{metrics.modelVersion}</span>
      </section>

      <section className="module-grid">
        {sections.map((section) => (
          <Link href={section.href} className="module-card" key={section.title}>
            <div className="module-card-top"><h3>{section.title}</h3><span className="status-dot" /></div>
            <p>{section.description}</p>
            <span className="module-status">{section.status}</span>
          </Link>
        ))}
      </section>

      <footer>
        <span>PUNTER AI · PRIVATE INSTANCE</span>
        <span>Only verified data enters training or result settlement. <a href="https://sportscore.com" target="_blank">Powered by SportScore</a>.</span>
      </footer>
    </main>
  );
}
