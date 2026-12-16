const apiKey = process.env.FOOTBALL_API_KEY;
if (!apiKey) {
  console.error("FOOTBALL_API_KEY is missing. Add it as a GitHub Actions repository secret.");
  process.exit(2);
}

const baseUrl = (process.env.FOOTBALL_API_BASE_URL || "https://api.5dollarfootballapi.com/v1").replace(/\/+$/, "");

async function getAll(path, params = {}) {
  const records = [];
  for (let page = 1; page <= 100; page += 1) {
    const url = new URL(`${baseUrl}/${path.replace(/^\/+/, "")}`);
    for (const [key, value] of Object.entries({ ...params, page, per_page: 100 })) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000)
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body || body.success !== 1 || body.data === undefined) {
      // Do not print response bodies or request headers: provider errors may contain sensitive data.
      throw new Error(`Provider request failed: HTTP ${response.status} on ${path}`);
    }
    const pageRecords = Array.isArray(body.data) ? body.data : [body.data];
    records.push(...pageRecords);
    if (!body.pagination?.has_more) return records;
  }
  throw new Error(`Pagination safety limit reached for ${path}`);
}

function seasonLabel(season) {
  return typeof season === "string" ? season : String(season?.season ?? "");
}

function isCurrentSeason(season) {
  return season?.current === true;
}

function summarizeFixtures(fixtures) {
  const finished = fixtures.filter((f) => f?.status === "finished");
  const valid = finished.filter((f) =>
    Number.isSafeInteger(f?.goals?.home) && f.goals.home >= 0 &&
    Number.isSafeInteger(f?.goals?.away) && f.goals.away >= 0 &&
    typeof f?.kickoff_utc === "string" && Number.isFinite(Date.parse(f.kickoff_utc))
  );
  const dates = valid.map((f) => f.kickoff_utc).sort();
  return {
    fixturesReturned: fixtures.length,
    finishedFixtures: finished.length,
    finishedWithValidScores: valid.length,
    finishedRejectedForInvalidScoreOrDate: finished.length - valid.length,
    earliestVerifiedResultUtc: dates[0] ?? null,
    latestVerifiedResultUtc: dates.at(-1) ?? null
  };
}

try {
  const statusRows = await getAll("status");
  const status = statusRows[0];
  const plan = String(status?.plan ?? status?.name ?? "");
  if (!plan.toLowerCase().includes("community")) {
    throw new Error(`Expected Community Access; account reports plan "${plan || "unknown"}"`);
  }

  const ngLeagues = await getAll("leagues", { country: "NG", include: "seasons" });
  if (ngLeagues.length === 0) throw new Error("Account returned no leagues for country NG.");

  const targets = ngLeagues.map((league) => {
    const seasons = Array.isArray(league.seasons) ? league.seasons : [];
    const current = seasons.find(isCurrentSeason);
    return {
      id: league.id,
      name: league.name,
      countryCode: league.country?.code ?? "unknown",
      currentSeason: current ? seasonLabel(current) : null,
      seasons: seasons.map(seasonLabel).filter(Boolean)
    };
  });

  const seasonChecks = [];
  for (const league of ngLeagues) {
    const seasons = Array.isArray(league.seasons) ? league.seasons : [];
    const current = seasons.find(isCurrentSeason);
    const season = seasonLabel(current);
    if (!season || !Number.isSafeInteger(league.id)) continue;
    const fixtures = await getAll(`leagues/${league.id}/fixtures`, {
      season,
      status: "finished",
      order: "asc"
    });
    seasonChecks.push({ league: league.name, season, ...summarizeFixtures(fixtures) });
  }

  const report = {
    accepted: true,
    plan,
    nigeriaLeagueCount: ngLeagues.length,
    nigeriaLeagues: targets,
    currentSeasonResultChecks: seasonChecks,
    checkedAt: new Date().toISOString(),
    note: "Read-only acceptance test. No data was written to PUNTER AI or retained as an artifact."
  };
  console.log(JSON.stringify(report, null, 2));

  if (seasonChecks.length === 0 || seasonChecks.every((item) => item.finishedWithValidScores === 0)) {
    console.error("Provider plan and Nigeria league access verified, but no valid current-season finished results were returned.");
    process.exit(3);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Provider acceptance failed.");
  process.exit(1);
}
