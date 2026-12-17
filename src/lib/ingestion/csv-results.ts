export type HistoricalCsvOptions = {
  sourceCode: string;
  competitionName?: string;
  countryCode?: string;
  season?: string;
  defaultKickoffTimeUtc?: string;
};

export type HistoricalCsvFixture = {
  externalId: string;
  competitionExternalId: string;
  competitionName: string;
  countryCode?: string;
  season: string;
  homeTeamExternalId: string;
  homeTeamName: string;
  awayTeamExternalId: string;
  awayTeamName: string;
  kickoffAt: string;
  status: "finished" | "scheduled";
  raw: Record<string, string> & { datePrecision: "date" | "datetime"; sourceCode: string };
};

export type HistoricalCsvResult = {
  fixtureExternalId: string;
  homeGoals: number;
  awayGoals: number;
  raw: Record<string, string>;
};

export type HistoricalCsvIssue = {
  row: number;
  code: "MISSING_COLUMN" | "INVALID_DATE" | "MISSING_TEAM" | "INVALID_SCORE" | "DUPLICATE_ROW";
  message: string;
};

export type HistoricalCsvParseResult = {
  fixtures: HistoricalCsvFixture[];
  results: HistoricalCsvResult[];
  issues: HistoricalCsvIssue[];
  rowsRead: number;
};

function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(field.trim());
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      row.push(field.trim());
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  row.push(field.trim());
  if (row.some((value) => value.length > 0)) rows.push(row);
  return rows;
}

function normalizeHeader(value: string): string {
  return value.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseDate(value: string, time?: string): { iso: string; precision: "date" | "datetime" } | null {
  const cleanTime = time?.trim();
  const hasTime = Boolean(cleanTime && /^\d{1,2}:\d{2}$/.test(cleanTime));
  const dateTime = value.trim();
  let year: number, month: number, day: number;

  const iso = dateTime.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const uk = dateTime.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{2}|\d{4})$/);
  if (iso) {
    year = Number(iso[1]); month = Number(iso[2]); day = Number(iso[3]);
  } else if (uk) {
    day = Number(uk[1]); month = Number(uk[2]);
    const shortYear = Number(uk[3]);
    year = uk[3].length === 2 ? (shortYear >= 70 ? 1900 + shortYear : 2000 + shortYear) : shortYear;
  } else {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;

  if (hasTime) {
    const [hours, minutes] = cleanTime!.split(":").map(Number);
    if (hours > 23 || minutes > 59) return null;
    date.setUTCHours(hours, minutes, 0, 0);
    return { iso: date.toISOString(), precision: "datetime" };
  }
  return { iso: date.toISOString(), precision: "date" };
}

function stableId(parts: string[]): string {
  return parts.map((part) => part.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).join("|");
}

export function parseHistoricalResultsCsv(input: string, options: HistoricalCsvOptions): HistoricalCsvParseResult {
  const rows = parseCsvRows(input);
  if (rows.length < 2) return { fixtures: [], results: [], issues: [], rowsRead: 0 };

  const headers = rows[0].map(normalizeHeader);
  const index = (names: string[]) => headers.findIndex((header) => names.includes(header));
  const dateIndex = index(["date", "matchdate", "kickoff", "kickoffdate"]);
  const homeIndex = index(["hometeam", "home", "hometeamname"]);
  const awayIndex = index(["awayteam", "away", "awayteamname"]);
  const homeGoalsIndex = index(["fthg", "fulltimehomegoals", "homegoals", "hg"]);
  const awayGoalsIndex = index(["ftag", "fulltimeawaygoals", "awaygoals", "ag"]);
  const timeIndex = index(["time", "kickofftime"]);
  const statusIndex = index(["status", "matchstatus", "fulltime"]);
  const competitionIndex = index(["competition", "league", "division", "tournament"]);
  const seasonIndex = index(["season", "seasonname"]);

  const issues: HistoricalCsvIssue[] = [];
  const required: Array<[string, number]> = [
    ["date", dateIndex], ["home team", homeIndex], ["away team", awayIndex],
    ["home goals", homeGoalsIndex], ["away goals", awayGoalsIndex]
  ];
  const missing = required.filter((entry) => entry[1] < 0).map((entry) => String(entry[0]));
  if (missing.length) {
    return {
      fixtures: [], results: [],
      issues: [{ row: 1, code: "MISSING_COLUMN", message: `Missing required columns: ${missing.join(", ")}` }],
      rowsRead: rows.length - 1
    };
  }

  const fixtures: HistoricalCsvFixture[] = [];
  const results: HistoricalCsvResult[] = [];
  const seen = new Set<string>();

  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const cells = rows[rowIndex];
    const raw: Record<string, string> = {};
    headers.forEach((header, i) => { raw[header] = cells[i] ?? ""; });
    const rowNumber = rowIndex + 1;
    const homeTeam = cells[homeIndex]?.trim() ?? "";
    const awayTeam = cells[awayIndex]?.trim() ?? "";
    const competitionName = (competitionIndex >= 0 ? cells[competitionIndex] : options.competitionName)?.trim() ?? "";
    const season = (seasonIndex >= 0 ? cells[seasonIndex] : options.season)?.trim() ?? "";
    if (!competitionName || !season) {
      issues.push({ row: rowNumber, code: "MISSING_COLUMN", message: "Competition and season are required in options or CSV columns." });
      continue;
    }
    if (!homeTeam || !awayTeam) {
      issues.push({ row: rowNumber, code: "MISSING_TEAM", message: "Home and away team names are required." });
      continue;
    }

    const parsedDate = parseDate(cells[dateIndex] ?? "", timeIndex >= 0 ? cells[timeIndex] : undefined);
    if (!parsedDate) {
      issues.push({ row: rowNumber, code: "INVALID_DATE", message: `Unsupported or invalid match date: ${cells[dateIndex] ?? ""}` });
      continue;
    }

    const homeText = cells[homeGoalsIndex]?.trim() ?? "";
    const awayText = cells[awayGoalsIndex]?.trim() ?? "";
    const hasScore = homeText !== "" && awayText !== "";
    const homeGoals = hasScore ? Number(homeText) : NaN;
    const awayGoals = hasScore ? Number(awayText) : NaN;
    const status = statusIndex >= 0 ? (cells[statusIndex] ?? "").trim().toLowerCase() : "";
    const finished = hasScore && Number.isInteger(homeGoals) && homeGoals >= 0 &&
      Number.isInteger(awayGoals) && awayGoals >= 0 &&
      (!status || ["f", "ft", "finished", "full time", "full-time"].includes(status));

    if (hasScore && !finished) {
      issues.push({ row: rowNumber, code: "INVALID_SCORE", message: "Scores must be non-negative integers and status must indicate a completed match." });
      continue;
    }

    const externalId = stableId([options.sourceCode, competitionName, season, parsedDate.iso, homeTeam, awayTeam]);
    if (seen.has(externalId)) {
      issues.push({ row: rowNumber, code: "DUPLICATE_ROW", message: "Duplicate source row identity; retained the first occurrence." });
      continue;
    }
    seen.add(externalId);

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
      kickoffAt: parsedDate.iso,
      status: finished ? "finished" : "scheduled",
      raw: { ...raw, datePrecision: parsedDate.precision, sourceCode: options.sourceCode }
    });

    if (finished) {
      results.push({ fixtureExternalId: externalId, homeGoals, awayGoals, raw });
    }
  }

  return { fixtures, results, issues, rowsRead: rows.length - 1 };
}
