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

function scoreIsValid(match) {
  return match?.status === "finished" &&
    Number.isSafeInteger(match.home_score) && match.home_score >= 0 &&
    Number.isSafeInteger(match.away_score) && match.away_score >= 0;
}

function matchIdentity(match) {
  return String(match.url || [
    match.competition_slug || match.competition || "unknown",
    match.time || "unknown",
    match.home_slug || match.home || "unknown",
    match.away_slug || match.away || "unknown"
  ].join("|"));
}

function summarizeMatches(matches) {
  const rows = Array.isArray(matches) ? matches : [];
  const statusCounts = {};
  const countries = {};
  const competitions = {};
  let validFinished = 0;
  let invalidFinished = 0;
  let parseableTimes = 0;
  const dates = [];

  for (const match of rows) {
    const status = String(match?.status ?? "missing");
    statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    const country = String(match?.country ?? "unknown");
    countries[country] = (countries[country] ?? 0) + 1;
    const competition = String(match?.competition ?? "unknown");
    competitions[competition] = (competitions[competition] ?? 0) + 1;
    const date = parseDate(match?.time);
    if (date) { parseableTimes += 1; dates.push(date); }
    if (match?.status === "finished") {
      if (scoreIsValid(match)) validFinished += 1;
      else invalidFinished += 1;
    }
  }

  return {
    returned: rows.length,
    statusCounts,
    validFinishedScores: validFinished,
    finishedWithoutValidScores: invalidFinished,
    parseableTimes,
    earliestTime: dates.sort()[0] ?? null,
    latestTime: dates.at(-1) ?? null,
    countries: Object.entries(countries).sort((a,b) => b[1]-a[1]).slice(0,15),
    competitions: Object.entries(competitions).sort((a,b) => b[1]-a[1]).slice(0,15),
    firstMatchKeys: rows[0] ? Object.keys(rows[0]) : []
  };
}

async function mapLimit(items, limit, worker) {
  const output = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      output[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return output;
}

async function main() {
  const spec = await request("/developers/openapi.yaml");
  const specPaths = spec.text.split("\n")
    .map((line) => line.trim())
    .filter((line) => /^\/api\/[^:]+:\s*$/.test(line))
    .map((line) => line.replace(/:$/, ""));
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
  const teams = tableRows.filter((row) => typeof row.team_slug === "string" && row.team_slug.length > 0);
  const teamResults = await mapLimit(teams, 4, async (row) => {
    const response = await request(`/api/widget/team/?sport=football&slug=${encodeURIComponent(row.team_slug)}&limit=30`);
    if (response.status < 200 || response.status >= 300 || !response.body || !Array.isArray(response.body.matches)) {
      return { team: row.team, slug: row.team_slug, ok: false, httpStatus: response.status, matchCount: 0 };
    }
    const matches = response.body.matches.filter((match) =>
      String(match.competition_slug ?? "").includes("nigeria-premier-league") ||
      String(match.competition ?? "").toLowerCase().includes("nigeria premier league")
    );
    const played = matches.filter(scoreIsValid);
    const wins = played.filter((m) => m.home_slug === row.team_slug ? m.home_score > m.away_score : m.away_score > m.home_score).length;
    const draws = played.filter((m) => m.home_score === m.away_score).length;
    const losses = played.length - wins - draws;
    const goalsFor = played.reduce((sum,m) => sum + (m.home_slug === row.team_slug ? m.home_score : m.away_score),0);
    const goalsAgainst = played.reduce((sum,m) => sum + (m.home_slug === row.team_slug ? m.away_score : m.home_score),0);
    const tableComparable = played.length === Number(row.p);
    const agrees = tableComparable &&
      wins === Number(row.w) && draws === Number(row.d) && losses === Number(row.l) &&
      goalsFor === Number(row.gf) && goalsAgainst === Number(row.ga);
    return {
      team: row.team,
      slug: row.team_slug,
      ok: true,
      matchCount: matches.length,
      finishedWithValidScores: played.length,
      tablePlayed: Number(row.p),
      tableComparable,
      standingsAgree: agrees,
      computed: { played: played.length, wins, draws, losses, goalsFor, goalsAgainst },
      standings: { played: Number(row.p), wins: Number(row.w), draws: Number(row.d), losses: Number(row.l), goalsFor: Number(row.gf), goalsAgainst: Number(row.ga) }
    };
  });

  const allTeamMatches = [];
  for (const result of teamResults) {
    if (!result.ok) continue;
    // Results are intentionally not retained; this diagnostic only emits aggregate counts.
  }
  const globalMatches = Array.isArray(matchesResponse.body.matches) ? matchesResponse.body.matches : [];
  const nigeriaGlobal = globalMatches.filter((m) =>
    String(m.country ?? "").toLowerCase() === "nigeria" ||
    String(m.competition ?? "").toLowerCase().includes("nigeria")
  );
  const teamEndpointsOk = teamResults.filter((r) => r.ok).length;
  const tableComparable = teamResults.filter((r) => r.tableComparable).length;
  const standingsAgreements = teamResults.filter((r) => r.standingsAgree).length;
  const report = {
    provider: "SportScore",
    keyless: true,
    checkedAt: new Date().toISOString(),
    developerSpec: {
      httpStatus: spec.status,
      contentType: spec.contentType,
      bytes: spec.text.length,
      discoveredApiPaths: specPaths
    },
    globalMatches: summarizeMatches(globalMatches),
    nigeriaGlobalMatches: summarizeMatches(nigeriaGlobal),
    nigeriaStandings: {
      httpStatus: standingsResponse.status,
      competition: standings.competition,
      competitionSlug: standings.competition_slug,
      tableCount: Array.isArray(standings.tables) ? standings.tables.length : 0,
      teamsInTable: teams.length,
      firstTableRowKeys: tableRows[0] ? Object.keys(tableRows[0]) : []
    },
    teamFixtureAudit: {
      teamsRequested: teams.length,
      teamEndpointsOk,
      teamEndpointFailures: teamResults.filter((r) => !r.ok),
      teamsWithEnoughRowsToReconcile: tableComparable,
      teamsWhoseWDLAndGoalsAgreeWithStandings: standingsAgreements,
      mismatches: teamResults.filter((r) => r.tableComparable && !r.standingsAgree)
    },
    representativeTeam: {
      httpStatus: teamResponse.status,
      team: teamResponse.body.team?.name ?? null,
      matchesReturned: Array.isArray(teamResponse.body.matches) ? teamResponse.body.matches.length : 0,
      matchSummary: summarizeMatches(teamResponse.body.matches)
    },
    acceptance: {
      keylessTransportVerified: true,
      nigeriaStandingsVerified: teams.length >= 18,
      allTeamEndpointsResponded: teamEndpointsOk === teams.length && teams.length > 0,
      standingsCrossCheckComplete: tableComparable === teams.length && standingsAgreements === teams.length,
      fullHistoricalCoverage: false,
      bulkCompetitionFixtureEndpointDocumented: specPaths.some((path) => /competition|league/i.test(path)),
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
