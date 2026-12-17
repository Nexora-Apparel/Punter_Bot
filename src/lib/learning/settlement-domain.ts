export type SettledMarket = "home" | "draw" | "away" | "yes" | "no" | "over" | "under";

export function resolveActualOutcome(market: string, homeGoals: number, awayGoals: number): SettledMarket | null {
  if (!Number.isInteger(homeGoals) || !Number.isInteger(awayGoals) || homeGoals < 0 || awayGoals < 0) return null;
  if (market === "1x2") return homeGoals > awayGoals ? "home" : homeGoals === awayGoals ? "draw" : "away";
  if (market === "btts") return homeGoals > 0 && awayGoals > 0 ? "yes" : "no";
  if (market === "over_under_15") return homeGoals + awayGoals >= 2 ? "over" : "under";
  if (market === "over_under_25") return homeGoals + awayGoals >= 3 ? "over" : "under";
  if (market === "over_under_35") return homeGoals + awayGoals >= 4 ? "over" : "under";
  return null;
}

export function mostLikelySelection(probabilities: Record<string, number>): string | null {
  const entries = Object.entries(probabilities).filter(([, value]) => Number.isFinite(value));
  if (entries.length === 0) return null;
  return entries.reduce((best, item) => item[1] > best[1] ? item : best)[0];
}
