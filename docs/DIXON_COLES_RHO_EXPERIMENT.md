# Dixon–Coles rho calibration experiment

Date: 2026-12-16

## Decision

A single global Dixon–Coles low-score correlation parameter is a viable research candidate, but it is **not enabled in the production inference path**. The measured changes are small. The experiment supports retaining the candidate for a versioned challenger, not claiming a meaningful accuracy breakthrough.

## Data and leakage controls

- Input: checksum-verified merged historical results archive, 1,389,572 reconciled fixtures.
- Input rows were streamed in competition/date order; the stream was checked for adjacent ordering violations (zero).
- The existing venue-split, decayed Poisson prequential state update was reproduced: 730-day half-life, five-game shrinkage, symmetric 1.30/1.30 starting priors, zero fixed Elo venue advantage.
- All fixtures on the same date were forecast before any result from that date updated team or competition state.
- Calibration window: 2022-01-01 through 2023-12-31, 95,628 fixtures eligible under the same 30-effective-match competition gate.
- Parameter fit: maximum likelihood over the four Dixon–Coles adjusted scorelines (0-0, 0-1, 1-0, 1-1), bounded to [-0.15, 0.15].
- Holdout comparison: 2024-01-01 through 2025-12-31, 93,211 eligible fixtures. The fitted parameter was frozen before evaluating this window. Both variants use identical fixtures and prequential expected-goal forecasts.
- The 2024–2025 period has now been examined for this rho experiment and must not be described as untouched for further tuning. Reserve newer future results for the next final forward test.

## Fitted parameter

- Global rho: **-0.03314397**
- Approximate standard error: 0.00422157
- Approximate 95% Wald interval: [-0.04141826, -0.02486969]
- Calibration-window log-likelihood gain: 0.00032252 per eligible fixture versus rho=0.

The interval is a naive match-independent approximation; it does not account for within-competition or within-date dependence. It is not a cluster-robust confidence interval.

## Chronological holdout comparison

All rows below use n=93,211. The 1X2 row is the **Poisson-only** distribution, not the Elo ensemble. Delta is estimated-rho minus rho=0; negative proper-score deltas are improvements.

| Market | Variant | Accuracy | Brier | Log loss |
|---|---|---:|---:|---:|
| 1X2 Poisson | rho=0 | 50.5766% | 0.5967679 | 0.9985681 |
| 1X2 Poisson | rho=-0.033144 | 50.5756% | 0.5967257 | 0.9984993 |
| BTTS | rho=0 | 55.0579% | 0.2483908 | 0.6907902 |
| BTTS | rho=-0.033144 | 55.0944% | 0.2482956 | 0.6905811 |
| Over 1.5 | rho=0 | 71.6890% | 0.1946144 | 0.5747816 |
| Over 1.5 | rho=-0.033144 | 71.7673% | 0.1945771 | 0.5747950 |
| Over 2.5 | rho=0 | 58.9930% | 0.2381164 | 0.6689947 |
| Over 2.5 | rho=-0.033144 | 58.9930% | 0.2381164 | 0.6689947 |
| Over 3.5 | rho=0 | 72.7371% | 0.1910902 | 0.5684679 |
| Over 3.5 | rho=-0.033144 | 72.7371% | 0.1910902 | 0.5684679 |

### Proper-score deltas

- 1X2 Poisson: Brier -0.00004218; log loss -0.00006873; accuracy -0.0011 percentage points.
- BTTS: Brier -0.00009525; log loss -0.00020904; accuracy +0.0365 percentage points.
- Over 1.5: Brier -0.00003722; log loss +0.00001339; accuracy +0.0783 percentage points.
- Over 2.5 and Over 3.5: no material change. This is expected because the adjustment affects only scorelines whose total is at most two.

## Interpretation and constraints

1. The negative rho modestly improves 1X2 Poisson and BTTS proper scores on this holdout. It does not materially improve overall accuracy.
2. Over 1.5 has a small Brier/accuracy gain but a tiny log-loss regression; the evidence is mixed for that market.
3. Over 2.5 and Over 3.5 are mathematically unaffected by this low-score-only adjustment.
4. BTTS remains gated from publication. A small aggregate improvement does not establish calibration or release readiness.
5. The global rho estimate is not yet competition-specific. A hierarchical, shrinkage-controlled estimate may be tested only with a separate calibration design and a new future holdout.
6. Do not hard-code this fitted value into the trainer or production model. The next model version must carry rho in its artifact metadata, use the same parameter during training-time scoring and inference, pass scoreline normalization/positivity checks, and be evaluated on a newer forward period.
7. The 1X2 result above is Poisson-only. The production blend includes Elo, so the full ensemble must be separately evaluated before adoption.

## Reproduction

The experiment was run from a local extracted copy of the workflow artifact, without importing raw match rows into Neon. The script used for the experiment is retained in the working audit folder; it is not yet a committed production training script. No raw historical data was uploaded to the repository or database.
