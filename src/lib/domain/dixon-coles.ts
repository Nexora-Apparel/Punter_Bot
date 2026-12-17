import { buildScorelineMatrix, type Scoreline } from "./probabilities";

/**
 * Dixon-Coles low-score dependence adjustment.
 * rho is deliberately explicit and must be estimated using time-safe training data.
 */
export function buildDixonColesMatrix(
  homeExpectedGoals: number,
  awayExpectedGoals: number,
  rho = 0,
  maxGoals = 10
): Scoreline[] {
  if (!Number.isFinite(rho) || rho < -0.25 || rho > 0.25) {
    throw new RangeError("rho must be finite and between -0.25 and 0.25");
  }

  const independent = buildScorelineMatrix(homeExpectedGoals, awayExpectedGoals, maxGoals);
  const adjusted = independent.map((score) => {
    const { homeGoals: h, awayGoals: a } = score;
    let tau = 1;
    if (h === 0 && a === 0) tau = 1 - homeExpectedGoals * awayExpectedGoals * rho;
    else if (h === 0 && a === 1) tau = 1 + homeExpectedGoals * rho;
    else if (h === 1 && a === 0) tau = 1 + awayExpectedGoals * rho;
    else if (h === 1 && a === 1) tau = 1 - rho;
    if (tau <= 0) throw new RangeError("rho creates a non-positive low-score probability");
    return { ...score, probability: score.probability * tau };
  });

  const total = adjusted.reduce((sum, score) => sum + score.probability, 0);
  if (!Number.isFinite(total) || total <= 0) throw new RangeError("adjusted scoreline matrix cannot be normalized");
  return adjusted.map((score) => ({ ...score, probability: score.probability / total }));
}
