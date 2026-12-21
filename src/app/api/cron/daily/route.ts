import { NextResponse } from "next/server";
import { SportScoreProvider } from "@/lib/providers/sportScore/provider";
import { ingestSportScorePage } from "@/lib/ingestion/sportScore";
import { generateDailyPredictions } from "@/lib/predictions/generate-daily";
import { loadLatestHistoricalModel } from "@/lib/model/load-artifact";
import { refreshRuntimeModelFromSeed } from "@/lib/model/seed-preview";
import { updateModelFromNewResults } from "@/lib/model/online-update";
import { settlePendingPredictions } from "@/lib/learning/settlement";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function addLocalDays(date: string, amount: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10);
}

function lagosMidnightUtc(date: string): string {
  return new Date(date + "T00:00:00+01:00").toISOString();
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ service: "punter-ai", status: "locked", reason: "cron_secret_not_configured" }, { status: 503 });
  }
  if (request.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({ service: "punter-ai", status: "unauthorized" }, { status: 401 });
  }

  try {
    const modelRefresh = await refreshPreviewModelFromSeed();
    const dateParts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    const datePart = (type: string) => dateParts.find((item) => item.type === type)?.value ?? "";
    const today = datePart("year") + "-" + datePart("month") + "-" + datePart("day");
    const yesterday = addLocalDays(today, -1);
    const tomorrow = addLocalDays(today, 1);
    const fromUtc = lagosMidnightUtc(yesterday);
    const toUtc = lagosMidnightUtc(tomorrow);

    const provider = new SportScoreProvider();
    const page = await provider.fetchFixtures(fromUtc, toUtc);
    const ingestion = await ingestSportScorePage(page);
    let predictionGeneration: Awaited<ReturnType<typeof generateDailyPredictions>> | null = null;
    let settlement: Awaited<ReturnType<typeof settlePendingPredictions>> | null = null;
    let onlineLearning: Awaited<ReturnType<typeof updateModelFromNewResults>> | null = null;
    let predictionError: string | null = null;
    try {
      await loadLatestHistoricalModel();
      settlement = await settlePendingPredictions();
      onlineLearning = await updateModelFromNewResults();
      if (ingestion.complete) {
        predictionGeneration = await generateDailyPredictions();
      } else {
        // An incomplete/truncated provider response must never publish a slate
        // that appears complete. Existing settlement and learning may continue.
        predictionError = "Prediction generation skipped because fixture ingestion was incomplete.";
      }
    } catch (error) {
      predictionError = error instanceof Error ? error.message : "Daily learning and prediction cycle failed.";
    }

    return NextResponse.json({
      service: "punter-ai",
      status: ingestion.complete && !predictionError ? "completed" : "partial",
      localDate: today,
      requestedWindowUtc: { from: fromUtc, to: toUtc },
      ingestion,
      settlement,
      onlineLearning,
      modelRefresh,
      predictionGeneration,
      predictionError,
      providerWarnings: provider.getLastNotices()
    });
  } catch (error) {
    return NextResponse.json({
      service: "punter-ai",
      status: "failed",
      error: error instanceof Error ? error.message : "Daily ingestion failed."
    }, { status: 500 });
  }
}
