import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth/guard";
import { generateDailyPredictions } from "@/lib/predictions/generate-daily";
import { loadLatestHistoricalModel } from "@/lib/model/load-artifact";
import { updateModelFromNewResults } from "@/lib/model/online-update";
import { settlePendingPredictions } from "@/lib/learning/settlement";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST() {
  const access = await getOwnerSession();
  if (access.status === "not_configured") {
    return NextResponse.json({ service: "punter-ai", status: "locked", reason: "owner_access_not_configured" }, { status: 503 });
  }
  if (access.status !== "authorized") {
    return NextResponse.json({ service: "punter-ai", status: "unauthorized" }, { status: 401 });
  }
  try {
    await loadLatestHistoricalModel();
    const settlement = await settlePendingPredictions();
    const onlineLearning = await updateModelFromNewResults();
    const result = await generateDailyPredictions();
    return NextResponse.json({ service: "punter-ai", status: "completed", settlement, onlineLearning, result });
  } catch (error) {
    return NextResponse.json({
      service: "punter-ai", status: "failed",
      error: error instanceof Error ? error.message : "Daily prediction generation failed."
    }, { status: 500 });
  }
}
