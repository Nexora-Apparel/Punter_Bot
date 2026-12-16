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

type SeasonBounds = { startYear: number; endYear: number };

function stableId(parts: string[]): string {
  return parts.map((part) => part.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).join("|");
}

function parseFootballDate(
  value: string,
  fallbackYear: number,
  previousMonth: number | null,
  seasonBounds: SeasonBounds | null,
  seasonStartMonth: number | null
): { iso: string; month: number; year: number } | null {
  const weekday = value.trim().match(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+([A-Za-z]{3})\s+(\d{1,2})(?:\s+(\d{4}))?$/i);
  const numeric = value.trim().match(/^(\d{1,2})\.(\d{1,2})\.?$/);
  const months: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  let month: number;
  let day: number;
  let year: number;
  const explicitYear = Boolean(weekday?.[3]);

  if (weekday) {
    month = months[weekday[1].toLowerCase()];
    day = Number(weekday[2]);
    year = weekday[3] ? Number(weekday[3]) : fallbackYear;
  } else if (numeric) {
    day = Number(numeric[1]);
    month = Number(numeric[2]) - 1;
    year = fallbackYear;
  } else {
    return null;
  }

  if (month === undefined || month < 0 || month > 11) return null;
  if (!explicitYear && seasonBounds && seasonStartMonth !== null) {
    year = month >= seasonStartMonth ? seasonBounds.startYear : seasonBounds.endYear;
  } else if (!explicitYear && previousMonth !== null && month < previousMonth && previousMonth - month > 5) {
    year += 1;
  }
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return { iso: date.toISOString(), month, year };
}

function parseSeasonBounds(season: string, dateRange: string): SeasonBounds | null {
  const match = season.match(/\b((?:19|20)\d{2})[-/](\d{2}|\d{4})\b/);
  if (!match) return null;
  const startYear = Number(match[1]);
  const endText = match[2];
  let endYear = Number(endText);
  if (endText.length === 2) {
    endYear = Math.floor(startYear / 100) * 100 + endYear;
    if (endYear < startYear) endYear += 100;
  }
  const rangeYears = [...dateRange.matchAll(/\b(?:19|20)\d{2}\b/g)].map((item) => Number(item[0]));
  if (rangeYears.length >= 2 && rangeYears[0] === rangeYears[1]) return null;
  return { startYear, endYear };
}

export function parseFootballTxt(input: string, options: FootballTxtOptions): FootballTxtParseResult {
  const lines = input.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = lines.find((line) => /^\s*=/.test(line))?.replace(/^\s*=\s*/, "").trim() ?? "";
  const headerParts = header.split("|").map((part) => part.trim());
  const competitionName = options.competitionName ?? headerParts[0] ?? "";
  const season = options.season ?? headerParts[1] ?? "";
  const dateRange = lines.find((line) => /^\s*#\s*Date\s+/i.test(line)) ?? "";
  const yearMatch = dateRange.match(/\b(?:19|20)\d{2}\b/);
  const fallbackYear = yearMatch ? Number(yearMatch[0]) : Number((season.match(/\b(?:19|20)\d{2}\b/) ?? [])[0]);
  const seasonBounds = parseSeasonBounds(season, dateRange);
  const dateRangeMonth = dateRange.match(/#\s*Date\s+(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+)?([A-Za-z]{3})\s+\d{1,2}/i)?.[1]?.toLowerCase();
  const monthIndex: Record<string, number> = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
  let seasonStartMonth: number | null = dateRangeMonth ? monthIndex[dateRangeMonth] : null;
  const issues: HistoricalCsvIssue[] = [];
  const fixtures: HistoricalCsvFixture[] = [];
  const results: HistoricalCsvResult[] = [];
  const seen = new Set<string>();
  let currentDate: string | null = null;
  let currentYear = fallbackYear;
  let previousMonth: number | null = null;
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

    const isDate = /^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+[A-Za-z]{3}\s+\d{1,2}(?:\s+\d{4})?|\d{1,2}\.\d{1,2}\.?)$/i.test(trimmed);
    if (isDate) {
      const parsed = parseFootballDate(trimmed, currentYear, previousMonth, seasonBounds, seasonStartMonth);
      currentDate = parsed?.iso ?? null;
      if (parsed) {
        if (seasonStartMonth === null) seasonStartMonth = parsed.month;
        currentYear = parsed.year;
        previousMonth = parsed.month;
      } else {
        issues.push({ row: i + 1, code: "INVALID_DATE", message: "Invalid Football.TXT date: " + trimmed });
      }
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
