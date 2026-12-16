import { readFile } from "node:fs/promises";
import path from "node:path";
import type { HistoricalModelArtifact } from "../domain/predictor";

let cachedArtifact: HistoricalModelArtifact | null = null;

export async function loadHistoricalModelArtifact(): Promise<HistoricalModelArtifact> {
  if (cachedArtifact) return cachedArtifact;
  const filePath = path.join(process.cwd(), "data", "model-state-seed.json");
  let raw: string;
  try {
    raw = await readFile(filePath, "utf8");
  } catch {
    throw new Error("Historical model seed is not available. The historical training workflow must complete first.");
  }

  const parsed = JSON.parse(raw) as HistoricalModelArtifact;
  if (!parsed.summary?.model || !parsed.summary?.trainedThrough || !parsed.modelState) {
    throw new Error("Historical model seed failed its required metadata validation.");
  }
  cachedArtifact = parsed;
  return parsed;
}

export function clearHistoricalModelArtifactCache(): void {
  cachedArtifact = null;
}
