import { NextResponse } from "next/server";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import { getDatabase } from "@/lib/db";
import { competitions, fixtures, teams } from "@/lib/db/schema";
import { buildDailySlate } from "@/lib/domain/daily-slate";
import { getOwnerSession } from "@/lib/auth/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
