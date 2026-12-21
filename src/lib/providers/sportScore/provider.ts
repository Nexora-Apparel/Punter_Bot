import type { FootballDataProvider, ProviderFixture, ProviderPage, ProviderResult } from "../contracts";
import { SportScoreClient, type SportScoreStatus } from "./client";
import { mapSportScoreFixture, mapSportScoreResult } from "./mapper";
const DAY_MS = 86_400_000;
const MAX_WINDOW_DAYS = 14;
const PROVIDER_LIMIT = 200;
function validateWindow(fromUtc: string, toUtc: string): { start: number; end: number; dates: string[] } {
  const start = Date.parse(fromUtc), end = Date.parse(toUtc);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw new RangeError("SportScore provider requires a valid, increasing UTC window.");
  }
  const firstDay = Math.floor(start / DAY_MS) * DAY_MS;
  const lastDay = Math.floor((end - 1) / DAY_MS) * DAY_MS;
  const dayCount = Math.floor((lastDay - firstDay) / DAY_MS) + 1;
  if (dayCount > MAX_WINDOW_DAYS) throw new RangeError("SportScore requests are limited to 14 UTC calendar days per call.");
  const dates: string[] = [];
  for (let day = firstDay; day <= lastDay; day += DAY_MS) dates.push(new Date(day).toISOString().slice(0, 10));
  return { start, end, dates };
}
export class SportScoreProvider implements FootballDataProvider {
  readonly code = "sportscore_public";
  readonly displayName = "SportScore public REST";
  private readonly client: SportScoreClient;
  private lastNotices: string[] = [];
  constructor(client = new SportScoreClient()) { this.client = client; }
  getLastNotices(): string[] { return [...this.lastNotices]; }
  async fetchFixtures(fromUtc: string, toUtc: string): Promise<ProviderPage<ProviderFixture>> {
    return this.fetchWindow(fromUtc, toUtc);
  }
  async fetchResults(fromUtc: string, toUtc: string): Promise<ProviderPage<ProviderResult>> {
    const page = await this.fetchWindow(fromUtc, toUtc, "finished");
    return {
      records: page.records.filter((fixture) => fixture.status === "finished")
        .map((fixture) => mapSportScoreResult(fixture.raw as Parameters<typeof mapSportScoreResult>[0])),
      complete: page.complete, warnings: page.warnings
    };
  }
  private async fetchWindow(fromUtc: string, toUtc: string, status?: SportScoreStatus): Promise<ProviderPage<ProviderFixture>> {
    const window = validateWindow(fromUtc, toUtc);
    const records: ProviderFixture[] = [];
    const warnings: string[] = [];
    // Sequential requests keep anonymous traffic below burst limits.
    for (const date of window.dates) {
      // The unfiltered endpoint can hit its 200-row ceiling before returning live
      // and upcoming fixtures. Split by status to recover those records while
      // remaining sequential and within the provider's anonymous request limits.
      const statuses: SportScoreStatus[] = status ? [status] : ["finished", "live", "upcoming"];
      const dayRecords = new Map<string, ProviderFixture>();
      for (const requestedStatus of statuses) {
        const response = await this.client.getDayFixtures(date, { status: requestedStatus });
        if (response.matches.length >= PROVIDER_LIMIT || response.count > response.matches.length) {
          warnings.push(status
            ? "provider_day_may_be_truncated:" + date
            : "provider_day_may_be_truncated:" + date + ":" + requestedStatus);
        }
        for (const raw of response.matches) {
          const fixture = mapSportScoreFixture(raw);
          const kickoff = Date.parse(fixture.kickoffAt);
          if (kickoff >= window.start && kickoff < window.end) {
            dayRecords.set(fixture.externalId, fixture);
          }
        }
      }
      records.push(...dayRecords.values());
    }
    records.sort((a,b) => a.kickoffAt.localeCompare(b.kickoffAt) || a.externalId.localeCompare(b.externalId));
    this.lastNotices = warnings;
    // Finished-result truncation affects historical learning/settlement, not the
    // completeness of the live and upcoming fixture slate. Keep result-only
    // fetches strict, and keep live/upcoming truncation blocking generation.
    const blockingWarnings = warnings.filter((warning) =>
      status !== undefined || !warning.endsWith(":finished")
    );
    return { records, complete: blockingWarnings.length === 0, warnings };
  }
}
