const BASE = "https://sportscore.com";
const TIMEOUT_MS = 15_000;
const SOURCE = "punter-ai";

async function request(path) {
  const url = new URL(path, BASE);
  url.searchParams.set("src", SOURCE);
  const response = await fetch(url, {
    headers: { accept: "application/json, text/plain, */*" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store"
  });
  const text = await response.text();
  let body = null;
  try { body = JSON.parse(text); } catch { /* YAML or HTML */ }
  return { status: response.status, contentType: response.headers.get("content-type") ?? "", body, text };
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

function summarizeMatches(matches) {
  const rows = Array.isArray(matches) ? matches : [];
  const statusCounts = {};
  const countries = {};
  const competitions = {};
  const dates = [];
  for (const match of rows) {
    const status = String(match?.status ?? "missing");
    statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    const country = String(match?.country ?? "unknown");
    countries[country] = (countries[country] ?? 0) + 1;
    const competition = String(match?.competition ?? "unknown");
    competitions[competition] = (competitions[competition] ?? 0) + 1;
    const dateValue = match?.time ?? match?.date ?? match?.kickoff ?? match?.start_time;
    if (typeof dateValue === "string" && Number.isFinite(Date.parse(dateValue))) dates.push(new Date(dateValue).toISOString());
  }
  const finished = rows.find((m) => String(m?.status ?? "").toLowerCase() === "finished");
  return {
    returned: rows.length,
    statusCounts,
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
      statusText: finished.status_text ?? null
    } : null
  };
}

function endpointSummary(name, result) {
  const matches = result.body ? extractMatches(result.body) : [];
  return {
    name,
    httpStatus: result.status,
    contentType: result.contentType,
    json: Boolean(result.body),
    topLevelKeys: result.body ? Object.keys(result.body) : [],
    arrayShapes: result.body ? findArrays(result.body) : [],
    matchSummary: summarizeMatches(matches)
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
  const nigeriaPreviousDay = await request("/api/v1/fixtures/?sport=football&date=2026-12-15&competition=nigeria-premier-league&limit=200&status=finished");
  const nigeriaHistorical = await request("/api/v1/fixtures/?sport=football&date=2025-12-16&competition=nigeria-premier-league&limit=200&status=finished");
  const standingsResponse = await request("/api/widget/standings/?sport=football&slug=nigeria-premier-league");
  const teamResponse = await request("/api/widget/team/?sport=football&slug=rivers-united&limit=30");

  for (const [name, response] of [
    ["daily fixtures", daily],
    ["Nigeria daily fixtures", nigeriaDay],
    ["Nigeria previous-day finished results", nigeriaPreviousDay],
    ["Nigeria historical finished results", nigeriaHistorical],
    ["Nigeria Premier League standings", standingsResponse],
    ["Rivers United team fixtures", teamResponse]
  ]) {
    if (response.status < 200 || response.status >= 300 || !response.body) {
      throw new Error(name + " endpoint did not return valid JSON (HTTP " + response.status + ").");
    }
  }

  const standings = standingsResponse.body;
  const tableRows = Array.isArray(standings.tables)
    ? standings.tables.flatMap((table) => Array.isArray(table.rows) ? table.rows : [])
    : [];
  const teamMatches = extractMatches(teamResponse.body);
  const report = {
    provider: "SportScore",
    keyless: true,
    checkedAt: new Date().toISOString(),
    developerSpec: {
      httpStatus: spec.status,
      bytes: spec.text.length,
      discoveredApiPaths: specPaths,
      fixturesEndpointContract: fixturesSpec
    },
    dailyFixtures: endpointSummary("all football fixtures for 2026-12-16 UTC", daily),
    nigeriaDay: endpointSummary("Nigeria Premier League fixtures for 2026-12-16 UTC", nigeriaDay),
    nigeriaPreviousDay: endpointSummary("Nigeria Premier League finished results for 2026-12-15 UTC", nigeriaPreviousDay),
    nigeriaHistorical: endpointSummary("Nigeria Premier League finished results for 2025-12-16 UTC", nigeriaHistorical),
    nigeriaStandings: {
      httpStatus: standingsResponse.status,
      competition: standings.competition,
      competitionSlug: standings.competition_slug,
      tableCount: Array.isArray(standings.tables) ? standings.tables.length : 0,
      teamsInTable: tableRows.length,
      seasonStatsKeys: standings.season_stats ? Object.keys(standings.season_stats) : []
    },
    representativeTeam: {
      httpStatus: teamResponse.status,
      team: teamResponse.body.team?.name ?? null,
      matchesReturned: teamMatches.length,
      matchSummary: summarizeMatches(teamMatches)
    },
    acceptance: {
      keylessTransportVerified: true,
      nigeriaStandingsVerified: tableRows.length >= 18,
      dailyBulkEndpointVerified: daily.status === 200 && extractMatches(daily.body).length > 0,
      nigeriaCompetitionFilterVerified: nigeriaDay.status === 200,
      historicalDateQueryReturnsData: extractMatches(nigeriaHistorical.body).length > 0,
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
