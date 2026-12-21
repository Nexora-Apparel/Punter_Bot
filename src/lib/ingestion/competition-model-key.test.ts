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

  it("maps newly audited historical competitions to their exact trained source keys", () => {
    expect(competitionModelKey("costa-rica-primera-division", "costa-rica")).toBe("costa-rica");
    expect(competitionModelKey("guatemala-liga-nacional", "guatemala")).toBe("guatemala");
    expect(competitionModelKey("english-football-league-cup", "england")).toBe("england-efl-cup");
  });

  it("keeps unsupported youth, women, regional and international cup competitions isolated", () => {
    expect(competitionModelKey("leinster-senior-league", "ireland")).toBe("ireland::leinster-senior-league");
    expect(competitionModelKey("israel-youth-league", "israel")).toBe("israel::israel-youth-league");
    expect(competitionModelKey("malta-womens-division-1", "malta")).toBe("malta::malta-womens-division-1");
    expect(competitionModelKey("premier-league-international-cup", "england")).toBe("england::premier-league-international-cup");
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


  it("maps verified 2026 SportScore senior competitions to existing historical seed states", () => {
    expect(competitionModelKey("algerian-ligue-professionnelle-1", "algeria")).toBe("algeria");
    expect(competitionModelKey("angolan-girabola-league", "angola")).toBe("angola");
    expect(competitionModelKey("botswana-premier-league", "botswana")).toBe("botswana");
    expect(competitionModelKey("brunei-super-league", "brunei")).toBe("brunei-darussalam");
    expect(competitionModelKey("iran-pro-league", "iran")).toBe("iran");
    expect(competitionModelKey("israel-premier-league", "israel")).toBe("israel");
    expect(competitionModelKey("ivory-coast-premier-division", "ivory-coast")).toBe("cote-divoire");
    expect(competitionModelKey("libyan-premier-league", "libya")).toBe("libya");
    expect(competitionModelKey("malaysian-super-league", "malaysia")).toBe("malaysia");
    expect(competitionModelKey("romanian-super-liga", "romania")).toBe("romania");
    expect(competitionModelKey("sudanese-premier-league", "sudan")).toBe("sudan");
    expect(competitionModelKey("turkish-super-league", "turkey")).toBe("turkey");
  });

  it("keeps unsupported youth, women, lower tiers and cups outside top-flight seed states", () => {
    expect(competitionModelKey("algeria-womens-league", "algeria")).toBe("algeria::algeria-womens-league");
    expect(competitionModelKey("alg-u20", "algeria")).toBe("algeria::alg-u20");
    expect(competitionModelKey("algerian-ligue-professionnelle-2", "algeria")).toBe("algeria::algerian-ligue-professionnelle-2");
    expect(competitionModelKey("bahrain-kings-cup", "bahrain")).toBe("bahrain-bahrain-kings-cup");
    expect(competitionModelKey("israel-c-league", "israel")).toBe("israel::israel-c-league");
    expect(competitionModelKey("malaysia-a1-semi-pro-league", "malaysia")).toBe("malaysia::malaysia-a1-semi-pro-league");
  });

  it("maps domestic cup competitions to their isolated trained states", () => {
    expect(competitionModelKey("fa-cup", "england")).toBe("england-fa-cup");
    expect(competitionModelKey("english-fa-cup", "england")).toBe("england-fa-cup");
    expect(competitionModelKey("taca-de-portugal", "portugal")).toBe("portuguese-taca-de-portugal");
    expect(competitionModelKey("knvb-beker", "netherlands")).toBe("netherlands-cup");
    expect(competitionModelKey("swiss-cup", "switzerland")).toBe("swiss-cup");
    expect(competitionModelKey("copa-del-rey", "spain")).toBe("spain-copa-del-rey");
    expect(competitionModelKey("coppa-italia", "italy")).toBe("italy-coppa-italia");
    expect(competitionModelKey("dfb-pokal", "germany")).toBe("germany-dfb-pokal");
    expect(competitionModelKey("iraq-fa-cup", "iraq")).toBe("iraq-iraq-fa-cup");
    expect(competitionModelKey("jordan-cup", "jordan")).toBe("jordan-jordan-cup");
    expect(competitionModelKey("thai-fa-cup", "thailand")).toBe("thailand-thai-fa-cup");
    expect(competitionModelKey("bahrain-kings-cup", "bahrain")).toBe("bahrain-bahrain-kings-cup");
    expect(competitionModelKey("oman-sultan-cup", "oman")).toBe("oman-oman-sultan-cup");
    expect(competitionModelKey("myanmar-cup", "myanmar")).toBe("myanmar-myanmar-cup");
    expect(competitionModelKey("portuguese-cup", "portugal")).toBe("portuguese-taca-de-portugal");
  });

  it("maps audited national top-flight provider aliases to existing historical states", () => {
    expect(competitionModelKey("welsh-premier-league", "wales")).toBe("wales");
    expect(competitionModelKey("yemen-league-division-1", "yemen")).toBe("yemen");
    expect(competitionModelKey("gibraltar-premier-division", "gibraltar")).toBe("gibraltar");
    expect(competitionModelKey("the-botola-pro", "morocco")).toBe("morocco");
    expect(competitionModelKey("ethiopia-premier-league", "ethiopia")).toBe("ethiopia");
    expect(competitionModelKey("mauritania-ligue-1", "mauritania")).toBe("mauritania");
    expect(competitionModelKey("senegal-ligue-1", "senegal")).toBe("senegal");
    expect(competitionModelKey("rwandan-national-league", "rwanda")).toBe("rwanda");
    expect(competitionModelKey("myanmar-league-1", "myanmar")).toBe("myanmar");
    expect(competitionModelKey("trinidad-and-tobago-pro-league", "trinidad-and-tobago")).toBe("trinidad-and-tobago");
    expect(competitionModelKey("azerbaijan-premier-league", "azerbaijan")).toBe("azerbaijan");
    expect(competitionModelKey("cameroon-elite-one", "cameroon")).toBe("cameroon");
    expect(competitionModelKey("indian-super-league", "india")).toBe("india");
    expect(competitionModelKey("indonesian-super-league", "indonesia")).toBe("indonesia");
    expect(competitionModelKey("dr-congo-vodacom-ligue-1", "democratic-republic-of-the-congo")).toBe("congo-dr");
  });

  it("maps audited Oman, Tanzania and Portugal provider slugs to their exact top-flight states", () => {
    expect(competitionModelKey("oman-professional-league", "oman")).toBe("oman");
    expect(competitionModelKey("cypriot-first-division", "cyprus")).toBe("cyprus");
    expect(competitionModelKey("jamaica-premier-league", "jamaica")).toBe("jamaica");
    expect(competitionModelKey("tanzanian-premier-league", "tanzania")).toBe("tanzania");
    expect(competitionModelKey("portuguese-primeria-liga", "portugal")).toBe("portugal");
  });

  it("does not map lower divisions into top-flight states", () => {
    expect(competitionModelKey("ghana-division-1", "ghana")).toBe("ghana::ghana-division-1");
    expect(competitionModelKey("gambia-league-first-division", "gambia")).toBe("gambia::gambia-league-first-division");
    expect(competitionModelKey("qatar-league-2", "qatar")).toBe("qatar::qatar-league-2");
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
