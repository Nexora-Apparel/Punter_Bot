import type { ProviderFixture, ProviderResult } from "../contracts";
import type { SportScoreMatch } from "./client";
function requireText(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error("SportScore fixture has invalid " + field + ".");
  return value.trim();
}
function parseGoals(value: unknown, field: string): number {
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) return Number(value);
  throw new Error("SportScore finished result has invalid " + field + ".");
}
function requireKickoff(value: unknown): string {
  const kickoff = requireText(value, "time");
  if (!/(Z|[+-]\d{2}:\d{2})$/i.test(kickoff) || !Number.isFinite(Date.parse(kickoff))) {
    throw new Error("SportScore fixture has a kickoff without an explicit timezone.");
  }
  return new Date(kickoff).toISOString();
}
function mapStatus(value: unknown): string {
  const status = requireText(value, "status").toLowerCase();
  if (status === "upcoming") return "scheduled";
  if (status === "finished" || status === "live") return status;
  return "unknown";
}
function externalFixtureId(raw: SportScoreMatch, kickoffAt: string): string {
  const url = typeof raw.url === "string" ? raw.url.trim() : "";
  const fallback = [requireText(raw.competition_slug, "competition_slug"), kickoffAt,
    requireText(raw.home_slug, "home_slug"), requireText(raw.away_slug, "away_slug")].join("|");
  const id = url.length > 0 && url.length <= 180 ? url : fallback;
  if (id.length > 180) throw new Error("SportScore fixture identity exceeds the storage limit.");
  return id;
}
export function mapSportScoreFixture(raw: SportScoreMatch): ProviderFixture {
  const kickoffAt = requireKickoff(raw?.time);
  const year = new Date(kickoffAt).getUTCFullYear();
  const homeTeamExternalId = requireText(raw?.home_slug, "home_slug");
  const awayTeamExternalId = requireText(raw?.away_slug, "away_slug");
  if (homeTeamExternalId === awayTeamExternalId) throw new Error("SportScore fixture has identical home and away team slugs.");
  return {
    externalId: externalFixtureId(raw, kickoffAt),
    competitionExternalId: requireText(raw?.competition_slug, "competition_slug"),
    competitionName: requireText(raw?.competition, "competition"),
    season: "CY" + year,
    homeTeamExternalId, homeTeamName: requireText(raw?.home, "home"),
    awayTeamExternalId, awayTeamName: requireText(raw?.away, "away"),
    kickoffAt, status: mapStatus(raw?.status), raw
  };
}
export function mapSportScoreResult(raw: SportScoreMatch): ProviderResult {
  if (String(raw?.status ?? "").toLowerCase() !== "finished") throw new Error("SportScore result is not confirmed finished.");
  const fixture = mapSportScoreFixture(raw);
  return {
    fixtureExternalId: fixture.externalId,
    homeGoals: parseGoals(raw.home_score, "home_score"),
    awayGoals: parseGoals(raw.away_score, "away_score"),
    confirmedAt: new Date().toISOString(),
    raw
  };
}
