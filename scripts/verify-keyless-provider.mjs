const BASE = "https://sportscore.com";
const TIMEOUT_MS = 15_000;
const SOURCE = "punter-ai";
let lastRequestAt = 0;
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function request(path) {
  const pacingDelay = Math.max(0, 12_000 - (Date.now() - lastRequestAt));
  if (pacingDelay > 0) await sleep(pacingDelay);
  const url = new URL(path, BASE);
  url.searchParams.set("src", SOURCE);
  let attempt = 0;
  while (true) {
    const response = await fetch(url, {
      headers: { accept: "application/json, text/plain, */*" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store"
    });
    lastRequestAt = Date.now();
    if (response.status === 429 && attempt < 3) {
      const retryAfter = Number(response.headers.get("retry-after"));
      const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(60_000, retryAfter * 1000) : 15_000 * (attempt + 1);
      await sleep(delay);
      attempt += 1;
      continue;
    }
    const text = await response.text();
    let body = null;
    try { body = JSON.parse(text); } catch { /* YAML or HTML */ }
    return { status: response.status, contentType: response.headers.get("content-type") ?? "", body, text };
  }
}

function normalizedPathLine(line) {
  return line.trim().replace(/^["']|["']$/g, "").replace(/:$/, "");
}

function extractPathBlock(specText, wantedPath) {
  const lines = specText.split(String.fromCharCode(10));
  const start = lines.findIndex((line) => normalizedPathLine(line) === wantedPath);
  if (start < 0) return [];
  let end = start + 1;
  while (end < lines.length && !normalizedPathLine(lines[end]).startsWith("/api/")) end += 1;
  return lines.slice(start, Math.min(end, start + 55));
}

function findArrays(value, path = "$", depth = 0, output = []) {
  if (depth > 5 || value === null || typeof value !== "object") return output;
  if (Array.isArray(value)) {
    if (value.length > 0 && value[0] && typeof value[0] === "object") {
      output.push({ path, count: value.length, firstItemKeys: Object.keys(value[0]) });
    }
    return output;
  }
  for (const [key, child] of Object.entries(value)) findArrays(child, path + "." + key, depth + 1, output);
  return output;
}

function extractMatches(body) {
  if (Array.isArray(body?.matches)) return body.matches;
  if (Array.isArray(body?.fixtures)) return body.fixtures;
  const arrays = findArrays(body);
  const path = arrays.find((item) => item.firstItemKeys.includes("home") && item.firstItemKeys.includes("away"))?.path;
  if (!path) return [];
  return path.slice(2).split(".").reduce((value, key) => value?.[key], body) ?? [];
}

function parseDate(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function scoreInt(value) {
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) return Number(value);
  return null;
}

function normalizeTeam(value) {
  const normalized = String(value ?? "")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(sports club|football club|fc|sc|3sc)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  const aliases = {
    "enugu rangers international": "rangers international",
    "enugu rangers": "rangers international",
    "wikki tourist": "wikki tourists"
  };
  return aliases[normalized] ?? normalized;
}

function compareExpected(expected, actual) {
  const byKey = new Map(actual.map((match) => [
    normalizeTeam(match.home) + "|" + normalizeTeam(match.away),
    match
  ]));
  const matched = [];
  const missing = [];
  const scoreMismatches = [];
  for (const expectedMatch of expected) {
    const key = normalizeTeam(expectedMatch.home) + "|" + normalizeTeam(expectedMatch.away);
    const match = byKey.get(key);
    if (!match) {
      missing.push(expectedMatch.home + " vs " + expectedMatch.away);
      continue;
    }
    const homeGoals = scoreInt(match.home_score ?? match.home_goals);
    const awayGoals = scoreInt(match.away_score ?? match.away_goals);
    matched.push(expectedMatch.home + " vs " + expectedMatch.away);
    if (Number.isInteger(expectedMatch.homeGoals) && Number.isInteger(expectedMatch.awayGoals) &&
        (homeGoals !== expectedMatch.homeGoals || awayGoals !== expectedMatch.awayGoals)) {
      scoreMismatches.push({
        match: expectedMatch.home + " vs " + expectedMatch.away,
        expected: [expectedMatch.homeGoals, expectedMatch.awayGoals],
        actual: [homeGoals, awayGoals]
      });
    }
  }
  return {
    expectedCount: expected.length,
    actualCount: actual.length,
    matchedCount: matched.length,
    scoreMatches: matched.length - scoreMismatches.length,
    missing,
    scoreMismatches,
    unexpectedCount: Math.max(0, actual.length - matched.length)
  };
}

function summarizeMatches(matches, responseCount = null) {
  const rows = Array.isArray(matches) ? matches : [];
  const statusCounts = {};
  const countries = {};
  const competitions = {};
  const dates = [];
  let validFinishedScores = 0;
  let invalidFinishedScores = 0;
  for (const match of rows) {
    const status = String(match?.status ?? "missing").toLowerCase();
    statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    const country = String(match?.country ?? "unknown");
    countries[country] = (countries[country] ?? 0) + 1;
    const competition = String(match?.competition ?? "unknown");
    competitions[competition] = (competitions[competition] ?? 0) + 1;
    const dateValue = match?.time ?? match?.date ?? match?.kickoff ?? match?.start_time;
    const date = parseDate(dateValue);
    if (date) dates.push(date);
    if (status === "finished") {
      if (scoreInt(match.home_score ?? match.home_goals) !== null && scoreInt(match.away_score ?? match.away_goals) !== null) validFinishedScores += 1;
      else invalidFinishedScores += 1;
    }
  }
  const finished = rows.find((m) => String(m?.status ?? "").toLowerCase() === "finished");
  return {
    responseCount,
    returned: rows.length,
    statusCounts,
    validFinishedScores,
    invalidFinishedScores,
    parseableTimes: dates.length,
    earliestTime: dates.sort()[0] ?? null,
    latestTime: dates.at(-1) ?? null,
    countries: Object.entries(countries).sort((a,b) => b[1]-a[1]).slice(0,15),
    competitions: Object.entries(competitions).sort((a,b) => b[1]-a[1]).slice(0,15),
    firstMatchKeys: rows[0] ? Object.keys(rows[0]) : [],
    finishedScoreSample: finished ? {
      homeScore: finished.home_score ?? finished.home_goals ?? null,
      awayScore: finished.away_score ?? finished.away_goals ?? null,
      homeScoreType: typeof (finished.home_score ?? finished.home_goals),
      awayScoreType: typeof (finished.away_score ?? finished.away_goals),
      rawTime: finished.time ?? null,
      statusText: finished.status_text ?? null
    } : null
  };
}

function endpointSummary(name, result) {
  const matches = result.body ? extractMatches(result.body) : [];
  const competitionCounts = new Map();
  for (const match of matches) {
    const slug = String(match.competition_slug ?? "unknown");
    const current = competitionCounts.get(slug) ?? {
      slug, name: match.competition ?? "unknown",
      country: match.country ?? null, countrySlug: match.country_slug ?? null,
      popular: match.competition_popular ?? null, matches: 0
    };
    current.matches += 1;
    competitionCounts.set(slug, current);
  }
  return {
    name,
    httpStatus: result.status,
    contentType: result.contentType,
    json: Boolean(result.body),
    topLevelKeys: result.body ? Object.keys(result.body) : [],
    responseCount: result.body?.count ?? null,
    arrayShapes: result.body ? findArrays(result.body) : [],
    matchSummary: summarizeMatches(matches, result.body?.count ?? null),
    competitionCatalogue: [...competitionCounts.values()].sort((a,b) => b.matches - a.matches).slice(0, 80),
    matchPreview: matches.slice(0, 25).map((match) => ({
      home: match.home, away: match.away,
      competition: match.competition, competitionSlug: match.competition_slug,
      country: match.country, countrySlug: match.country_slug,
      homeScore: match.home_score ?? null, awayScore: match.away_score ?? null,
      status: match.status, time: match.time
    }))
  };
}

async function main() {
  const spec = await request("/developers/openapi.yaml");
  const specPaths = spec.text.split(String.fromCharCode(10))
    .map(normalizedPathLine)
    .filter((line) => line.startsWith("/api/"));
  const fixturesSpec = extractPathBlock(spec.text, "/api/v1/fixtures/");

  const daily = await request("/api/v1/fixtures/?sport=football&date=2026-12-16&limit=200");
  const nigeriaDay = await request("/api/v1/fixtures/?sport=football&date=2026-12-16&competition=nigeria-premier-league&limit=200");
  const globalHistorical = await request("/api/v1/fixtures/?sport=football&date=2025-12-16&status=finished&limit=200");
  const nigeriaDec13 = await request("/api/v1/fixtures/?sport=football&date=2026-12-13&competition=nigeria-premier-league&status=finished&limit=200");
  const nigeriaDec14 = await request("/api/v1/fixtures/?sport=football&date=2026-12-14&competition=nigeria-premier-league&status=finished&limit=200");
  const nigeriaDec20 = await request("/api/v1/fixtures/?sport=football&date=2026-12-20&competition=nigeria-premier-league&status=upcoming&limit=200");
  const nigeriaHistorical2025 = await request("/api/v1/fixtures/?sport=football&date=2025-12-28&competition=nigeria-premier-league&status=finished&limit=200");
  const standingsResponse = await request("/api/widget/standings/?sport=football&slug=nigeria-premier-league");
  const teamResponse = await request("/api/widget/team/?sport=football&slug=rivers-united&limit=30");

  for (const [name, response] of [
    ["daily fixtures", daily],
    ["Nigeria daily fixtures", nigeriaDay],
    ["global historical results", globalHistorical],
    ["Nigeria December 13 results", nigeriaDec13],
    ["Nigeria December 14 results", nigeriaDec14],
    ["Nigeria December 20 fixtures", nigeriaDec20],
    ["Nigeria historical results", nigeriaHistorical2025],
    ["Nigeria Premier League standings", standingsResponse],
    ["Rivers United team fixtures", teamResponse]
  ]) {
    if (response.status < 200 || response.status >= 300 || !response.body) {
      throw new Error(name + " endpoint did not return valid JSON (HTTP " + response.status + ").");
    }
  }

  const expectedDec13 = [
    {home:"Doma United FC",away:"Kwara United FC",homeGoals:1,awayGoals:1},
    {home:"Katsina United FC",away:"Abia Warriors FC",homeGoals:2,awayGoals:0},
    {home:"Warri Wolves",away:"Ikorodu City FC",homeGoals:4,awayGoals:2},
    {home:"Enyimba FC",away:"Rangers International FC",homeGoals:0,awayGoals:2},
    {home:"Kano Pillars FC",away:"Bendel Insurance FC",homeGoals:0,awayGoals:0},
    {home:"Kun Khalifat FC",away:"Sporting Lagos FC",homeGoals:3,awayGoals:2},
    {home:"Plateau United FC",away:"Barau FC",homeGoals:1,awayGoals:2},
    {home:"Nasarawa United FC",away:"Ranchers Bees",homeGoals:5,awayGoals:1}
  ];
  const expectedDec14 = [
    {home:"Inter Lagos",away:"Rivers United FC",homeGoals:2,awayGoals:3},
    {home:"Shooting Stars Sports Club (3SC)",away:"Niger Tornadoes FC",homeGoals:1,awayGoals:0}
  ];
  const expectedDec20 = [
    {home:"Barau FC",away:"Katsina United FC"},
    {home:"Kwara United FC",away:"Inter Lagos"},
    {home:"Bendel Insurance FC",away:"Plateau United FC"},
    {home:"Abia Warriors FC",away:"Warri Wolves"},
    {home:"Niger Tornadoes FC",away:"Doma United FC"},
    {home:"Rivers United FC",away:"Enyimba FC"},
    {home:"Sporting Lagos FC",away:"Shooting Stars Sports Club (3SC)"}
  ];
  const expectedHistorical2025 = [
    {home:"Bayelsa United FC",away:"El-Kanemi Warriors FC",homeGoals:0,awayGoals:1},
    {home:"Enyimba FC",away:"Shooting Stars SC",homeGoals:3,awayGoals:0},
    {home:"Ikorodu City FC",away:"Remo Stars FC",homeGoals:1,awayGoals:0},
    {home:"Kano Pillars FC",away:"Nasarawa United FC",homeGoals:3,awayGoals:0},
    {home:"Kun Khalifat FC",away:"Katsina United FC",homeGoals:0,awayGoals:1},
    {home:"Niger Tornadoes FC",away:"Barau FC",homeGoals:2,awayGoals:0},
    {home:"Plateau United FC",away:"Abia Warriors FC",homeGoals:0,awayGoals:1},
    {home:"Rivers United FC",away:"Rangers International FC",homeGoals:1,awayGoals:0},
    {home:"Warri Wolves FC",away:"Wikki Tourists FC",homeGoals:2,awayGoals:2}
  ];

  const standings = standingsResponse.body;
  const tableRows = Array.isArray(standings.tables)
    ? standings.tables.flatMap((table) => Array.isArray(table.rows) ? table.rows : [])
    : [];
  const teamMatches = extractMatches(teamResponse.body);
  const finishedTeamMatch = teamMatches.find((m) => String(m?.status ?? "").toLowerCase() === "finished");
  const upcomingTeamMatches = teamMatches
    .filter((m) => String(m?.status ?? "").toLowerCase() === "upcoming" && parseDate(m?.time))
    .sort((a,b) => parseDate(a.time).localeCompare(parseDate(b.time)));
  const finishedDate = finishedTeamMatch ? parseDate(finishedTeamMatch.time)?.slice(0,10) : null;
  const upcomingDate = upcomingTeamMatches[0] ? parseDate(upcomingTeamMatches[0].time)?.slice(0,10) : null;

  const report = {
    provider: "SportScore",
    keyless: true,
    checkedAt: new Date().toISOString(),
    developerSpec: {
      httpStatus: spec.status,
      bytes: spec.text.length,
      discoveredApiPaths: specPaths,
      fixturesEndpointContract: fixturesSpec,
      searchEndpointContract: extractPathBlock(spec.text, "/api/v1/search/")
    },
    dailyFixtures: endpointSummary("all football fixtures for 2026-12-16 UTC", daily),
    nigeriaDay: endpointSummary("Nigeria Premier League fixtures for 2026-12-16 UTC", nigeriaDay),
    globalHistorical: endpointSummary("all finished football results for 2025-12-16 UTC", globalHistorical),
    nigeriaDec13: endpointSummary("official NPFL matchday 17 results for 2026-12-13", nigeriaDec13),
    nigeriaDec14: endpointSummary("official NPFL matchday 17 results for 2026-12-14", nigeriaDec14),
    nigeriaDec20: endpointSummary("official NPFL matchday 18 fixtures for 2026-12-20", nigeriaDec20),
    nigeriaHistorical2025: endpointSummary("NPFL historical results for 2025-12-28", nigeriaHistorical2025),
    independentCrossChecks: {
      officialNpFlResultsDec13: compareExpected(expectedDec13, extractMatches(nigeriaDec13.body)),
      officialNpFlResultsDec14: compareExpected(expectedDec14, extractMatches(nigeriaDec14.body)),
      officialNpFlFixturesDec20: compareExpected(expectedDec20, extractMatches(nigeriaDec20.body)),
      openFootballCc0ResultsDec28_2025: compareExpected(expectedHistorical2025, extractMatches(nigeriaHistorical2025.body))
    },
    nigeriaStandings: {
      httpStatus: standingsResponse.status,
      competition: standings.competition,
      competitionSlug: standings.competition_slug,
      teamsInTable: tableRows.length
    },
    representativeTeam: {
      httpStatus: teamResponse.status,
      team: teamResponse.body.team?.name ?? null,
      matchesReturned: teamMatches.length,
      matchSummary: summarizeMatches(teamMatches),
      firstFinishedMatch: finishedTeamMatch ? {
        home: finishedTeamMatch.home,
        away: finishedTeamMatch.away,
        homeScore: finishedTeamMatch.home_score,
        awayScore: finishedTeamMatch.away_score,
        time: finishedTeamMatch.time,
        date: finishedDate
      } : null,
      firstUpcomingMatch: upcomingTeamMatches[0] ? {
        home: upcomingTeamMatches[0].home,
        away: upcomingTeamMatches[0].away,
        time: upcomingTeamMatches[0].time,
        date: upcomingDate
      } : null
    },
    acceptance: {
      keylessTransportVerified: true,
      nigeriaStandingsVerified: tableRows.length >= 18,
      dailyBulkEndpointVerified: daily.status === 200 && extractMatches(daily.body).length > 0,
      numericFinishedScoresVerified: summarizeMatches(extractMatches(daily.body)).validFinishedScores > 0,
      officialCurrentSeasonResultsCrossCheck:
        compareExpected(expectedDec13, extractMatches(nigeriaDec13.body)).scoreMatches === expectedDec13.length &&
        compareExpected(expectedDec14, extractMatches(nigeriaDec14.body)).scoreMatches === expectedDec14.length,
      officialCurrentSeasonFixturesCrossCheck:
        compareExpected(expectedDec20, extractMatches(nigeriaDec20.body)).matchedCount === expectedDec20.length,
      openFootballHistoricalCrossCheck:
        compareExpected(expectedHistorical2025, extractMatches(nigeriaHistorical2025.body)).scoreMatches === expectedHistorical2025.length,
      fullHistoricalCoverage: false,
      automaticIngestionApproved: false
    },
    safety: "Read-only diagnostic. No credentials, database writes, source-result storage, settlement, or model training."
  };
  console.log(JSON.stringify(report, null, 2));
  if (!report.acceptance.keylessTransportVerified || !report.acceptance.nigeriaStandingsVerified) {
    throw new Error("Keyless provider did not pass basic Nigeria endpoint acceptance.");
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Keyless provider diagnostic failed.");
  process.exit(1);
});
