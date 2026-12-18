import { buildDixonColesMatrix } from "./dixon-coles";
import { predictElo1X2 } from "./elo";
import { deriveMarketProbabilities, type Scoreline } from "./probabilities";

export type TeamStrength = {
  homeAttack: number;
  homeDefence: number;
  homeGamesEffective: number;
  awayAttack: number;
  awayDefence: number;
  awayGamesEffective: number;
  eloRating: number;
};

export type CompetitionStrength = {
  leagueHomeGoals: number;
  leagueAwayGoals: number;
  drawRate: number;
  matchesEffective: number;
  teams: Record<string, TeamStrength>;
};

export type HistoricalModelArtifact = {
  summary: {
    model: string;
    trainedThrough: string;
    ensembleEloWeight?: number;
    eloK?: number;
    eloHomeAdvantage?: number;
    dixonColesRho?: number;
    bttsPublicationApproved?: boolean;
    bttsCalibration?: {
      method: "platt-logit";
      intercept: number;
      slope: number;
      trainingStart?: string;
      trainingEnd?: string;
      trainingSamples?: number;
      trainingECE?: number;
    };
  };
  modelState: Record<string, CompetitionStrength>;
  validationSummary?: Record<string, unknown>;
  holdoutSummary?: Record<string, unknown>;
  sourceMerge?: Record<string, unknown>;
};

export type ForecastStatus = "qualified" | "watchlist" | "insufficient_history" | "calibration_required";

export type MarketForecast = {
  probabilities: Record<string, number>;
  selection: string;
  confidence: number;
  threshold: number | null;
  publishable: boolean;
  status: ForecastStatus;
};

export type HistoricalForecast = {
  modelVersion: string;
  trainedThrough: string;
  competition: string;
  modelCompetition: string;
  homeTeam: string;
  awayTeam: string;
  expectedGoals: { home: number; away: number };
  teamHistoryAvailable: boolean;
  poissonOneXTwo: { home: number; draw: number; away: number };
  eloOneXTwo: { home: number; draw: number; away: number };
  ensembleOneXTwo: { home: number; draw: number; away: number };
  markets: {
    oneXTwo: MarketForecast;
    btts: MarketForecast;
    overUnder15: MarketForecast;
    overUnder25: MarketForecast;
    overUnder35: MarketForecast;
  };
  scorelineMatrix: Scoreline[];
};

const THRESHOLDS = {
  oneXTwo: 0.7,
  overUnder15: 0.8,
  overUnder25: 0.9,
  overUnder35: 0.8
} as const;

const DEFAULT_TEAM: TeamStrength = {
  homeAttack: 1,
  homeDefence: 1,
  homeGamesEffective: 0,
  awayAttack: 1,
  awayDefence: 1,
  awayGamesEffective: 0,
  eloRating: 1500
};

function normalizeName(value: string): string {
  const normalized = value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const parts = normalized.replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
  while (parts.length > 0 && ["fc", "afc", "cf", "sc", "ac", "club"].includes(parts[parts.length - 1])) {
    parts.pop();
  }
  const key = parts.join(" ");
  const aliases: Record<string, string> = {
    "enugu rangers international": "rangers international",
    "enugu rangers": "rangers international",
    "wikki tourist": "wikki tourists",
    "royal antwerp": "antwerp",
    "oud heverlee leuven": "oh leuven",
    "stevenage borough": "stevenage",
    fylde: "afc fylde",
    clermont: "clermont foot 63",
    "red star 93": "red star",
    lorient: "fc lorient",
    "versailles 78": "fc versailles",
    "academica coimbra": "academica de coimbra",
    "avs futebol sad": "avs",
    "inter milan": "inter",
    "al karamah": "al karama",
    "al shorta damascus": "al shorta",
    "dhj difaa hassani jadidi": "difaa el jadida",
    "king nouakchott": "nouakchott king s",
    "rc strasbourg alsace": "rc strasbourg",
    nantes: "fc nantes"
  };
  return aliases[key] ?? key;
}

function normalizeCompetition(value: string): string {
  return value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Cup fixtures may use a domestic-league team profile only when BOTH clubs
// have sufficient venue history in the SAME trained league state. Never blend
// one club's attack from one division with the opponent's defence from another.
const TEAM_HISTORY_FALLBACKS: Record<string, string[]> = {
  "french-coupe-de-france": ["france", "france-2"],
  "england-fa-cup": ["england", "england-division-2", "england-division-3", "england-division-4", "england-division-5"],
  "england-efl-cup": ["england", "england-division-2", "england-division-3", "england-division-4", "england-division-5"],
  "portuguese-taca-de-portugal": ["portugal", "portugal-2"],
  "netherlands-cup": ["netherlands", "netherlands-2"],
  "swiss-cup": ["switzerland", "switzerland-2"],
  "portuguese-taca-de-portugal": ["portugal", "portugal-2"],
  "spain-copa-del-rey": ["spain"],
  "italy-coppa-italia": ["italy"],
  "germany-dfb-pokal": ["germany"],
  "iraq-iraq-fa-cup": ["iraq"],
  "jordan-jordan-cup": ["jordan"],
  "thailand-thai-fa-cup": ["thailand"],
  "bahrain-bahrain-kings-cup": ["bahrain"],
  "oman-oman-sultan-cup": ["oman"],
  "myanmar-myanmar-cup": ["myanmar"]
};

type ResolvedModelContext = {
  key: string;
  competition: CompetitionStrength;
  homeTeam: TeamStrength;
  awayTeam: TeamStrength;
  historyAvailable: boolean;
};

function resolveModelContext(args: {
  artifact: HistoricalModelArtifact;
  competition: string;
  homeTeam: string;
  awayTeam: string;
  minimumVenueGames?: number;
}): ResolvedModelContext | null {
  const requestedKey = normalizeCompetition(args.competition);
  const homeKey = normalizeName(args.homeTeam);
  const awayKey = normalizeName(args.awayTeam);
  if (!homeKey || !awayKey || homeKey === awayKey) return null;

  const minimumVenueGames = args.minimumVenueGames ?? 3;
  const candidateKeys = [requestedKey, ...(TEAM_HISTORY_FALLBACKS[requestedKey] ?? [])];
  const candidates: ResolvedModelContext[] = [];

  for (const key of candidateKeys) {
    const competition = args.artifact.modelState[key];
    if (!competition) continue;
    const homeTeam = competition.teams[homeKey] ?? DEFAULT_TEAM;
    const awayTeam = competition.teams[awayKey] ?? DEFAULT_TEAM;
    const bothTeamsKnown = Boolean(competition.teams[homeKey] && competition.teams[awayKey]);
    const historyAvailable = bothTeamsKnown &&
      homeTeam.homeGamesEffective >= minimumVenueGames &&
      awayTeam.awayGamesEffective >= minimumVenueGames;
    const context = { key, competition, homeTeam, awayTeam, historyAvailable };
    if (historyAvailable) return context;
    candidates.push(context);
  }

  // Preserve the exact competition context for a non-qualified research
  // forecast. If it has no state, a same-league fallback is usable only when
  // both clubs are known there; the caller still sees historyAvailable=false.
  return candidates.find((item) => item.key === requestedKey) ??
    candidates.find((item) => item.key !== requestedKey && item.homeTeam !== DEFAULT_TEAM && item.awayTeam !== DEFAULT_TEAM) ??
    null;
}

export function hasSufficientTeamHistory(args: {
  artifact: HistoricalModelArtifact;
  competition: string;
  homeTeam: string;
  awayTeam: string;
  minimumVenueGames?: number;
}): boolean {
  return resolveModelContext(args)?.historyAvailable ?? false;
}

function calibrateLogitProbability(probability: number, calibration: NonNullable<HistoricalModelArtifact["summary"]["bttsCalibration"]>): number {
  if (!Number.isFinite(calibration.intercept) || !Number.isFinite(calibration.slope) || calibration.slope <= 0) {
    throw new RangeError("BTTS calibration parameters must be finite and the slope must be positive.");
  }
  const bounded = Math.max(1e-6, Math.min(1 - 1e-6, probability));
  const logit = Math.log(bounded / (1 - bounded));
  const calibrated = 1 / (1 + Math.exp(-(calibration.intercept + calibration.slope * logit)));
  return Math.max(1e-9, Math.min(1 - 1e-9, calibrated));
}

function clampExpectedGoals(value: number): number {
  return Math.max(0.05, Math.min(8, value));
}

function oneXTwoForecast(
  probabilities: { home: number; draw: number; away: number },
  threshold: number,
  teamHistoryAvailable: boolean
): MarketForecast {
  const entries = Object.entries(probabilities) as Array<[string, number]>;
  const [selection, confidence] = entries.reduce((best, item) => item[1] > best[1] ? item : best);
  const qualified = teamHistoryAvailable && confidence >= threshold;
  return {
    probabilities,
    selection,
    confidence,
    threshold,
    publishable: qualified,
    status: !teamHistoryAvailable ? "insufficient_history" : qualified ? "qualified" : "watchlist"
  };
}

function binaryForecast(
  probabilities: { over: number; under: number },
  threshold: number,
  teamHistoryAvailable: boolean
): MarketForecast {
  const selection = probabilities.over >= 0.5 ? "over" : "under";
  const confidence = Math.max(probabilities.over, probabilities.under);
  const qualified = teamHistoryAvailable && confidence >= threshold;
  return {
    probabilities,
    selection,
    confidence,
    threshold,
    publishable: qualified,
    status: !teamHistoryAvailable ? "insufficient_history" : qualified ? "qualified" : "watchlist"
  };
}

export function predictFromHistoricalModel(args: {
  artifact: HistoricalModelArtifact;
  competition: string;
  homeTeam: string;
  awayTeam: string;
  minimumVenueGames?: number;
}): HistoricalForecast {
  const competitionKey = normalizeCompetition(args.competition);
  const context = resolveModelContext(args);
  if (!context) throw new RangeError("No compatible trained competition state exists for both teams.");

  const { competition, homeTeam, awayTeam } = context;
  const teamHistoryAvailable = context.historyAvailable;

  const expectedHome = clampExpectedGoals(
    competition.leagueHomeGoals * homeTeam.homeAttack * awayTeam.awayDefence
  );
  const expectedAway = clampExpectedGoals(
    competition.leagueAwayGoals * awayTeam.awayAttack * homeTeam.homeDefence
  );

  // Older artifacts remain compatible; a trained artifact may carry a validated rho.
  const dixonColesRho = args.artifact.summary.dixonColesRho ?? 0;
  const scorelineMatrix = buildDixonColesMatrix(expectedHome, expectedAway, dixonColesRho, 12);
  const poisson = deriveMarketProbabilities(scorelineMatrix);
  const elo = predictElo1X2(
    { home: homeTeam.eloRating, away: awayTeam.eloRating },
    {
      homeAdvantage: 0,
      drawProbability: competition.drawRate,
      scale: 400
    }
  );


  const calibration = args.artifact.summary.bttsCalibration;
  const calibratedBttsYes = calibration
    ? calibrateLogitProbability(poisson.bttsYes, calibration)
    : poisson.bttsYes;
  const calibratedBttsNo = 1 - calibratedBttsYes;
  const bttsConfidence = Math.max(calibratedBttsYes, calibratedBttsNo);
  const bttsPublicationApproved = Boolean(calibration) && args.artifact.summary.bttsPublicationApproved === true;
  const bttsThreshold = bttsPublicationApproved ? 0.7 : null;
  const bttsQualified = bttsPublicationApproved && teamHistoryAvailable && bttsConfidence >= 0.7;
  const bttsStatus: ForecastStatus = !teamHistoryAvailable
    ? "insufficient_history"
    : !bttsPublicationApproved
      ? "calibration_required"
      : bttsQualified ? "qualified" : "watchlist";

  const eloWeight = args.artifact.summary.ensembleEloWeight ?? 0.5;
  if (!Number.isFinite(eloWeight) || eloWeight < 0 || eloWeight > 1) {
    throw new RangeError("ensembleEloWeight must be finite and between 0 and 1");
  }
  const ensemble = {
    home: poisson.homeWin * (1 - eloWeight) + elo.homeWin * eloWeight,
    draw: poisson.draw * (1 - eloWeight) + elo.draw * eloWeight,
    away: poisson.awayWin * (1 - eloWeight) + elo.awayWin * eloWeight
  };

  return {
    modelVersion: args.artifact.summary.model,
    trainedThrough: args.artifact.summary.trainedThrough,
    competition: competitionKey,
    modelCompetition: context.key,
    homeTeam: args.homeTeam,
    awayTeam: args.awayTeam,
    expectedGoals: { home: expectedHome, away: expectedAway },
    teamHistoryAvailable,
    poissonOneXTwo: { home: poisson.homeWin, draw: poisson.draw, away: poisson.awayWin },
    eloOneXTwo: { home: elo.homeWin, draw: elo.draw, away: elo.awayWin },
    ensembleOneXTwo: ensemble,
    markets: {
      oneXTwo: oneXTwoForecast(ensemble, THRESHOLDS.oneXTwo, teamHistoryAvailable),
      btts: {
        probabilities: { yes: calibratedBttsYes, no: calibratedBttsNo },
        selection: calibratedBttsYes >= 0.5 ? "yes" : "no",
        confidence: bttsConfidence,
        threshold: bttsThreshold,
        publishable: bttsQualified,
        status: bttsStatus
      },
      overUnder15: binaryForecast({ over: poisson.over15, under: poisson.under15 }, THRESHOLDS.overUnder15, teamHistoryAvailable),
      overUnder25: binaryForecast({ over: poisson.over25, under: poisson.under25 }, THRESHOLDS.overUnder25, teamHistoryAvailable),
      overUnder35: binaryForecast({ over: poisson.over35, under: poisson.under35 }, THRESHOLDS.overUnder35, teamHistoryAvailable)
    },
    scorelineMatrix
  };
}
