import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.argv[2] ?? "datasets";
const output = process.argv[3] ?? "coverage";
const sourceMeta = {
  world: { repo: "openfootball/world", licence: "CC0-1.0" },
  england: { repo: "openfootball/england", licence: "CC0-1.0" },
  europe: { repo: "openfootball/europe", licence: "CC0-1.0" },
  "south-america": { repo: "openfootball/south-america", licence: "CC0-1.0" },
  worldcup: { repo: "openfootball/worldcup", licence: "CC0-1.0" }
};
const monthIndex = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };

function parseDate(line, fallbackYear, previousMonth, seasonBounds, seasonStartMonth) {
  const weekday = line.trim().match(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+([A-Za-z]{3})\s+(\d{1,2})(?:\s+(\d{4}))?$/i);
  const numeric = line.trim().match(/^(\d{1,2})\.(\d{1,2})\.?$/);
  let month, day, year, explicitYear = false;
  if (weekday) {
    month = monthIndex[weekday[1].toLowerCase()];
    day = Number(weekday[2]);
    year = weekday[3] ? Number(weekday[3]) : fallbackYear;
    explicitYear = Boolean(weekday[3]);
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
  return { date: date.toISOString().slice(0, 10), month, year };
}

function parseSeasonBounds(season, dateRange) {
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

async function walk(dir) {
  const out = [];
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".txt")) out.push(full);
  }
  return out;
}

const files = [];
for (const source of Object.keys(sourceMeta)) files.push(...await walk(path.join(root, source)));
const matches = [];
const coverage = [];

for (const file of files) {
  const relative = path.relative(root, file).split(path.sep).join("/");
  const source = relative.split("/")[0];
  const meta = sourceMeta[source];
  const text = await readFile(file, "utf8");
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = lines.find((line) => /^\s*=/.test(line))?.replace(/^\s*=\s*/, "").trim() ?? "";
  const competition = header.split("|")[0]?.trim() || path.basename(file);
  const filenameSeason = path.basename(file).match(/^(\d{4}(?:-\d{2})?)/)?.[1] ?? "";
  const dateRange = lines.find((line) => /^\s*#\s*Date\s+/i.test(line)) ?? "";
  const year = Number((dateRange.match(/\b(?:19|20)\d{2}\b/) ?? [])[0] ?? filenameSeason.match(/\d{4}/)?.[0]);
  const seasonBounds = parseSeasonBounds(filenameSeason, dateRange);
  const dateRangeMonthName = dateRange.match(/#\s*Date\s+(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+)?([A-Za-z]{3})\s+\d{1,2}/i)?.[1]?.toLowerCase();
  let seasonStartMonth = dateRangeMonthName ? monthIndex[dateRangeMonthName] : null;
  let currentDate = null, currentYear = year, previousMonth = null;
  let rows = 0, scored = 0, annotated = 0, badDate = 0;
  let earliestDate = null, latestDate = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("▪") || trimmed.startsWith("=")) continue;
    const isDate = /^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+[A-Za-z]{3}\s+\d{1,2}(?:\s+\d{4})?|\d{1,2}\.\d{1,2}\.?)$/i.test(trimmed);
    if (isDate) {
      const parsed = parseDate(trimmed, currentYear, previousMonth, seasonBounds, seasonStartMonth);
      currentDate = parsed?.date ?? null;
      if (parsed) {
        if (seasonStartMonth === null) seasonStartMonth = parsed.month;
        currentYear = parsed.year;
        previousMonth = parsed.month;
      } else badDate++;
      continue;
    }

    const match = line.match(/^\s*(?:\d{1,2}:\d{2}\s+)?(.+?)\s+v\s+(.+?)\s+(\d+)\s*-\s*(\d+)(?:\s+\(\d+\s*-\s*\d+\))?(?:\s+\[(.+?)\])?\s*$/i);
    if (!match) continue;
    rows++;
    if (!currentDate) { badDate++; continue; }

    const item = {
      source: meta.repo, licence: meta.licence, sourceFile: relative,
      competition, season: filenameSeason || String(currentYear), date: currentDate,
      home: match[1].trim(), away: match[2].trim(),
      homeGoals: Number(match[3]), awayGoals: Number(match[4]),
      annotation: match[5]?.trim() ?? null
    };
    if (item.annotation) annotated++;
    else {
      scored++;
      matches.push(item);
      if (!earliestDate || currentDate < earliestDate) earliestDate = currentDate;
      if (!latestDate || currentDate > latestDate) latestDate = currentDate;
    }
  }

  coverage.push({
    source: meta.repo, licence: meta.licence, file: relative, competition,
    season: filenameSeason || (Number.isInteger(year) ? String(year) : "unknown"),
    rowsRead: rows, acceptedRegulationResults: scored,
    annotatedExcluded: annotated, dateParseErrors: badDate,
    earliestDate, latestDate
  });
}

const seen = new Map();
const conflicts = [];
let duplicates = 0;
for (const match of matches) {
  const key = [match.competition, match.season, match.date, match.home.toLowerCase(), match.away.toLowerCase()].join("|");
  const prior = seen.get(key);
  if (!prior) seen.set(key, match);
  else if (prior.homeGoals === match.homeGoals && prior.awayGoals === match.awayGoals) duplicates++;
  else conflicts.push({ key, first: prior, conflicting: match });
}

const summary = {
  generatedAt: new Date().toISOString(),
  sourceRepositories: [...new Set(coverage.map((item) => item.source))],
  filesInspected: coverage.length,
  rowsRead: coverage.reduce((total, item) => total + item.rowsRead, 0),
  acceptedRegulationResultsBeforeCrossSourceDedup: matches.length,
  exactCrossSourceDuplicates: duplicates,
  uniqueExactIdentityResults: seen.size,
  scoreConflicts: conflicts.length,
  annotatedRowsExcluded: coverage.reduce((total, item) => total + item.annotatedExcluded, 0),
  dateParseErrors: coverage.reduce((total, item) => total + item.dateParseErrors, 0),
  competitions: [...new Set(coverage.filter((item) => item.acceptedRegulationResults > 0).map((item) => item.competition))].sort(),
  seasons: [...new Set(coverage.filter((item) => item.acceptedRegulationResults > 0).map((item) => item.season))].sort()
};

await mkdir(output, { recursive: true });
await writeFile(path.join(output, "coverage.json"), JSON.stringify({ summary, coverage, conflicts }, null, 2));
await writeFile(path.join(output, "historical-results.jsonl"), matches.map((item) => JSON.stringify(item)).join("\n") + "\n");
console.log(JSON.stringify(summary, null, 2));
if (!files.length || matches.length === 0) {
  console.error("No valid Football.TXT results were parsed. Check source checkout paths and parser rules.");
  process.exitCode = 1;
}
