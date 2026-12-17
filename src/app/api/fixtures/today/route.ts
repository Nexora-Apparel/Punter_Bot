import { NextResponse } from "next/server";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import { getDatabase } from "@/lib/db";
import { competitions, fixtures, sources, teams } from "@/lib/db/schema";
import { getLagosDayWindow } from "@/lib/dates/lagos";
import { SportScoreProvider } from "@/lib/providers/sportScore/provider";
import { ingestSportScorePage } from "@/lib/ingestion/sportScore";
import { buildDailySlate } from "@/lib/domain/daily-slate";
import { getOwnerSession } from "@/lib/auth/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const access = await getOwnerSession();
  if (access.status === "not_configured") {
    return NextResponse.json({ service: "punter-ai", status: "locked", reason: "owner_access_not_configured" }, { status: 503 });
  }
  if (access.status !== "authorized") {
    return NextResponse.json({ service: "punter-ai", status: "unauthorized" }, { status: 401 });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ service: "punter-ai", status: "degraded", reason: "database_not_configured" }, { status: 503 });
  }

  const now = new Date();
  const timezone = "Africa/Lagos";
  const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

  try {
    const db = getDatabase();
    const rows = await db.select({
      id: fixtures.id,
      competition: competitions.canonicalName,
      homeTeam: teams.canonicalName,
      awayTeam: sql<string>`away_team.canonical_name`,
      kickoffAt: fixtures.kickoffAt,
      status: fixtures.status,
      hasConfirmedResult: sql<boolean>`exists (select 1 from match_results mr where mr.fixture_id = ${fixtures.id})`
    })
      .from(fixtures)
      .innerJoin(competitions, eq(fixtures.competitionId, competitions.id))
      .innerJoin(teams, eq(fixtures.homeTeamId, teams.id))
      .innerJoin(sql`teams as away_team`, sql`${fixtures.awayTeamId} = away_team.id`)
      .where(and(
        gt(fixtures.kickoffAt, now),
        sql`(${fixtures.kickoffAt} at time zone ${timezone})::date = ${localDate}::date`
      ))
      .orderBy(asc(fixtures.kickoffAt))
      .limit(2000);

    const slate = buildDailySlate({ fixtures: rows.map((row) => ({
      ...row,
      kickoffAt: row.kickoffAt.toISOString()
    })), now, timezone });

    return NextResponse.json({
      service: "punter-ai",
      status: "ok",
      policy: { timezone, targetMinimum: 21, maximum: 25, futureDatesAllowed: false },
      ...slate
    });
  } catch {
    return NextResponse.json({ service: "punter-ai", status: "degraded", reason: "fixture_query_failed" }, { status: 503 });
  }
}


export async function POST() {
  const access = await getOwnerSession();
  if (access.status === "not_configured") {
    return NextResponse.json({ service: "punter-ai", status: "locked", reason: "owner_access_not_configured" }, { status: 503 });
  }
  if (access.status !== "authorized") {
    return NextResponse.json({ service: "punter-ai", status: "unauthorized" }, { status: 401 });
  }

  try {
    const db = getDatabase();
    const [previewMarker] = await db.select({ id: sources.id }).from(sources)
      .where(eq(sources.code, "punter_preview_branch_probe")).limit(1);
    if (!previewMarker) {
      return NextResponse.json({
        service: "punter-ai", status: "forbidden", reason: "manual_fixture_sync_is_preview_only"
      }, { status: 403 });
    }

    const { localDate, startUtc, endUtc } = getLagosDayWindow();
    const provider = new SportScoreProvider();
    const page = await provider.fetchFixtures(startUtc.toISOString(), endUtc.toISOString());
    const ingestion = await ingestSportScorePage(page);
    return NextResponse.json({
      service: "punter-ai",
      status: ingestion.complete ? "completed" : "partial",
      localDate,
      requestedWindowUtc: { startUtc, endUtc },
      ingestion,
      providerWarnings: provider.getLastNotices()
    });
  } catch (error) {
    return NextResponse.json({
      service: "punter-ai",
      status: "failed",
      error: error instanceof Error ? error.message : "Preview fixture sync failed."
    }, { status: 500 });
  }
}
