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

function parseDate(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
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
    const date = parseDate(match?.time);
    if (date) dates.push(date);
  }
  const finished = rows.find((m) => m?.status === "finished");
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
      homeScore: finished.home_score ?? null,
      awayScore: finished.away_score ?? null,
      homeScoreType: typeof finished.home_score,
      awayScoreType: typeof finished.away_score,
      statusText: finished.status_text ?? null
    } : null
  };
}

function extractPathBlock(specText, wantedPath) {
  const lines = specText.split("\\n");
  const normalized = (line) => line.trim().replace(/^["']|["']$/g, "").replace(/:$/, "");
  const start = lines.findIndex((line) => normalized(line) === wantedPath);
  if (start < 0) return [];
  let end = start + 1;
  while (end < lines.length && !/^\\s{2}["']?\\/api\\//.test(lines[end])) end += 1;
  return lines.slice(start, Math.min(end, start + 55));
}

async function main() {
  const spec = await request("/developers/openapi.yaml");
  const specPaths = spec.text.split("\\n")
    .map((line) => line.trim())
    .filter((line) => /^["']?\\/api\\/[^:]+["']?:\\s*$/.test(line))
    .map((line) => line.replace(/:$/, "").replace(/^["']|["']$/g, ""));
  const specDetails = [
    "/api/v1/fixtures/",
    "/api/v1/matches/",
    "/api/v1/search/",
    "/api/v1/team/",
    "/api/v1/standings/"
  ].map((path) => ({ path, lines: extractPathBlock(spec.text, path) }));

  const matchesResponse = await request("/api/widget/matches/?sport=football&limit=50");
  const standingsResponse = await request("/api/widget/standings/?sport=football&slug=nigeria-premier-league");
  const teamResponse = await request("/api/widget/team/?sport=football&slug=rivers-united&limit=30");

  for (const [name, response] of [
    ["football matches", matchesResponse],
    ["Nigeria Premier League standings", standingsResponse],
    ["Rivers United team fixtures", teamResponse]
  ]) {
    if (response.status < 200 || response.status >= 300 || !response.body) {
      throw new Error(`${name} endpoint did not return valid JSON (HTTP ${response.status}).`);
    }
  }

  const standings = standingsResponse.body;
  const tableRows = Array.isArray(standings.tables)
    ? standings.tables.flatMap((table) => Array.isArray(table.rows) ? table.rows : [])
    : [];
  const teamMatches = Array.isArray(teamResponse.body.matches) ? teamResponse.body.matches : [];
  const globalMatches = Array.isArray(matchesResponse.body.matches) ? matchesResponse.body.matches : [];
  const nigeriaGlobal = globalMatches.filter((m) =>
    String(m.country ?? "").toLowerCase() === "nigeria" ||
    String(m.competition ?? "").toLowerCase().includes("nigeria")
  );
  const finishedTeamMatch = teamMatches.find((m) => m?.status === "finished");

  const report = {
    provider: "SportScore",
    keyless: true,
    checkedAt: new Date().toISOString(),
    developerSpec: {
      httpStatus: spec.status,
      contentType: spec.contentType,
      bytes: spec.text.length,
      discoveredApiPaths: specPaths,
      endpointDetails: specDetails
    },
    globalMatches: summarizeMatches(globalMatches),
    nigeriaGlobalMatches: summarizeMatches(nigeriaGlobal),
    nigeriaStandings: {
      httpStatus: standingsResponse.status,
      competition: standings.competition,
      competitionSlug: standings.competition_slug,
      tableCount: Array.isArray(standings.tables) ? standings.tables.length : 0,
      teamsInTable: tableRows.length,
      seasonStatsKeys: standings.season_stats ? Object.keys(standings.season_stats) : [],
      firstTableRowKeys: tableRows[0] ? Object.keys(tableRows[0]) : []
    },
    representativeTeam: {
      httpStatus: teamResponse.status,
      team: teamResponse.body.team?.name ?? null,
      matchesReturned: teamMatches.length,
      matchSummary: summarizeMatches(teamMatches),
      standingsCrossCheckCandidate: finishedTeamMatch ? {
        home: finishedTeamMatch.home,
        away: finishedTeamMatch.away,
        homeScore: finishedTeamMatch.home_score ?? null,
        awayScore: finishedTeamMatch.away_score ?? null,
        homeScoreType: typeof finishedTeamMatch.home_score,
        awayScoreType: typeof finishedTeamMatch.away_score,
        status: finishedTeamMatch.status,
        time: finishedTeamMatch.time
      } : null
    },
    acceptance: {
      keylessTransportVerified: true,
      nigeriaStandingsVerified: tableRows.length >= 18,
      representativeTeamEndpointVerified: teamResponse.status === 200 && teamMatches.length > 0,
      fullHistoricalCoverage: false,
      bulkCompetitionFixtureEndpointDocumented: specPaths.includes("/api/v1/fixtures/"),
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
