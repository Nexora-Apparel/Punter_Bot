"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function GeneratePredictionsButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function generate() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/predictions/today", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? payload.reason ?? "Prediction generation failed.");
      setMessage("Generation completed. " + (payload.result?.forecastsCreated ?? 0) + " new market records stored.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Prediction generation failed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="action-row"><button type="button" onClick={generate} disabled={busy}>{busy ? "Generating…" : "Generate today's forecasts"}</button>{message ? <span role="status">{message}</span> : null}</div>;
}
