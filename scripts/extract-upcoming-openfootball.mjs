import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.argv[2] ?? "datasets";
const output = process.argv[3] ?? "coverage/upcoming-fixtures.jsonl";
const today = new Date().toISOString().slice(0, 10);
const monthIndex = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
const sourceMeta = {
  world: { source: "openfootball/world", licence: "CC0-1.0" },
  england: { source: "openfootball/england", licence: "CC0-1.0" },
  europe: { source: "openfootball/europe", licence: "CC0-1.0" },
  "south-america": { source: "openfootball/south-america", licence: "CC0-1.0" },
  worldcup: { source: "openfootball/worldcup", licence: "CC0-1.0" }
};

function slug(value) {
  return String(value).normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function teamKey(value) {
  const parts = String(value).normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
  while (parts.length && ["fc", "afc", "cf", "sc", "ac", "club"].includes(parts[parts.length - 1])) parts.pop();
  return parts.join(" ");
}

function competitionKey(source, relative, filename, header) {
  const parts = relative.split("/");
  if (source === "worldcup") return "worldcup";
  if (source === "england") {
    const division = filename.match(/^(\d+)-/);
    if (!division || division[1] === "1") return "england";
    return "england-division-" + division[1];
  }
  if (source === "europe") {
    const country = slug(parts[1] ?? header);
    const division = filename.match(/_[a-z]{2}(\d)\b/);
    return division && division[1] !== "1" ? country + "-" + division[1] : country;
  }
  if (source === "south-america") return slug(parts[1] ?? header);
  if (source === "world") {
    const country = slug(parts[2] ?? header);
    const division = filename.match(/_([a-z]{2})(\d)\.txt$/);
    if (country === "nigeria" && division?.[2] === "2") return "nigeria-national-league";
    return division && division[2] !== "1" ? country + "-" + division[2] : country;
  }
  return slug(header);
}

function toOrdinal(year, month, day) {
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return Math.floor(date.getTime() / 86400000);
}

function parseBounds(dateRange, season) {
  const range = dateRange.match(/#\s*Dates?\s+(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+)?([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})\s*-\s*(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+)?([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})/i);
  if (range) {
    const startYear = Number(range[3]), endYear = Number(range[6]);
    const startOrdinal = toOrdinal(startYear, monthIndex[range[1].toLowerCase()], Number(range[2]));
    const endOrdinal = toOrdinal(endYear, monthIndex[range[4].toLowerCase()], Number(range[5]));
    if (startOrdinal !== null && endOrdinal !== null) {
      return startYear === endYear ? { fixedYear: startYear } : { startYear, endYear, startOrdinal, endOrdinal };
    }
  }
  const seasonMatch = season.match(/\b((?:19|20)\d{2})[-/](\d{2}|\d{4})\b/);
  if (seasonMatch) {
    const startYear = Number(seasonMatch[1]);
    const suffix = seasonMatch[2];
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
  const match = line.trim().match(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+([A-Za-z]{3})\s+(\d{1,2})(?:\s+(\d{4}))?(?:\s+\d{1,2}:\d{2}\b.*)?$/i);
  if (!match) return null;
  const month = monthIndex[match[1].toLowerCase()];
  const day = Number(match[2]);
  const explicitYear = Boolean(match[3]);
  let year = explicitYear ? Number(match[3]) : fallbackYear;
  if (!explicitYear && bounds?.fixedYear !== undefined) year = bounds.fixedYear;
  else if (!explicitYear && bounds?.startYear !== undefined && bounds?.endYear !== undefined) {
    let chosen = null;
    const reference = previousOrdinal ?? bounds.startOrdinal ?? toOrdinal(bounds.startYear, 0, 1);
    for (let candidate = bounds.startYear; candidate <= bounds.endYear; candidate += 1) {
      const ordinal = toOrdinal(candidate, month, day);
      if (ordinal === null || (bounds.startOrdinal !== undefined && ordinal < bounds.startOrdinal) ||
          (bounds.endOrdinal !== undefined && ordinal > bounds.endOrdinal)) continue;
      if (chosen === null || Math.abs(ordinal - reference) < Math.abs(chosen.ordinal - reference)) chosen = { year: candidate, ordinal };
    }
    if (chosen) year = chosen.year;
  } else if (!explicitYear && previousOrdinal !== null) {
    const previous = new Date(previousOrdinal * 86400000);
    year = previous.getUTCFullYear();
    const current = toOrdinal(year, month, day);
    if (current !== null && Math.abs(current - previousOrdinal) > 180) {
      const candidates = [year - 1, year + 1].map((candidate) => ({ year: candidate, ordinal: toOrdinal(candidate, month, day) }))
        .filter((item) => item.ordinal !== null);
      const nearest = candidates.sort((a, b) => Math.abs(a.ordinal - previousOrdinal) - Math.abs(b.ordinal - previousOrdinal))[0];
      if (nearest && Math.abs(nearest.ordinal - previousOrdinal) < Math.abs(current - previousOrdinal)) year = nearest.year;
    }
  }
  const ordinal = toOrdinal(year, month, day);
  return ordinal === null ? null : { date: new Date(ordinal * 86400000).toISOString().slice(0, 10), ordinal };
}

async function walk(dir) {
  const files = [];
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return files; }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".txt")) files.push(full);
  }
  return files;
}

const files = [];
for (const source of Object.keys(sourceMeta)) files.push(...await walk(path.join(root, source)));
const seen = new Set();
const fixtures = [];
const perCompetition = {};

for (const file of files) {
  const relative = path.relative(root, file).split(path.sep).join("/");
  const sourceFolder = relative.split("/")[0];
  const meta = sourceMeta[sourceFolder];
  const text = await readFile(file, "utf8");
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const header = lines.find((line) => /^\s*=/.test(line))?.replace(/^\s*=\s*/, "").trim() ?? "";
  const headerCompetition = header.split("|")[0]?.trim() || path.basename(file);
  const filename = path.basename(file);
  const season = filename.match(/^(\d{4}(?:-\d{2})?)/)?.[1] ?? (header.match(/\b(?:19|20)\d{2}(?:[-/]\d{2,4})?\b/) ?? ["unknown"])[0];
  const dateRange = lines.find((line) => /^\s*#\s*Dates?\s+/i.test(line)) ?? "";
  const bounds = parseBounds(dateRange, season);
  const fallbackYear = bounds?.fixedYear ?? bounds?.startYear ?? Number((dateRange.match(/\b(?:19|20)\d{2}\b/) ?? [])[0] ?? season.match(/\d{4}/)?.[0]);
  const compKey = competitionKey(sourceFolder, relative, filename, headerCompetition);
  let currentDate = null, previousOrdinal = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("▪") || trimmed.startsWith("=")) continue;
    const dateLine = /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+[A-Za-z]{3}\s+\d{1,2}(?:\s+\d{4})?(?:\s+\d{1,2}:\d{2}\b.*)?$/i.test(trimmed);
    if (dateLine) {
      const parsed = parseDate(trimmed, fallbackYear, previousOrdinal, bounds);
      currentDate = parsed?.date ?? null;
      if (parsed) previousOrdinal = parsed.ordinal;
      continue;
    }

    const scored = line.match(/^\s*(?:\d{1,2}:\d{2}\s+)?(.+?)\s+v\s+(.+?)\s+(\d+)\s*-\s*(\d+)(?:\s+\(\d+\s*-\s*\d+\))?(?:\s+\[(.+?)\])?\s*$/i);
    if (scored) continue;

    const fixture = line.match(/^\s*(?:(\d{1,2}:\d{2})\s+)?(.+?)\s+v\s+(.+?)\s*$/i);
    if (!fixture || !currentDate || currentDate <= today) continue;
    const home = fixture[2].trim(), away = fixture[3].trim();
    if (!home || !away) continue;
    const key = [compKey, currentDate, teamKey(home), teamKey(away)].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    const item = {
      externalId: meta.source + "|" + key,
      competitionKey: compKey,
      competitionName: headerCompetition,
      season,
      kickoffDate: currentDate,
      kickoffTimeLocal: fixture[1] ?? null,
      homeTeam: home,
      awayTeam: away,
      homeTeamKey: teamKey(home),
      awayTeamKey: teamKey(away),
      source: meta.source,
      licence: meta.licence,
      sourceFile: relative,
      status: "scheduled"
    };
    fixtures.push(item);
    perCompetition[compKey] = (perCompetition[compKey] ?? 0) + 1;
  }
}

fixtures.sort((a, b) => a.kickoffDate.localeCompare(b.kickoffDate) || a.competitionKey.localeCompare(b.competitionKey));
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, fixtures.map((item) => JSON.stringify(item)).join("\n") + (fixtures.length ? "\n" : ""));
const summary = {
  generatedAt: new Date().toISOString(),
  todayUtc: today,
  upcomingFixtures: fixtures.length,
  competitions: Object.keys(perCompetition).length,
  earliestKickoffDate: fixtures[0]?.kickoffDate ?? null,
  latestKickoffDate: fixtures[fixtures.length - 1]?.kickoffDate ?? null,
  byCompetition: perCompetition
};
await writeFile(path.join(path.dirname(output), "upcoming-fixtures-summary.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
