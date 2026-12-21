export type SportScoreStatus = "live" | "finished" | "upcoming";
export type SportScoreMatch = {
  home: string; away: string; home_slug: string; away_slug: string;
  competition: string; competition_slug: string; country?: string; country_slug?: string;
  home_score?: string | number | null; away_score?: string | number | null;
  status: string; status_text?: string | null; time: string; url?: string | null;
};
export type SportScoreDayResponse = { sport: "football"; date: string; count: number; matches: SportScoreMatch[] };
export type SportScoreFilters = { status?: SportScoreStatus; competition?: string; team?: string };
type Options = { baseUrl?: string; fetcher?: typeof fetch; maxRetries?: number; sleep?: (ms: number) => Promise<void> };
const DEFAULT_BASE_URL = "https://sportscore.com";
const MAX_LIMIT = 200;
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + "T00:00:00Z"));
}
export class SportScoreClient {
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;
  private readonly maxRetries: number;
  private readonly sleep: (ms: number) => Promise<void>;
  constructor(options: Options = {}) {
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, "");
    this.fetcher = options.fetcher ?? fetch;
    this.maxRetries = options.maxRetries ?? 2;
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  }
  async getDayFixtures(date: string, filters: SportScoreFilters = {}): Promise<SportScoreDayResponse> {
    if (!validDate(date)) throw new RangeError("SportScore date must be a valid YYYY-MM-DD UTC calendar date.");
    const url = new URL("/api/v1/fixtures/", this.baseUrl);
    url.searchParams.set("sport", "football");
    url.searchParams.set("date", date);
    url.searchParams.set("limit", String(MAX_LIMIT));
    url.searchParams.set("src", "punter-ai");
    if (filters.status) url.searchParams.set("status", filters.status);
    if (filters.competition) url.searchParams.set("competition", filters.competition);
    if (filters.team) url.searchParams.set("team", filters.team);
    let attempt = 0;
    while (true) {
      const response = await this.fetcher(url, {
        method: "GET", headers: { accept: "application/json" }, cache: "no-store",
        signal: AbortSignal.timeout(15_000)
      });
      if (response.status === 429 && attempt < this.maxRetries) {
        const retryAfter = Number(response.headers.get("retry-after"));
        const delay = Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.min(30_000, retryAfter * 1000) : 3_000 * (attempt + 1);
        await this.sleep(delay);
        attempt += 1;
        continue;
      }
      if (!response.ok) throw new Error("SportScore fixtures request failed with HTTP " + response.status + ".");
      const body: unknown = await response.json();
      if (!isRecord(body) || body.sport !== "football" || body.date !== date ||
          !Number.isSafeInteger(body.count) || (body.count as number) < 0 || !Array.isArray(body.matches)) {
        throw new Error("SportScore returned an invalid daily fixtures response.");
      }
      return body as unknown as SportScoreDayResponse;
    }
  }
}
