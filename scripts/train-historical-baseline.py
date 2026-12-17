import json
import math
import os
import sys
import time

import numpy as np
import pandas as pd
from numba import njit

INPUT = sys.argv[1]
OUTPUT = sys.argv[2] if len(sys.argv) > 2 else "coverage/initial-model.json"
EVALUATION_START_TEXT = os.environ.get("PUNTER_EVAL_START", "2018-01-01")
EVALUATION_END_TEXT = os.environ.get("PUNTER_EVAL_END", "2025-12-31")
EVALUATION_START = np.datetime64(EVALUATION_START_TEXT).astype("datetime64[D]").astype(np.int32)
EVALUATION_END = np.datetime64(EVALUATION_END_TEXT).astype("datetime64[D]").astype(np.int32)
HALF_LIFE_DAYS = 730.0
SHRINK_GAMES = 5.0
BASE_HOME_GOALS = 1.30
BASE_AWAY_GOALS = 1.30
MAX_GOALS = 12
BIN_COUNT = 10
ELO_K = 20.0
ELO_HOME_ADVANTAGE = 0.0
ENSEMBLE_ELO_WEIGHT = 0.5
MODEL_VERSION = "venue-split-decayed-poisson-plus-elo-neutral-v3-btts-platt"

if BASE_HOME_GOALS != BASE_AWAY_GOALS or ELO_HOME_ADVANTAGE != 0.0:
    raise RuntimeError("Neutral model invariant violated: venue priors and Elo advantage must be symmetric.")


def fit_platt_calibration(calibration_bins):
    rows = [item for item in calibration_bins if item["count"] > 0]
    if len(rows) < 3 or sum(item["count"] for item in rows) < 1000:
        raise RuntimeError("Insufficient BTTS calibration observations.")
    predicted = np.clip(np.asarray([item["meanPredicted"] for item in rows], dtype=np.float64), 1e-6, 1.0 - 1e-6)
    observed = np.asarray([item["meanObserved"] for item in rows], dtype=np.float64)
    weights = np.asarray([item["count"] for item in rows], dtype=np.float64)
    logits = np.log(predicted / (1.0 - predicted))
    parameters = np.asarray([0.0, 1.0], dtype=np.float64)
    for _ in range(100):
        linear = np.clip(parameters[0] + parameters[1] * logits, -40.0, 40.0)
        calibrated = 1.0 / (1.0 + np.exp(-linear))
        residual = weights * (calibrated - observed)
        gradient = np.asarray([np.sum(residual), np.sum(residual * logits)])
        curvature = weights * calibrated * (1.0 - calibrated)
        hessian = np.asarray([
            [np.sum(curvature), np.sum(curvature * logits)],
            [np.sum(curvature * logits), np.sum(curvature * logits * logits)]
        ])
        step = np.linalg.solve(hessian, gradient)
        parameters -= step
        if np.max(np.abs(step)) < 1e-10:
            break
    if not np.all(np.isfinite(parameters)) or parameters[1] <= 0:
        raise RuntimeError("BTTS Platt calibration fit was not valid.")
    return float(parameters[0]), float(parameters[1])


@njit
def poisson_probabilities(rate, output):
    rate = max(0.05, min(8.0, rate))
    output[0] = math.exp(-rate)
    for goals in range(1, MAX_GOALS + 1):
        output[goals] = output[goals - 1] * rate / goals
    total = 0.0
    for goals in range(MAX_GOALS + 1):
        total += output[goals]
    for goals in range(MAX_GOALS + 1):
        output[goals] /= total



@njit
def record_1x2(metrics, calibration, confidence_calibration, metric_index, p_home, p_draw, p_away, actual):
    metric = metrics[metric_index]
    metric[0] += 1.0
    predicted = 0 if p_home >= p_draw and p_home >= p_away else 1 if p_draw >= p_away else 2
    correct = 1.0 if predicted == actual else 0.0
    metric[1] += correct
    probabilities = (p_home, p_draw, p_away)
    for outcome in range(3):
        target = 1.0 if outcome == actual else 0.0
        metric[2] += (probabilities[outcome] - target) ** 2
    actual_probability = probabilities[actual]
    metric[3] -= math.log(max(actual_probability, 1e-15))
    confidence = max(p_home, max(p_draw, p_away))
    metric[4] += confidence
    metric[5] += correct
    confidence_bin = min(BIN_COUNT - 1, int(confidence * BIN_COUNT))
    calibration[metric_index, confidence_bin, 0] += confidence
    calibration[metric_index, confidence_bin, 1] += correct
    calibration[metric_index, confidence_bin, 2] += 1.0
    confidence_calibration[metric_index, confidence_bin, 0] += confidence
    confidence_calibration[metric_index, confidence_bin, 1] += correct
    confidence_calibration[metric_index, confidence_bin, 2] += 1.0

@njit
def run_prequential_backtest(competition_ids, dates, home_ids, away_ids, home_goals, away_goals, competition_count, team_count):
    team_stats = np.zeros((team_count, 6), np.float64)
    team_last_date = np.full(team_count, -1, np.int32)
    competition_stats = np.zeros((competition_count, 4), np.float64)
    team_elo = np.full(team_count, 1500.0, np.float64)
    elo_expectations = np.zeros(len(competition_ids), np.float64)
    competition_last_date = np.full(competition_count, -1, np.int32)

    for competition in range(competition_count):
        competition_stats[competition, 0] = BASE_HOME_GOALS * 30.0
        competition_stats[competition, 1] = BASE_AWAY_GOALS * 30.0
        competition_stats[competition, 2] = 30.0
        competition_stats[competition, 3] = 30.0 * 0.26

    # Per-market: count, correct, Brier sum, log-loss sum, confidence sum, observed-positive sum.
    metrics = np.zeros((7, 6), np.float64)
    # Per-market/bin: predicted probability (or max 1X2 confidence), observed success, count.
    calibration = np.zeros((7, BIN_COUNT, 3), np.float64)
    confidence_calibration = np.zeros((7, BIN_COUNT, 3), np.float64)
    home_pmf = np.zeros(MAX_GOALS + 1, np.float64)
    away_pmf = np.zeros(MAX_GOALS + 1, np.float64)

    index = 0
    row_count = len(competition_ids)
    while index < row_count:
        competition = competition_ids[index]
        date = dates[index]
        end = index + 1
        while end < row_count and competition_ids[end] == competition and dates[end] == date:
            end += 1

        if competition_last_date[competition] >= 0:
            days_elapsed = date - competition_last_date[competition]
            if days_elapsed > 0:
                decay = 2.0 ** (-days_elapsed / HALF_LIFE_DAYS)
                for field in range(4):
                    competition_stats[competition, field] *= decay

        league_home = competition_stats[competition, 0] / max(competition_stats[competition, 2], 1e-9)
        league_away = competition_stats[competition, 1] / max(competition_stats[competition, 2], 1e-9)
        draw_rate = competition_stats[competition, 3] / max(competition_stats[competition, 2], 1e-9)

        # Decay all participating teams before making any same-date forecasts.
        for row in range(index, end):
            for team_id in (home_ids[row], away_ids[row]):
                if team_last_date[team_id] >= 0:
                    days_elapsed = date - team_last_date[team_id]
                    if days_elapsed > 0:
                        decay = 2.0 ** (-days_elapsed / HALF_LIFE_DAYS)
                        for field in range(6):
                            team_stats[team_id, field] *= decay
                team_last_date[team_id] = date

        # Forecast every fixture on the date before settling any of them.
        for row in range(index, end):
            home_id = home_ids[row]
            away_id = away_ids[row]
            home_state = team_stats[home_id]
            away_state = team_stats[away_id]

            home_attack = ((home_state[0] + SHRINK_GAMES * league_home) /
                           (home_state[2] + SHRINK_GAMES)) / max(league_home, 0.1)
            home_defence = ((home_state[1] + SHRINK_GAMES * league_away) /
                            (home_state[2] + SHRINK_GAMES)) / max(league_away, 0.1)
            away_attack = ((away_state[3] + SHRINK_GAMES * league_away) /
                           (away_state[5] + SHRINK_GAMES)) / max(league_away, 0.1)
            away_defence = ((away_state[4] + SHRINK_GAMES * league_home) /
                            (away_state[5] + SHRINK_GAMES)) / max(league_home, 0.1)

            expected_home = league_home * home_attack * away_defence
            expected_away = league_away * away_attack * home_defence
            elo_expected = 1.0 / (1.0 + 10.0 ** (-((team_elo[home_id] + ELO_HOME_ADVANTAGE) - team_elo[away_id]) / 400.0))
            elo_expectations[row] = elo_expected

            if date >= EVALUATION_START and date <= EVALUATION_END and competition_stats[competition, 2] >= 30.0:
                poisson_probabilities(expected_home, home_pmf)
                poisson_probabilities(expected_away, away_pmf)

                p_home = 0.0
                p_draw = 0.0
                p_away = 0.0
                p_over15 = 0.0
                p_over25 = 0.0
                p_over35 = 0.0

                for home_score in range(MAX_GOALS + 1):
                    for away_score in range(MAX_GOALS + 1):
                        probability = home_pmf[home_score] * away_pmf[away_score]
                        if home_score > away_score:
                            p_home += probability
                        elif home_score == away_score:
                            p_draw += probability
                        else:
                            p_away += probability
                        total_goals = home_score + away_score
                        if total_goals >= 2:
                            p_over15 += probability
                        if total_goals >= 3:
                            p_over25 += probability
                        if total_goals >= 4:
                            p_over35 += probability

                p_btts = 1.0 - home_pmf[0] - away_pmf[0] + home_pmf[0] * away_pmf[0]
                actual_home = home_goals[row]
                actual_away = away_goals[row]
                actual_1x2 = 0 if actual_home > actual_away else 1 if actual_home == actual_away else 2

                p_draw_elo = min(0.60, max(0.05, draw_rate))
                p_home_elo = min(1.0 - p_draw_elo, max(0.0, elo_expected - 0.5 * p_draw_elo))
                p_away_elo = 1.0 - p_draw_elo - p_home_elo
                p_home_ensemble = (1.0 - ENSEMBLE_ELO_WEIGHT) * p_home + ENSEMBLE_ELO_WEIGHT * p_home_elo
                p_draw_ensemble = (1.0 - ENSEMBLE_ELO_WEIGHT) * p_draw + ENSEMBLE_ELO_WEIGHT * p_draw_elo
                p_away_ensemble = (1.0 - ENSEMBLE_ELO_WEIGHT) * p_away + ENSEMBLE_ELO_WEIGHT * p_away_elo
                record_1x2(metrics, calibration, confidence_calibration, 0, p_home, p_draw, p_away, actual_1x2)
                record_1x2(metrics, calibration, confidence_calibration, 1, p_home_elo, p_draw_elo, p_away_elo, actual_1x2)
                record_1x2(metrics, calibration, confidence_calibration, 2, p_home_ensemble, p_draw_ensemble, p_away_ensemble, actual_1x2)

                probabilities = (p_btts, p_over15, p_over25, p_over35)
                targets = (
                    1.0 if actual_home > 0 and actual_away > 0 else 0.0,
                    1.0 if actual_home + actual_away >= 2 else 0.0,
                    1.0 if actual_home + actual_away >= 3 else 0.0,
                    1.0 if actual_home + actual_away >= 4 else 0.0,
                )
                for market in range(4):
                    probability = probabilities[market]
                    target = targets[market]
                    metric = metrics[market + 3]
                    metric[0] += 1.0
                    predicted = 1.0 if probability >= 0.5 else 0.0
                    correct = 1.0 if predicted == target else 0.0
                    metric[1] += correct
                    metric[2] += (probability - target) ** 2
                    metric[3] -= math.log(max(probability if target == 1.0 else 1.0 - probability, 1e-15))
                    metric[4] += max(probability, 1.0 - probability)
                    metric[5] += target
                    probability_bin = min(BIN_COUNT - 1, int(probability * BIN_COUNT))
                    calibration[market + 3, probability_bin, 0] += probability
                    calibration[market + 3, probability_bin, 1] += target
                    calibration[market + 3, probability_bin, 2] += 1.0
                    confidence = max(probability, 1.0 - probability)
                    confidence_bin = min(BIN_COUNT - 1, int(confidence * BIN_COUNT))
                    confidence_calibration[market + 3, confidence_bin, 0] += confidence
                    confidence_calibration[market + 3, confidence_bin, 1] += correct
                    confidence_calibration[market + 3, confidence_bin, 2] += 1.0

        # Settle and update only after all forecasts for the date have been made.
        for row in range(index, end):
            home_id = home_ids[row]
            away_id = away_ids[row]
            hg = home_goals[row]
            ag = away_goals[row]
            team_stats[home_id, 0] += hg
            team_stats[home_id, 1] += ag
            team_stats[home_id, 2] += 1.0
            team_stats[away_id, 3] += ag
            team_stats[away_id, 4] += hg
            team_stats[away_id, 5] += 1.0
            competition_stats[competition, 0] += hg
            competition_stats[competition, 1] += ag
            competition_stats[competition, 2] += 1.0
            actual_elo = 1.0 if hg > ag else 0.5 if hg == ag else 0.0
            elo_change = ELO_K * (actual_elo - elo_expectations[row])
            team_elo[home_id] += elo_change
            team_elo[away_id] -= elo_change
            if hg == ag:
                competition_stats[competition, 3] += 1.0

        competition_last_date[competition] = date
        index = end

    return metrics, calibration, confidence_calibration, team_stats, competition_stats, team_elo


def main():
    started = time.time()
    frame = pd.read_json(INPUT, lines=True, compression="gzip")
    frame["date"] = pd.to_datetime(frame["date"], errors="coerce")
    frame = frame.dropna(subset=["date", "competition", "home", "away", "homeGoals", "awayGoals"])
    frame["competition_id"], competition_names = pd.factorize(frame["competition"], sort=True)
    competition_ids = frame["competition_id"].to_numpy(dtype=np.int32)
    row_count = len(frame)
    team_pairs = pd.MultiIndex.from_arrays([
        np.concatenate([competition_ids, competition_ids]),
        np.concatenate([frame["home"].astype(str).to_numpy(), frame["away"].astype(str).to_numpy()])
    ])
    team_codes, team_keys = pd.factorize(team_pairs, sort=False)
    home_ids = np.asarray(team_codes[:row_count], dtype=np.int32)
    away_ids = np.asarray(team_codes[row_count:], dtype=np.int32)
    dates = frame["date"].values.astype("datetime64[D]").astype(np.int32)
    order = np.lexsort((dates, competition_ids))

    metrics, calibration, confidence_calibration, team_stats, competition_stats, team_elo = run_prequential_backtest(
        competition_ids[order],
        dates[order],
        home_ids[order],
        away_ids[order],
        frame["homeGoals"].to_numpy(dtype=np.int16)[order],
        frame["awayGoals"].to_numpy(dtype=np.int16)[order],
        len(competition_names),
        len(team_keys),
    )

    model_state = {}
    key_frame = team_keys.to_frame(index=False)
    for competition_id, competition_name in enumerate(competition_names):
        league_home = competition_stats[competition_id, 0] / max(competition_stats[competition_id, 2], 1e-9)
        league_away = competition_stats[competition_id, 1] / max(competition_stats[competition_id, 2], 1e-9)
        draw_rate = float(competition_stats[competition_id, 3] / max(competition_stats[competition_id, 2], 1e-9))
        model_state[str(competition_name)] = {
            "leagueHomeGoals": float(league_home),
            "leagueAwayGoals": float(league_away),
            "drawRate": draw_rate,
            "matchesEffective": float(competition_stats[competition_id, 2]),
            "teams": {},
        }

    for team_id, key in enumerate(key_frame.itertuples(index=False, name=None)):
        competition_id = int(key[0])
        team_name = str(key[1])
        state = team_stats[team_id]
        league_home = model_state[str(competition_names[competition_id])]["leagueHomeGoals"]
        league_away = model_state[str(competition_names[competition_id])]["leagueAwayGoals"]
        model_state[str(competition_names[competition_id])]["teams"][team_name] = {
            "homeAttack": float(((state[0] + SHRINK_GAMES * league_home) / (state[2] + SHRINK_GAMES)) / max(league_home, 0.1)),
            "homeDefence": float(((state[1] + SHRINK_GAMES * league_away) / (state[2] + SHRINK_GAMES)) / max(league_away, 0.1)),
            "homeGamesEffective": float(state[2]),
            "awayAttack": float(((state[3] + SHRINK_GAMES * league_away) / (state[5] + SHRINK_GAMES)) / max(league_away, 0.1)),
            "awayDefence": float(((state[4] + SHRINK_GAMES * league_home) / (state[5] + SHRINK_GAMES)) / max(league_home, 0.1)),
            "awayGamesEffective": float(state[5]),
            "eloRating": float(team_elo[team_id]),
        }

    market_names = ["1x2Poisson", "1x2Elo", "1x2Ensemble", "btts", "over15", "over25", "over35"]
    market_metrics = {}
    for market_index, market_name in enumerate(market_names):
        metric = metrics[market_index]
        count = int(metric[0])
        bins = []
        confidence_bins = []
        selective_confidence = {}
        ece = 0.0
        for bin_index in range(BIN_COUNT):
            predicted_sum, observed_sum, bin_count = calibration[market_index, bin_index]
            if bin_count:
                mean_predicted = float(predicted_sum / bin_count)
                mean_observed = float(observed_sum / bin_count)
                ece += (bin_count / max(count, 1)) * abs(mean_predicted - mean_observed)
                bins.append({"lower": bin_index / BIN_COUNT, "upper": (bin_index + 1) / BIN_COUNT,
                             "count": int(bin_count), "meanPredicted": mean_predicted, "meanObserved": mean_observed})
            confidence_sum, correct_sum, confidence_count = confidence_calibration[market_index, bin_index]
            if confidence_count:
                confidence_bins.append({"lower": bin_index / BIN_COUNT, "upper": (bin_index + 1) / BIN_COUNT,
                                        "count": int(confidence_count), "meanConfidence": float(confidence_sum / confidence_count),
                                        "accuracy": float(correct_sum / confidence_count)})
        for threshold in (0.7, 0.8, 0.9):
            selected_bins = [item for item in confidence_bins if item["lower"] >= threshold]
            selected_count = sum(item["count"] for item in selected_bins)
            selected_correct = sum(item["count"] * item["accuracy"] for item in selected_bins)
            selective_confidence[str(threshold)] = {
                "n": selected_count,
                "accuracy": selected_correct / selected_count if selected_count else None,
                "coverage": selected_count / count if count else None,
            }
        market_metrics[market_name] = {
            "n": count,
            "accuracy": float(metric[1] / count) if count else None,
            "brier": float(metric[2] / count) if count else None,
            "logLoss": float(metric[3] / count) if count else None,
            "meanConfidence": float(metric[4] / count) if count else None,
            "eventRate": float(metric[5] / count) if count and market_index > 2 else None,
            "expectedCalibrationError": float(ece) if count else None,
            "calibrationBins": bins,
            "confidenceBins": confidence_bins,
            "selectiveConfidence": selective_confidence,
        }

    summary = {
        "model": MODEL_VERSION,
        "baseHomeGoals": BASE_HOME_GOALS,
        "baseAwayGoals": BASE_AWAY_GOALS,
        "eloK": ELO_K,
        "eloHomeAdvantage": ELO_HOME_ADVANTAGE,
        "venuePolicy": "symmetric priors; zero fixed Elo venue advantage; learned venue effects only from historical observations",
        "ensembleEloWeight": ENSEMBLE_ELO_WEIGHT,
        "evaluationStart": EVALUATION_START_TEXT,
        "evaluationEnd": EVALUATION_END_TEXT,
        "halfLifeDays": HALF_LIFE_DAYS,
        "shrinkGames": SHRINK_GAMES,
        "trainingRows": int(row_count),
        "competitions": int(len(competition_names)),
        "teams": int(len(team_keys)),
        "metrics": market_metrics,
        "trainedThrough": str(frame["date"].max().date()),
        "generatedAt": pd.Timestamp.utcnow().isoformat(),
    }
    btts_intercept, btts_slope = fit_platt_calibration(market_metrics["btts"]["calibrationBins"])
    summary["bttsCalibration"] = {
        "method": "platt-logit",
        "intercept": btts_intercept,
        "slope": btts_slope,
        "trainingStart": EVALUATION_START_TEXT,
        "trainingEnd": EVALUATION_END_TEXT,
        "trainingSamples": market_metrics["btts"]["n"],
        "trainingECE": market_metrics["btts"]["expectedCalibrationError"],
    }
    os.makedirs(os.path.dirname(OUTPUT) or ".", exist_ok=True)
    with open(OUTPUT, "w", encoding="utf-8") as output_file:
        json.dump({"summary": summary, "modelState": model_state}, output_file, separators=(",", ":"))
    print(json.dumps(summary, indent=2))
    print("elapsedSeconds", round(time.time() - started, 1), "modelStateBytes", os.path.getsize(OUTPUT))


if __name__ == "__main__":
    main()
