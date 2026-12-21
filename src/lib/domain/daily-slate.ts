export type DailyFixtureCandidate = {
  id: string;
  competition: string;
  homeTeam: string;
  awayTeam: string;
  kickoffAt: string;
  status: string;
  hasConfirmedResult?: boolean;
};

export type DailySlate = {
  localDate: string;
  timezone: string;
  targetMinimum: number;
  maximum: number;
  fixtures: DailyFixtureCandidate[];
  eligibleCount: number;
  targetMet: boolean;
  capped: boolean;
};

function localDateParts(date: Date, timezone: string): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month"), day: value("day") };
}

function dateKey(parts: { year: number; month: number; day: number }): string {
  return [parts.year, String(parts.month).padStart(2, "0"), String(parts.day).padStart(2, "0")].join("-");
}

/** Only senior association-football competitions belong on the main prediction slate. */
function isSupportedSeniorLabel(value: string, isTeam = false): boolean {
  const name = value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[_:]+/g, " ").replace(/\s+/g, " ").trim();
  const excluded = /\b(?:futsal|women|womens|woman|ladies|girls|girl|heroines?|female|frauen|femmes|feminin(?:e|o|a)?|femenin(?:a|o)?|femminil(?:e|i)|youth|junior|academy|reserve|reserves|friendly|friendlies|primavera)\b|\bunder[ -]?(?:17|18|19|20|21|23)\b|\bu[ -]?(?:17|18|19|20|21|23)\b/;
  const reserveSuffix = /\s(?:b|ii)$/;
  return !excluded.test(name) && !(isTeam && reserveSuffix.test(name));
}

function competitionRoundRobin(fixtures: DailyFixtureCandidate[]): DailyFixtureCandidate[] {
  const groups = new Map<string, DailyFixtureCandidate[]>();
  for (const fixture of fixtures) {
    const key = fixture.competition.trim().toLocaleLowerCase();
    const group = groups.get(key) ?? [];
    group.push(fixture);
    groups.set(key, group);
  }
  for (const group of groups.values()) {
    group.sort((a, b) => a.kickoffAt.localeCompare(b.kickoffAt) || a.id.localeCompare(b.id));
  }

  const keys = [...groups.keys()].sort();
  const selected: DailyFixtureCandidate[] = [];
  let remaining = true;
  while (remaining) {
    remaining = false;
    for (const key of keys) {
      const fixture = groups.get(key)?.shift();
      if (fixture) {
        selected.push(fixture);
        remaining = true;
      }
      if (selected.length === 25) return selected;
    }
  }
  return selected;
}

/**
 * Builds a local-calendar-day slate only. The target of 21 is aspirational:
 * the selector never fabricates fixtures or borrows matches from another day.
 */
export function buildDailySlate(args: {
  fixtures: DailyFixtureCandidate[];
  now: Date;
  timezone?: string;
}): DailySlate {
  if (Number.isNaN(args.now.getTime())) throw new RangeError("A valid current timestamp is required.");
  const timezone = args.timezone ?? "Africa/Lagos";
  const localDate = dateKey(localDateParts(args.now, timezone));
  const eligible = args.fixtures.filter((fixture) => {
    const kickoff = new Date(fixture.kickoffAt);
    if (!fixture.id || !fixture.competition.trim() || !fixture.homeTeam.trim() || !fixture.awayTeam.trim()) return false;
    if (!isSupportedSeniorLabel(fixture.competition) ||
      !isSupportedSeniorLabel(fixture.homeTeam, true) ||
      !isSupportedSeniorLabel(fixture.awayTeam, true)) return false;
    if (fixture.homeTeam.trim().toLowerCase() === fixture.awayTeam.trim().toLowerCase()) return false;
    if (Number.isNaN(kickoff.getTime()) || kickoff.getTime() <= args.now.getTime()) return false;
    if (dateKey(localDateParts(kickoff, timezone)) !== localDate) return false;
    if (fixture.status.toLowerCase() !== "scheduled" && fixture.status.toLowerCase() !== "not_started") return false;
    if (fixture.hasConfirmedResult) return false;
    return true;
  });

  eligible.sort((a, b) => a.kickoffAt.localeCompare(b.kickoffAt) || a.id.localeCompare(b.id));
  const fixtures = competitionRoundRobin(eligible);
  return {
    localDate,
    timezone,
    targetMinimum: 21,
    maximum: 25,
    fixtures,
    eligibleCount: eligible.length,
    targetMet: fixtures.length >= 21,
    capped: eligible.length > 25
  };
}
