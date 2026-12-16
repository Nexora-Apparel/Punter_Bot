export type EloRatings = { home: number; away: number };

export type OneXTwoProbabilities = {
  homeWin: number;
  draw: number;
  awayWin: number;
};

export type EloConfig = {
  homeAdvantage?: number;
  drawProbability?: number;
  scale?: number;
  kFactor?: number;
};

function assertRating(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 5000) {
    throw new RangeError(`${label} must be finite and between 0 and 5000`);
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function predictElo1X2(
  ratings: EloRatings,
  config: EloConfig = {}
): OneXTwoProbabilities {
  assertRating(ratings.home, "home rating");
  assertRating(ratings.away, "away rating");

  const homeAdvantage = config.homeAdvantage ?? 60;
  const drawProbability = config.drawProbability ?? 0.25;
  const scale = config.scale ?? 400;
  if (!Number.isFinite(homeAdvantage) || !Number.isFinite(scale) || scale <= 0) {
    throw new RangeError("homeAdvantage must be finite and scale must be positive");
  }
  if (!Number.isFinite(drawProbability) || drawProbability < 0 || drawProbability >= 1) {
    throw new RangeError("drawProbability must be in [0, 1)");
  }

  const exponent = (ratings.away - (ratings.home + homeAdvantage)) / scale;
  const homeConditional = 1 / (1 + 10 ** exponent);
  const homeWin = clamp(homeConditional - 0.5 * drawProbability, 0, 1 - drawProbability);
  return {
    homeWin,
    draw: drawProbability,
    awayWin: 1 - drawProbability - homeWin
  };
}

export function updateEloAfterResult(
  ratings: EloRatings,
  result: "home" | "draw" | "away",
  config: EloConfig = {}
): EloRatings {
  assertRating(ratings.home, "home rating");
  assertRating(ratings.away, "away rating");

  const kFactor = config.kFactor ?? 20;
  const homeAdvantage = config.homeAdvantage ?? 60;
  if (!Number.isFinite(kFactor) || kFactor <= 0 || !Number.isFinite(homeAdvantage)) {
    throw new RangeError("kFactor must be positive and homeAdvantage finite");
  }

  const expectedHome = 1 / (1 + 10 ** ((ratings.away - (ratings.home + homeAdvantage)) / 400));
  const actualHome = result === "home" ? 1 : result === "draw" ? 0.5 : 0;
  const delta = kFactor * (actualHome - expectedHome);
  return {
    home: clamp(ratings.home + delta, 0, 5000),
    away: clamp(ratings.away - delta, 0, 5000)
  };
}
