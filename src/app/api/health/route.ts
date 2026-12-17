import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { getDatabase } from "@/lib/db";
import { sources } from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({
      service: "punter-ai",
      status: "degraded",
      database: "not_configured",
      timestamp: new Date().toISOString()
    }, { status: 503 });
  }

  try {
    const db = getDatabase();
    await db.execute(sql`select 1`);
    const [previewProbe] = await db.select({ id: sources.id }).from(sources)
      .where(eq(sources.code, "punter_preview_branch_probe")).limit(1);
    return NextResponse.json({
      service: "punter-ai",
      status: "ok",
      database: "connected",
      databaseBranchProbe: previewProbe ? "preview-branch-confirmed" : "not-preview-branch",
      timestamp: new Date().toISOString()
    });
  } catch {
    return NextResponse.json({
      service: "punter-ai",
      status: "degraded",
      database: "unavailable",
      timestamp: new Date().toISOString()
    }, { status: 503 });
  }
}
