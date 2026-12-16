const BASE = "https://sportscore.com";
const TIMEOUT_MS = 15_000;

async function request(path) {
  const url = new URL(path, BASE);
  url.searchParams.set("src", "punter-ai");
  const response = await fetch(url, {
    headers: { accept: "application/json, text/plain, */*" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store"
  });
  const contentType = response.headers.get("content-type") ?? "";
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch { body = null; }
  return {
    status: response.status,
    contentType,
    body,
    textLength: text.length,
    finalUrl: response.url
  };
}

function findArrays(value, path = "$", depth = 0, output = []) {
  if (depth > 5 || value === null || typeof value !== "object") return output;
  if (Array.isArray(value)) {
    if (value.length > 0 && value[0] && typeof value[0] === "object") {
      output.push({
        path,
        count: value.length,
        firstItemKeys: Object.keys(value[0]).slice(0, 40)
      });
    }
    for (let i = 0; i < Math.min(value.length, 3); i += 1) {
      findArrays(value[i], `${path}[${i}]`, depth + 1, output);
    }
    return output;
  }
  for (const [key, child] of Object.entries(value)) {
    findArrays(child, `${path}.${key}`, depth + 1, output);
  }
  return output;
}

function collectStrings(value, keys, output = [], depth = 0) {
  if (depth > 5 || value === null || typeof value !== "object") return output;
  if (Array.isArray(value)) {
    for (const item of value.slice(0, 100)) collectStrings(item, keys, output, depth + 1);
    return output;
  }
  for (const [key, child] of Object.entries(value)) {
    if (keys.includes(key) && (typeof child === "string" || typeof child === "number")) {
      output.push({ key, value: String(child) });
    }
    if (child && typeof child === "object") collectStrings(child, keys, output, depth + 1);
  }
  return output;
}

function summarize(name, result) {
  if (!result.body) {
    return {
      name,
      httpStatus: result.status,
      contentType: result.contentType,
      json: false,
      responseBytes: result.textLength
    };
  }
  return {
    name,
    httpStatus: result.status,
    contentType: result.contentType,
    json: true,
    topLevelKeys: Object.keys(result.body).slice(0, 50),
    arrayShapes: findArrays(result.body).slice(0, 12),
    likelyMetadata: collectStrings(result.body, [
      "name", "slug", "status", "country", "country_name",
      "competition", "league", "date", "kickoff", "start_time"
    ]).slice(0, 80)
  };
}

async function main() {
  const checks = [];
  const spec = await request("/developers/openapi.yaml");
  const specText = spec.body ? JSON.stringify(spec.body) : "";
  const specRaw = spec.body ? "" : "";
  const specPaths = (spec.body ? specText : "").match(/(?:GET|post|get):?[^\n]{0,120}/gi) ?? [];

  const matches = await request("/api/widget/matches/?sport=football&limit=50");
  checks.push(summarize("football_matches_limit_50", matches));

  const nigeriaStandings = await request("/api/widget/standings/?sport=football&slug=nigeria-premier-league");
  checks.push(summarize("nigeria_premier_league_standings", nigeriaStandings));

  const team = await request("/api/widget/team/?sport=football&slug=rivers-united&limit=30");
  checks.push(summarize("rivers_united_team_fixtures", team));

  const report = {
    provider: "SportScore",
    keyless: true,
    checkedAt: new Date().toISOString(),
    developerSpec: {
      httpStatus: spec.status,
      contentType: spec.contentType,
      responseBytes: spec.textLength,
      json: Boolean(spec.body),
      discoverableMethodLines: specPaths.slice(0, 30)
    },
    checks,
    acceptance: {
      transportReachable: checks.some((item) => item.httpStatus >= 200 && item.httpStatus < 300),
      nigeriaCompetitionEndpointReachable: nigeriaStandings.status >= 200 && nigeriaStandings.status < 300,
      dataSchemaConfirmed: checks.some((item) => item.json && item.arrayShapes.length > 0),
      fullHistoricalCoverage: false,
      automaticIngestionApproved: false
    },
    safety: "Diagnostic only. No API key, database writes, result settlement, or model training."
  };
  console.log(JSON.stringify(report, null, 2));

  if (!report.acceptance.transportReachable) {
    throw new Error("No SportScore public endpoint returned a successful HTTP response.");
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Keyless provider diagnostic failed.");
  process.exit(1);
});
