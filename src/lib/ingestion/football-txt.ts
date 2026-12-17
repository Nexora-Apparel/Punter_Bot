import type { HistoricalCsvFixture, HistoricalCsvResult, HistoricalCsvIssue } from "./csv-results";

export type FootballTxtOptions = {
  sourceCode: string;
  countryCode?: string;
  competitionName?: string;
  season?: string;
};

export type FootballTxtParseResult = {
  competitionName: string;
  season: string;
  fixtures: HistoricalCsvFixture[];
  results: HistoricalCsvResult[];
  issues: HistoricalCsvIssue[];
  rowsRead: number;
};

type DateBounds = {
  fixedYear?: number;
  startYear?: number;
  endYear?: number;
  startOrdinal?: number;
  endOrdinal?: number;
};

const MONTH_INDEX: Record<string, number> = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };

function stableId(parts: string[]): string {
  return parts.map((part) => part.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).join("|");
}

function toOrdinal(year: number, month: number, day: number): number | null {
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return Math.floor(date.getTime() / 86400000);
}

function parseDateBounds(dateRange: string, season: string): DateBounds | null {
  const range = dateRange.match(/#\s*Dates?\s+(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+)?([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})\s*-\s*(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+)?([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})/i);
  if (range) {
    const startYear = Number(range[3]);
    const endYear = Number(range[6]);
    const startOrdinal = toOrdinal(startYear, MONTH_INDEX[range[1].toLowerCase()], Number(range[2]));
    const endOrdinal = toOrdinal(endYear, MONTH_INDEX[range[4].toLowerCase()], Number(range[5]));
    if (startOrdinal !== null && endOrdinal !== null) {
      if (startYear === endYear) return { fixedYear: startYear };
      return { startYear, endYear, startOrdinal, endOrdinal };
    }
  }

  const match = season.match(/\b((?:19|20)\d{2})[-/](\d{2}|\d{4})\b/);
  if (match) {
    const startYear = Number(match[1]);
    const suffix = match[2];
    let endYear = Number(suffix);
    if (suffix.length === 2) {
      endYear += Math.floor(startYear / 100) * 100;
      if (endYear < startYear) endYear += 100;
    }
    return { startYear, endYear };
  }

  const year = Number((dateRange.match(/\b(?:19|20)\d{2}\b/) ?? [])[0] ?? season.match(/\b(?:19|20)\d{2}\b/)?.[0]);
  return Number.isInteger(year) ? { fixedYear: year } : null;
}

function parseFootballDate(
  value: string,
  fallbackYear: number,
  previousOrdinal: number | null,
  bounds: DateBounds | null
): { iso: string; ordinal: number } | null {
  const weekday = value.trim().match(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+([A-Za-z]{3})\s+(\d{1,2})(?:\s+(\d{4}))?(?:\s+\d{1,2}:\d{2}\b.*)?$/i);
  const numeric = value.trim().match(/^(\d{1,2})\.(\d{1,2})\.?$/);
  let month: number;
  let day: number;
  let year: number;
  const explicitYear = Boolean(weekday?.[3]);

  if (weekday) {
    month = MONTH_INDEX[weekday[1].toLowerCase()];
    day = Number(weekday[2]);
    year = weekday[3] ? Number(weekday[3]) : fallbackYear;
  } else if (numeric) {
    day = Number(numeric[1]);
    month = Number(numeric[2]) - 1;
    year = fallbackYear;
  } else return null;

  if (month === undefined || month < 0 || month > 11) return null;
  if (!explicitYear && bounds?.fixedYear !== undefined) {
    year = bounds.fixedYear;
  } else if (!explicitYear && bounds?.startYear !== undefined && bounds?.endYear !== undefined) {
    let chosenYear: number | null = null;
    let chosenOrdinal: number | null = null;
    const reference = previousOrdinal ?? bounds.startOrdinal ?? toOrdinal(bounds.startYear, 0, 1)!;
    for (let candidateYear = bounds.startYear; candidateYear <= bounds.endYear; candidateYear += 1) {
      const ordinal = toOrdinal(candidateYear, month, day);
      if (ordinal === null) continue;
      if (bounds.startOrdinal !== undefined && ordinal < bounds.startOrdinal) continue;
      if (bounds.endOrdinal !== undefined && ordinal > bounds.endOrdinal) continue;
      if (chosenOrdinal === null || Math.abs(ordinal - reference) < Math.abs(chosenOrdinal - reference)) {
        chosenYear = candidateYear;
        chosenOrdinal = ordinal;
      }
    }
    if (chosenYear !== null) year = chosenYear;
  } else if (!explicitYear && previousOrdinal !== null) {
    const previous = new Date(previousOrdinal * 86400000);
    year = previous.getUTCFullYear();
    const ordinal = toOrdinal(year, month, day);
    if (ordinal !== null && ordinal < previousOrdinal - 180) {
      const next = toOrdinal(year + 1, month, day);
      if (next !== null && Math.abs(next - previousOrdinal) < Math.abs(ordinal - previousOrdinal)) year += 1;
    } else if (ordinal !== null && ordinal > previousOrdinal + 180) {
      const prior = toOrdinal(year - 1, month, day);
      if (prior !== null && Math.abs(prior - previousOrdinal) < Math.abs(ordinal - previousOrdinal)) year -= 1;
    }
  }

  const ordinal = toOrdinal(year, month, day);
  return ordinal === null ? null : { iso: new Date(ordinal * 86400000).toISOString(), ordinal };
}

export function parseFootballTxt(input: string, options: FootballTxtOptions): FootballTxtParseResult {
  const lines = input.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = lines.find((line) => /^\s*=/.test(line))?.replace(/^\s*=\s*/, "").trim() ?? "";
  const headerParts = header.split("|").map((part) => part.trim());
  const competitionName = options.competitionName ?? headerParts[0] ?? "";
  const season = options.season ?? headerParts[1] ?? "";
  const dateRange = lines.find((line) => /^\s*#\s*Dates?\s+/i.test(line)) ?? "";
  const bounds = parseDateBounds(dateRange, season);
  const yearMatch = dateRange.match(/\b(?:19|20)\d{2}\b/);
  const fallbackYear = bounds?.fixedYear ?? bounds?.startYear ?? (yearMatch ? Number(yearMatch[0]) : Number((season.match(/\b(?:19|20)\d{2}\b/) ?? [])[0]));
  const issues: HistoricalCsvIssue[] = [];
  const fixtures: HistoricalCsvFixture[] = [];
  const results: HistoricalCsvResult[] = [];
  const seen = new Set<string>();
  let currentDate: string | null = null;
  let previousOrdinal: number | null = null;
  let rowsRead = 0;

  if (!competitionName || !season || !Number.isInteger(fallbackYear)) {
    return {
      competitionName, season, fixtures, results,
      issues: [{ row: 1, code: "MISSING_COLUMN", message: "Competition, season and a year-bearing date header or season are required." }],
      rowsRead: 0
    };
  }

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("▪") || trimmed.startsWith("=")) continue;

    const isDate = /^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+[A-Za-z]{3}\s+\d{1,2}(?:\s+\d{4})?(?:\s+\d{1,2}:\d{2}\b.*)?|\d{1,2}\.\d{1,2}\.?)$/i.test(trimmed);
    if (isDate) {
      const parsed = parseFootballDate(trimmed, fallbackYear, previousOrdinal, bounds);
      currentDate = parsed?.iso ?? null;
      if (parsed) previousOrdinal = parsed.ordinal;
      else issues.push({ row: i + 1, code: "INVALID_DATE", message: "Invalid Football.TXT date: " + trimmed });
      continue;
    }

    const match = line.match(/^\s*(?:\d{1,2}:\d{2}\s+)?(.+?)\s+v\s+(.+?)\s+(\d+)\s*-\s*(\d+)(?:\s+\(\d+\s*-\s*\d+\))?(?:\s+\[(.+?)\])?\s*$/i);
    if (!match) continue;
    rowsRead += 1;
    if (!currentDate) {
      issues.push({ row: i + 1, code: "INVALID_DATE", message: "Match row appeared before a recognised match date." });
      continue;
    }

    const homeTeam = match[1].trim();
    const awayTeam = match[2].trim();
    const homeGoals = Number(match[3]);
    const awayGoals = Number(match[4]);
    const annotation = match[5]?.trim().toLowerCase();
    const externalId = stableId([options.sourceCode, competitionName, season, currentDate, homeTeam, awayTeam]);
    if (seen.has(externalId)) {
      issues.push({ row: i + 1, code: "DUPLICATE_ROW", message: "Duplicate Football.TXT match row; retained the first occurrence." });
      continue;
    }
    seen.add(externalId);

    if (annotation) {
      issues.push({ row: i + 1, code: "INVALID_SCORE", message: "Annotated result [" + annotation + "] excluded pending explicit adjudication rules." });
      continue;
    }

    const raw = { sourceCode: options.sourceCode, sourceFormat: "football.txt", sourceLine: trimmed, datePrecision: "date" as const };
    fixtures.push({
      externalId,
      competitionExternalId: stableId([options.sourceCode, competitionName]),
      competitionName,
      countryCode: options.countryCode,
      season,
      homeTeamExternalId: stableId([options.sourceCode, homeTeam]),
      homeTeamName: homeTeam,
      awayTeamExternalId: stableId([options.sourceCode, awayTeam]),
      awayTeamName: awayTeam,
      kickoffAt: currentDate,
      status: "finished",
      raw
    });
    results.push({ fixtureExternalId: externalId, homeGoals, awayGoals, raw });
  }

  return { competitionName, season, fixtures, results, issues, rowsRead };
}
