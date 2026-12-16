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

function parseDate(line, fallbackYear) {
  const match = line.trim().match(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\\s+([A-Za-z]{3})\\s+(\\d{1,2})(?:\\s+(\\d{4}))?$/i);
  if (!match) return null;
  const month = monthIndex[match[1].toLowerCase()];
  const day = Number(match[2]);
  const year = Number(match[3] ?? fallbackYear);
  if (month === undefined || !Number.isInteger(year)) return null;
  const d = new Date(Date.UTC(year, month, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month || d.getUTCDate() !== day) return null;
  return d.toISOString().slice(0, 10);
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
const errors = [];

for (const file of files) {
  const relative = path.relative(root, file).split(path.sep).join("/");
  const source = relative.split("/")[0];
  const meta = sourceMeta[source];
  const text = await readFile(file, "utf8");
  const lines = text.replace(/^\\uFEFF/, "").split(/\\r?\\n/);
  const header = lines.find((line) => /^\\s*=/.test(line))?.replace(/^\\s*=\\s*/, "").trim() ?? "";
  const competition = header.split("|")[0]?.trim() || path.basename(file);
  const filenameSeason = path.basename(file).match(/^(\\d{4}(?:-\\d{2})?)/)?.[1] ?? "";
  const dateRange = lines.find((line) => /^\\s*#\\s*Date\\s+/i.test(line)) ?? "";
  const year = Number((dateRange.match(/\\b(19|20)\\d{2}\\b/) ?? [])[0] ?? filenameSeason.match(/\\d{4}/)?.[0]);
  let currentDate = null, rows = 0, scored = 0, annotated = 0, badDate = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("▪") || trimmed.startsWith("=")) continue;
    if (/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\\s+[A-Za-z]{3}\\s+\\d{1,2}(?:\\s+\\d{4})?$/i.test(trimmed)) {
      currentDate = parseDate(trimmed, year);
      if (!currentDate) badDate++;
      continue;
    }
    const match = line.match(/^\\s*(.+?)\\s+v\\s+(.+?)\\s+(\\d+)\\s*-\\s*(\\d+)(?:\\s+\\[(.+?)\\])?\\s*$/i);
    if (!match) continue;
    rows++;
    if (!currentDate) { badDate++; continue; }
    const item = {
      source: meta.repo, licence: meta.licence, sourceFile: relative,
      competition, season: filenameSeason || String(year), date: currentDate,
      home: match[1].trim(), away: match[2].trim(),
      homeGoals: Number(match[3]), awayGoals: Number(match[4]),
      annotation: match[5]?.trim() ?? null
    };
    if (item.annotation) annotated++;
    else { scored++; matches.push(item); }
  }
  coverage.push({
    source: meta.repo, licence: meta.licence, file: relative, competition,
    season: filenameSeason || (Number.isInteger(year) ? String(year) : "unknown"),
    rowsRead: rows, acceptedRegulationResults: scored,
    annotatedExcluded: annotated, dateParseErrors: badDate,
    earliestDate: null, latestDate: null
  });
  const inFile = matches.filter((m) => m.sourceFile === relative);
  if (inFile.length) {
    coverage[coverage.length - 1].earliestDate = inFile.reduce((a,b)=>a.date<b.date?a:b).date;
    coverage[coverage.length - 1].latestDate = inFile.reduce((a,b)=>a.date>b.date?a:b).date;
  }
}

const seen = new Map(), conflicts = [];
let duplicates = 0;
for (const match of matches) {
  const key = [match.competition,match.season,match.date,match.home.toLowerCase(),match.away.toLowerCase()].join("|");
  const prior = seen.get(key);
  if (!prior) seen.set(key, match);
  else if (prior.homeGoals === match.homeGoals && prior.awayGoals === match.awayGoals) duplicates++;
  else conflicts.push({ key, first: prior, conflicting: match });
}
const summary = {
  generatedAt: new Date().toISOString(),
  sourceRepositories: [...new Set(coverage.map((x)=>x.source))],
  filesInspected: coverage.length,
  rowsRead: coverage.reduce((n,x)=>n+x.rowsRead,0),
  acceptedRegulationResultsBeforeCrossSourceDedup: matches.length,
  exactCrossSourceDuplicates: duplicates,
  uniqueExactIdentityResults: seen.size,
  scoreConflicts: conflicts.length,
  annotatedRowsExcluded: coverage.reduce((n,x)=>n+x.annotatedExcluded,0),
  dateParseErrors: coverage.reduce((n,x)=>n+x.dateParseErrors,0),
  competitions: [...new Set(coverage.map((x)=>x.competition))].sort(),
  seasons: [...new Set(coverage.map((x)=>x.season))].sort()
};
await mkdir(output,{recursive:true});
await writeFile(path.join(output,"coverage.json"),JSON.stringify({summary,coverage,conflicts},null,2));
await writeFile(path.join(output,"historical-results.jsonl"),matches.map((x)=>JSON.stringify(x)).join("\\n")+"\\n");
console.log(JSON.stringify(summary,null,2));
if (!files.length) {
  console.error("No Football.TXT source files were found. Check source checkout paths.");
  process.exitCode=1;
}
