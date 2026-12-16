import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth/guard";
import { generateDailyPredictions } from "@/lib/predictions/generate-daily";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await getOwnerSession();
  if (access.status === "not_configured") {
    return NextResponse.json({ service: "punter-ai", status: "locked", reason: "owner_access_not_configured" }, { status: 503 });
  }
  if (access.status !== "authorized") {
    return NextResponse.json({ service: "punter-ai", status: "unauthorized" }, { status: 401 });
  }

  try {
    const result = await generateDailyPredictions();
    return NextResponse.json({ service: "punter-ai", status: "completed", result });
  } catch (error) {
    return NextResponse.json({
      service: "punter-ai",
      status: "failed",
      error: error instanceof Error ? error.message : "Daily prediction generation failed."
    }, { status: 500 });
  }
}
