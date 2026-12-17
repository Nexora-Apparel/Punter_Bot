"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type SyncPayload = {
  status?: string;
  ingestion?: {
    fetched?: number;
    accepted?: number;
    rejected?: number;
    resultsInserted?: number;
    resultConflicts?: number;
  };
  error?: string;
  reason?: string;
};

export function SyncFixturesButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function syncFixtures() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/fixtures/today", { method: "POST" });
      const payload = await response.json() as SyncPayload;
      if (!response.ok) throw new Error(payload.error ?? payload.reason ?? "Fixture sync failed.");
      const summary = payload.ingestion;
      setMessage(
        "Synced " + (summary?.accepted ?? 0) + " fixtures from " + (summary?.fetched ?? 0) +
        " records; " + (summary?.resultsInserted ?? 0) + " results added, " +
        (summary?.rejected ?? 0) + " rejected."
      );
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Fixture sync failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="action-row">
      <button type="button" onClick={syncFixtures} disabled={busy}>
        {busy ? "Syncing fixtures…" : "Sync today's fixtures"}
      </button>
      {message ? <span role="status">{message}</span> : null}
    </div>
  );
}
