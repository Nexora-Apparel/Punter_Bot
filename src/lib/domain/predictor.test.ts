import { describe, expect, it } from "vitest";
import { hasSufficientTeamHistory, predictFromHistoricalModel, type HistoricalModelArtifact } from "./predictor";

const artifact: HistoricalModelArtifact = {
  summary: {
    model: "venue-split-decayed-poisson-plus-elo-v1",
    trainedThrough: "2026-10-12",
    ensembleEloWeight: 0.5,
    eloHomeAdvantage: 60
  },
  modelState: {
    england: {
      leagueHomeGoals: 1.48,
      leagueAwayGoals: 1.12,
      drawRate: 0.25,
      matchesEffective: 900,
      teams: {
        arsenal: {
          homeAttack: 1.2, homeDefence: 0.85, homeGamesEffective: 18,
          awayAttack: 1.1, awayDefence: 0.9, awayGamesEffective: 16, eloRating: 1650
        },
        liverpool: {
          homeAttack: 1.15, homeDefence: 0.88, homeGamesEffective: 17,
          awayAttack: 1.25, awayDefence: 0.8, awayGamesEffective: 19, eloRating: 1680
        }
      }
    }
  }
};

describe("historical model inference", () => {

  it("pre-filters unsupported fixtures using the same venue-history gate as prediction", () => {
    expect(hasSufficientTeamHistory({
      artifact, competition: "England", homeTeam: "Arsenal FC", awayTeam: "Liverpool"
    })).toBe(true);
    expect(hasSufficientTeamHistory({
      artifact, competition: "Unknown League", homeTeam: "Arsenal", awayTeam: "Liverpool"
    })).toBe(false);
    expect(hasSufficientTeamHistory({
      artifact, competition: "England", homeTeam: "Unlisted Team", awayTeam: "Liverpool"
    })).toBe(false);
    expect(hasSufficientTeamHistory({
      artifact, competition: "England", homeTeam: "Arsenal", awayTeam: "Liverpool", minimumVenueGames: 20
    })).toBe(false);
  });


  it("builds all supported markets from trained competition and team strengths", () => {
    const forecast = predictFromHistoricalModel({
      artifact, competition: "England", homeTeam: "Arsenal FC", awayTeam: "Liverpool"
    });
    expect(forecast.teamHistoryAvailable).toBe(true);
    expect(forecast.trainedThrough).toBe("2026-10-12");
    expect(forecast.expectedGoals.home).toBeGreaterThan(0);
    expect(forecast.expectedGoals.away).toBeGreaterThan(0);
    expect(forecast.expectedGoals.home).not.toBeCloseTo(forecast.expectedGoals.away, 6);
    expect(forecast.ensembleOneXTwo.home).not.toBeCloseTo(forecast.ensembleOneXTwo.away, 6);
    expect(forecast.ensembleOneXTwo.home + forecast.ensembleOneXTwo.draw + forecast.ensembleOneXTwo.away).toBeCloseTo(1, 12);
    expect(forecast.markets.overUnder15.probabilities.over + forecast.markets.overUnder15.probabilities.under).toBeCloseTo(1, 12);
    expect(forecast.markets.overUnder25.probabilities.over + forecast.markets.overUnder25.probabilities.under).toBeCloseTo(1, 12);
    expect(forecast.markets.overUnder35.probabilities.over + forecast.markets.overUnder35.probabilities.under).toBeCloseTo(1, 12);
  });

  it("uses a rho value carried by a trained artifact while preserving unaffected goal totals", () => {
    const baseline = predictFromHistoricalModel({
      artifact, competition: "england", homeTeam: "Arsenal", awayTeam: "Liverpool"
    });
    const calibrated: HistoricalModelArtifact = {
      ...artifact,
      summary: { ...artifact.summary, dixonColesRho: -0.03314397 }
    };
    const adjusted = predictFromHistoricalModel({
      artifact: calibrated, competition: "england", homeTeam: "Arsenal", awayTeam: "Liverpool"
    });
    expect(adjusted.poissonOneXTwo.draw).not.toBeCloseTo(baseline.poissonOneXTwo.draw, 10);
    expect(adjusted.markets.btts.probabilities.yes).not.toBeCloseTo(baseline.markets.btts.probabilities.yes, 10);
    expect(adjusted.markets.overUnder25.probabilities.over).toBeCloseTo(baseline.markets.overUnder25.probabilities.over, 10);
    expect(adjusted.markets.overUnder35.probabilities.over).toBeCloseTo(baseline.markets.overUnder35.probabilities.over, 10);
    expect(adjusted.markets.btts.publishable).toBe(false);
  });

  it("applies validation-trained BTTS calibration and preserves normalized probabilities", () => {
    const calibratedArtifact: HistoricalModelArtifact = {
      ...artifact,
      summary: {
        ...artifact.summary,
        bttsCalibration: {
          method: "platt-logit",
          intercept: 0.002319051207471,
          slope: 0.532579818818,
          trainingStart: "2018-01-01",
          trainingEnd: "2023-12-31",
          trainingSamples: 256455,
          trainingECE: 0.0371156814
        }
      }
    };
    const raw = predictFromHistoricalModel({
      artifact, competition: "england", homeTeam: "Arsenal", awayTeam: "Liverpool"
    });
    const calibrated = predictFromHistoricalModel({
      artifact: calibratedArtifact, competition: "england", homeTeam: "Arsenal", awayTeam: "Liverpool"
    });
    expect(calibrated.markets.btts.probabilities.yes).not.toBeCloseTo(raw.markets.btts.probabilities.yes, 4);
    expect(calibrated.markets.btts.probabilities.yes + calibrated.markets.btts.probabilities.no).toBeCloseTo(1, 12);
    expect(calibrated.markets.btts.threshold).toBeNull();
    expect(calibrated.markets.btts.status).toBe("calibration_required");
    expect(calibrated.markets.btts.publishable).toBe(false);

    const approved = predictFromHistoricalModel({
      artifact: {
        ...calibratedArtifact,
        summary: { ...calibratedArtifact.summary, bttsPublicationApproved: true }
      },
      competition: "england", homeTeam: "Arsenal", awayTeam: "Liverpool"
    });
    expect(approved.markets.btts.threshold).toBe(0.7);
    expect(approved.markets.btts.status).not.toBe("calibration_required");
    if (approved.markets.btts.publishable) {
      expect(approved.markets.btts.confidence).toBeGreaterThanOrEqual(0.7);
      expect(approved.teamHistoryAvailable).toBe(true);
    }
  });

  it("keeps BTTS visible but blocks it from confident publication pending calibration", () => {
    const forecast = predictFromHistoricalModel({
      artifact, competition: "england", homeTeam: "Arsenal", awayTeam: "Liverpool"
    });
    expect(forecast.markets.btts.publishable).toBe(false);
    expect(forecast.markets.btts.status).toBe("calibration_required");
    expect(forecast.markets.btts.threshold).toBeNull();
  });

  it("blocks publication when either team's relevant venue history is insufficient", () => {
    const sparse: HistoricalModelArtifact = {
      ...artifact,
      modelState: {
        england: {
          ...artifact.modelState.england,
          teams: {
            ...artifact.modelState.england.teams,
            arsenal: { ...artifact.modelState.england.teams.arsenal, homeGamesEffective: 1 }
          }
        }
      }
    };
    const forecast = predictFromHistoricalModel({
      artifact: sparse, competition: "england", homeTeam: "Arsenal", awayTeam: "Liverpool"
    });
    expect(forecast.teamHistoryAvailable).toBe(false);
    expect(forecast.markets.oneXTwo.publishable).toBe(false);
    expect(forecast.markets.overUnder15.status).toBe("insufficient_history");
  });

  it("resolves verified SportScore team-name aliases to trained historical identities", () => {
    const aliasArtifact: HistoricalModelArtifact = {
      ...artifact,
      modelState: {
        england: {
          ...artifact.modelState.england,
          teams: {
            ...artifact.modelState.england.teams,
            "rangers international": artifact.modelState.england.teams.liverpool,
            "wikki tourists": artifact.modelState.england.teams.arsenal
          }
        }
      }
    };
    const forecast = predictFromHistoricalModel({
      artifact: aliasArtifact,
      competition: "england",
      homeTeam: "Enugu Rangers International",
      awayTeam: "Wikki Tourist"
    });
    expect(forecast.teamHistoryAvailable).toBe(true);
  });

  it("uses same-division domestic history for cup ties without mixing leagues", () => {
    const cupArtifact: HistoricalModelArtifact = {
      ...artifact,
      modelState: {
        "french-coupe-de-france": {
          ...artifact.modelState.england,
          teams: {}
        },
        "france-2": {
          ...artifact.modelState.england,
          teams: {
            "clermont foot 63": artifact.modelState.england.teams.arsenal,
            "red star": artifact.modelState.england.teams.liverpool
          }
        },
        france: {
          ...artifact.modelState.england,
          teams: {
            "fc lorient": artifact.modelState.england.teams.arsenal
          }
        }
      }
    };
    expect(hasSufficientTeamHistory({
      artifact: cupArtifact,
      competition: "french-coupe-de-france",
      homeTeam: "Clermont",
      awayTeam: "Red Star 93"
    })).toBe(true);
    const forecast = predictFromHistoricalModel({
      artifact: cupArtifact,
      competition: "french-coupe-de-france",
      homeTeam: "Clermont",
      awayTeam: "Red Star 93"
    });
    expect(forecast.competition).toBe("french-coupe-de-france");
    expect(forecast.modelCompetition).toBe("france-2");
    expect(forecast.teamHistoryAvailable).toBe(true);

    // A cross-division tie has no shared trained league context and remains gated.
    expect(hasSufficientTeamHistory({
      artifact: cupArtifact,
      competition: "french-coupe-de-france",
      homeTeam: "Clermont",
      awayTeam: "FC Lorient"
    })).toBe(false);
  });

  it("uses trained domestic team profiles for Qatar Stars Cup and Bahrain Kings Cup only when both clubs pass the venue gate", () => {
    const cupArtifact: HistoricalModelArtifact = {
      ...artifact,
      modelState: {
        qatar: {
          ...artifact.modelState.england,
          teams: {
            "al mesaimeer": artifact.modelState.england.teams.arsenal,
            "al arabi": artifact.modelState.england.teams.liverpool
          }
        },
        bahrain: {
          ...artifact.modelState.england,
          teams: {
            muharraq: artifact.modelState.england.teams.arsenal,
            "al ahli": artifact.modelState.england.teams.liverpool,
            "al ittifaq maqaba": artifact.modelState.england.teams.arsenal,
            "al khaldiya": artifact.modelState.england.teams.liverpool
          }
        }
      }
    };
    expect(hasSufficientTeamHistory({
      artifact: cupArtifact, competition: "qatar::qatari-stars-cup",
      homeTeam: "Al Mesaimeer", awayTeam: "Al Arabi"
    })).toBe(true);
    expect(hasSufficientTeamHistory({
      artifact: cupArtifact, competition: "bahrain-bahrain-kings-cup",
      homeTeam: "Al Muharraq", awayTeam: "Al Ahli"
    })).toBe(true);
    expect(hasSufficientTeamHistory({
      artifact: cupArtifact, competition: "bahrain-bahrain-kings-cup",
      homeTeam: "Al Ittifaq", awayTeam: "Al Khaldiya"
    })).toBe(true);
    expect(hasSufficientTeamHistory({
      artifact: cupArtifact, competition: "qatar::qatari-stars-cup",
      homeTeam: "Lusail City", awayTeam: "Al Gharafa"
    })).toBe(false);
  });

  it("resolves audited provider aliases without fuzzy or ambiguous matching", () => {
    const aliasArtifact: HistoricalModelArtifact = {
      ...artifact,
      modelState: {
        england: {
          ...artifact.modelState.england,
          teams: {
            ...artifact.modelState.england.teams,
            stevenage: artifact.modelState.england.teams.arsenal,
            inter: artifact.modelState.england.teams.liverpool,
            antwerp: artifact.modelState.england.teams.arsenal,
            "oh leuven": artifact.modelState.england.teams.liverpool,
            "nouakchott king s": artifact.modelState.england.teams.arsenal,
            "asc kedia": artifact.modelState.england.teams.liverpool,
            "difaa el jadida": artifact.modelState.england.teams.arsenal,
            "fus rabat": artifact.modelState.england.teams.liverpool,
            "al karama": artifact.modelState.england.teams.arsenal,
            "al shorta": artifact.modelState.england.teams.liverpool
          }
        }
      }
    };
    const forecast = predictFromHistoricalModel({
      artifact: aliasArtifact,
      competition: "england",
      homeTeam: "Stevenage Borough",
      awayTeam: "Inter Milan"
    });
    expect(forecast.teamHistoryAvailable).toBe(true);
    for (const [homeTeam, awayTeam] of [
      ["Royal Antwerp", "Oud-Heverlee Leuven"],
      ["King Nouakchott", "ASC Kedia"],
      ["DHJ Difaa Hassani Jadidi", "FUS Rabat"],
      ["Al Karamah", "Al Shorta Damascus"]
    ]) {
      const mapped = predictFromHistoricalModel({
        artifact: aliasArtifact, competition: "england", homeTeam, awayTeam
      });
      expect(mapped.teamHistoryAvailable).toBe(true);
    }
  });

  it("rejects an invalid ensemble weight instead of emitting invalid probabilities", () => {
    const invalid: HistoricalModelArtifact = {
      ...artifact,
      summary: { ...artifact.summary, ensembleEloWeight: 1.5 }
    };
    expect(() => predictFromHistoricalModel({
      artifact: invalid, competition: "england", homeTeam: "Arsenal", awayTeam: "Liverpool"
    })).toThrow(RangeError);
  });

  it("rejects unknown competitions and identical teams", () => {
    expect(() => predictFromHistoricalModel({
      artifact, competition: "unknown-league", homeTeam: "A", awayTeam: "B"
    })).toThrow(RangeError);
    expect(() => predictFromHistoricalModel({
      artifact, competition: "england", homeTeam: "Arsenal FC", awayTeam: "Arsenal"
    })).toThrow(RangeError);
  });
});
