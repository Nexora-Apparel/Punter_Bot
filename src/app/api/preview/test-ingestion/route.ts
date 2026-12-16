import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/lib/db";
import { sources } from "@/lib/db/schema";
import { ingestSportScorePage } from "@/lib/ingestion/sportScore";
import { SportScoreClient } from "@/lib/providers/sportScore/client";
import { mapSportScoreFixture } from "@/lib/providers/sportScore/mapper";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  if (process.env.VERCEL_ENV !== "preview") {
    return NextResponse.json({ status: "not_found" }, { status: 404 });
  }

  const db = getDatabase();
  const [probe] = await db.select({ id: sources.id }).from(sources)
    .where(eq(sources.code, "punter_preview_branch_probe")).limit(1);
  if (!probe) {
    return NextResponse.json({
      status: "blocked",
      reason: "preview_database_branch_identity_not_confirmed"
    }, { status: 409 });
  }

  try {
    const response = await new SportScoreClient().getDayFixtures("2026-12-14", {
      competition: "nigeria-premier-league",
      status: "finished"
    });
    const records = response.matches.map(mapSportScoreFixture);
    const ingestion = await ingestSportScorePage({ records, complete: true, warnings: [] });
    return NextResponse.json({
      status: "completed",
      branchProbe: "preview-branch-confirmed",
      providerCount: response.count,
      ingestion
    });
  } catch (error) {
    return NextResponse.json({
      status: "failed",
      error: error instanceof Error ? error.message : "Preview ingestion test failed."
    }, { status: 500 });
  }
}
