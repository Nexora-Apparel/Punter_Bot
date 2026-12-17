import { describe, expect, it } from "vitest";
import { competitionModelKey } from "./competition-model-key";

describe("SportScore competition to historical model key", () => {
  it("maps verified Nigeria competitions without collapsing cups into the NPFL model", () => {
    expect(competitionModelKey("nigeria-premier-league", "nigeria")).toBe("nigeria");
    expect(competitionModelKey("nigeria-national-league", "nigeria")).toBe("nigeria-national-league");
    expect(competitionModelKey("federation-cup", "nigeria")).toBe("nigeria::federation-cup");
  });

  it("maps English tiers to their separate historical model states", () => {
    expect(competitionModelKey("english-premier-league", "england")).toBe("england");
    expect(competitionModelKey("english-football-league-championship", "england")).toBe("england-division-2");
    expect(competitionModelKey("english-football-league-one", "england")).toBe("england-division-3");
    expect(competitionModelKey("english-football-league-two", "england")).toBe("england-division-4");
  });

  it("maps second divisions to distinct states instead of mixing them with top flights", () => {
    expect(competitionModelKey("2-bundesliga", "germany")).toBe("germany-2");
    expect(competitionModelKey("serie-b", "italy")).toBe("italy-2");
    expect(competitionModelKey("ligue-2", "france")).toBe("france-2");
    expect(competitionModelKey("eerste-divisie", "netherlands")).toBe("netherlands-2");
  });

  it("maps additional verified top-flight league slugs to their country model states", () => {
    expect(competitionModelKey("argentine-primera-division", "argentina")).toBe("argentina");
    expect(competitionModelKey("brazilian-serie-a", "brazil")).toBe("brazil");
    expect(competitionModelKey("liga-mx", "mexico")).toBe("mexico");
    expect(competitionModelKey("australian-a-league", "australia")).toBe("australia");
    expect(competitionModelKey("saudi-pro-league", "saudi-arabia")).toBe("saudi-arabia");
    expect(competitionModelKey("ghana-premier-league", "ghana")).toBe("ghana");
  });

  it("refuses to pretend an unknown cup or league has a trained country model", () => {
    expect(competitionModelKey("national-cup", "england")).toBe("england::national-cup");
    expect(competitionModelKey("unmapped-league", "unknownland")).toBe("unknownland::unmapped-league");
  });

  it("maps continental competitions through explicit trained keys", () => {
    expect(competitionModelKey("uefa-champions-league", "international")).toBe("uefa-cl");
    expect(competitionModelKey("afc-champions-league", "international")).toBe("afc-cl");
  });
});
