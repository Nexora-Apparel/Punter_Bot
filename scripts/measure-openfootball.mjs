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

function toOrdinal(year, month, day) {
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return Math.floor(date.getTime() / 86400000);
}

function parseDateBounds(dateRange, season) {
  const range = dateRange.match(/#\s*Dates?\s+(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+)?([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})\s*-\s*(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+)?([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})/i);
  if (range) {
    const startYear = Number(range[3]);
    const endYear = Number(range[6]);
    const startOrdinal = toOrdinal(startYear, monthIndex[range[1].toLowerCase()], Number(range[2]));
    const endOrdinal = toOrdinal(endYear, monthIndex[range[4].toLowerCase()], Number(range[5]));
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

function parseDate(line, fallbackYear, previousOrdinal, bounds) {
  const weekday = line.trim().match(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+([A-Za-z]{3})\s+(\d{1,2})(?:\s+(\d{4}))?(?:\s+\d{1,2}:\d{2}\b.*)?$/i);
  const numeric = line.trim().match(/^(\d{1,2})\.(\d{1,2})\.?$/);
  let month, day, explicitYear = false, year;
  if (weekday) {
    month = monthIndex[weekday[1].toLowerCase()];
    day = Number(weekday[2]);
    explicitYear = Boolean(weekday[3]);
    year = explicitYear ? Number(weekday[3]) : fallbackYear;
  } else if (numeric) {
    day = Number(numeric[1]);
    month = Number(numeric[2]) - 1;
    year = fallbackYear;
  } else return null;
  if (month === undefined || month < 0 || month > 11) return null;

  if (!explicitYear && bounds?.fixedYear) {
    year = bounds.fixedYear;
  } else if (!explicitYear && bounds?.startYear !== undefined && bounds?.endYear !== undefined) {
    let chosen = null;
    const reference = previousOrdinal ?? bounds.startOrdinal ?? toOrdinal(bounds.startYear, 0, 1);
    for (let candidateYear = bounds.startYear; candidateYear <= bounds.endYear; candidateYear += 1) {
      const ordinal = toOrdinal(candidateYear, month, day);
      if (ordinal === null) continue;
      if (bounds.startOrdinal !== undefined && ordinal < bounds.startOrdinal) continue;
      if (bounds.endOrdinal !== undefined && ordinal > bounds.endOrdinal) continue;
      if (chosen === null || Math.abs(ordinal - reference) < Math.abs(chosen.ordinal - reference)) {
        chosen = { year: candidateYear, ordinal };
      }
    }
    if (chosen) year = chosen.year;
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
  return ordinal === null ? null : { date: new Date(ordinal * 86400000).toISOString().slice(0, 10), ordinal };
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
  const dateRange = lines.find((line) => /^\s*#\s*Dates?\s+/i.test(line)) ?? "";
  const bounds = parseDateBounds(dateRange, filenameSeason || header);
  const fallbackYear = bounds?.fixedYear ?? bounds?.startYear ?? Number((dateRange.match(/\b(?:19|20)\d{2}\b/) ?? [])[0] ?? filenameSeason.match(/\d{4}/)?.[0]);
  let currentDate = null, previousOrdinal = null;
  let rows = 0, scored = 0, annotated = 0, badDate = 0, dateUnavailable = 0;
  let earliestDate = null, latestDate = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("▪") || trimmed.startsWith("=")) continue;
    const isDate = /^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+[A-Za-z]{3}\s+\d{1,2}(?:\s+\d{4})?(?:\s+\d{1,2}:\d{2}\b.*)?|\d{1,2}\.\d{1,2}\.?)$/i.test(trimmed);
    if (isDate) {
      const parsed = parseDate(trimmed, fallbackYear, previousOrdinal, bounds);
      currentDate = parsed?.date ?? null;
      if (parsed) previousOrdinal = parsed.ordinal;
      else badDate++;
      continue;
    }

    const match = line.match(/^\s*(?:\d{1,2}:\d{2}\s+)?(.+?)\s+v\s+(.+?)\s+(\d+)\s*-\s*(\d+)(?:\s+\(\d+\s*-\s*\d+\))?(?:\s+\[(.+?)\])?\s*$/i);
    if (!match) continue;
    rows++;
    if (!currentDate) { dateUnavailable++; continue; }

    const item = {
      source: meta.repo, licence: meta.licence, sourceFile: relative,
      competition, season: filenameSeason || String(fallbackYear), date: currentDate,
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
    season: filenameSeason || String(fallbackYear),
    rowsRead: rows, acceptedRegulationResults: scored,
    annotatedExcluded: annotated, dateParseErrors: badDate, dateUnavailableRows: dateUnavailable,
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
  dateUnavailableRows: coverage.reduce((total, item) => total + item.dateUnavailableRows, 0),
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
