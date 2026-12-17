const DIRECT_COMPETITION_KEYS: Record<string, string> = {
  "nigeria-premier-league": "nigeria",
  "nigeria-national-league": "nigeria-national-league",
  "major-league-soccer": "major-league-soccer",
  "uefa-champions-league": "uefa-cl",
  "uefa-europa-league": "uefa-el",
  "uefa-europa-conference-league": "uefa-conf-l",
  "afc-champions-league": "afc-cl",
  "caf-champions-league": "caf-cl",
  "copa-libertadores": "copa-libertadores",
  "copa-sudamericana": "copa-sud"
};

const LEAGUE_KEYS: Record<string, Record<string, string>> = {
  england: {
    "english-premier-league": "england",
    "english-football-league-cup": "england-efl-cup",
    "english-league-cup": "england-efl-cup",
    "efl-cup": "england-efl-cup",
    "premier-league": "england",
    "english-football-league-championship": "england-division-2",
    championship: "england-division-2",
    "english-football-league-one": "england-division-3",
    "league-one": "england-division-3",
    "english-football-league-two": "england-division-4",
    "league-two": "england-division-4",
    "english-national-league": "england-division-5",
    "national-league": "england-division-5"
  },
  germany: {
    "german-bundesliga": "germany",
    bundesliga: "germany",
    "2-bundesliga": "germany-2",
    "2nd-bundesliga": "germany-2"
  },
  spain: {
    "spanish-la-liga": "spain",
    "la-liga": "spain",
    laliga: "spain",
    "spanish-segunda-division": "spain-2",
    "segunda-division": "spain-2"
  },
  france: {
    "french-ligue-1": "france",
    "ligue-1": "france",
    "french-ligue-2": "france-2",
    "ligue-2": "france-2"
  },
  italy: {
    "italian-serie-a": "italy",
    "serie-a": "italy",
    "italian-serie-b": "italy-2",
    "serie-b": "italy-2"
  },
  portugal: {
    "portuguese-primeira-liga": "portugal",
    "primeira-liga": "portugal",
    "liga-portugal": "portugal",
    "portuguese-liga-portugal-2": "portugal-2",
    "liga-portugal-2": "portugal-2"
  },
  netherlands: {
    "dutch-eredivisie": "netherlands",
    eredivisie: "netherlands",
    "dutch-eerste-divisie": "netherlands-2",
    "eerste-divisie": "netherlands-2"
  },
  denmark: {
    "danish-superliga": "denmark",
    superliga: "denmark",
    "danish-1st-division": "denmark-2",
    "1st-division": "denmark-2"
  },
  norway: {
    "norwegian-eliteserien": "norway",
    eliteserien: "norway",
    "norwegian-first-division": "norway-2",
    "first-division": "norway-2"
  },
  sweden: {
    allsvenskan: "sweden",
    superettan: "sweden-2"
  },
  switzerland: {
    "swiss-super-league": "switzerland",
    "super-league": "switzerland",
    "swiss-challenge-league": "switzerland-2",
    "challenge-league": "switzerland-2"
  },
  poland: {
    ekstraklasa: "poland",
    "polish-ekstraklasa": "poland",
    "polish-first-league": "poland-2",
    "i-liga": "poland-2"
  },
  turkey: {
    "turkish-super-lig": "turkey",
    "super-lig": "turkey",
    "turkish-first-league": "turkey-2",
    "1-lig": "turkey-2"
  },
  "costa-rica": {
    "costa-rica-primera-division": "costa-rica",
    "primera-division": "costa-rica"
  },
  guatemala: {
    "guatemala-liga-nacional": "guatemala",
    "liga-nacional": "guatemala"
  },
  israel: {
    "israeli-premier-league": "israel",
    "premier-league": "israel",
    "liga-leumit": "israel-2"
  },
  "czech-republic": {
    "czech-first-league": "czech-republic",
    "first-league": "czech-republic",
    "czech-national-football-league": "czech-republic-2"
  },
  ireland: {
    "league-of-ireland-premier-division": "ireland",
    "premier-division": "ireland",
    "league-of-ireland-first-division": "ireland-republic",
    "first-division": "ireland-republic"
  },
  argentina: {
    "argentine-primera-division": "argentina",
    "liga-profesional": "argentina",
    "primera-division": "argentina"
  },
  brazil: {
    "brazilian-serie-a": "brazil",
    brasileirao: "brazil",
    "serie-a": "brazil"
  },
  mexico: {
    "mexican-liga-mx": "mexico",
    "liga-mx": "mexico"
  },
  japan: {
    "japanese-j1-league": "japan",
    "j1-league": "japan"
  },
  australia: {
    "australian-a-league": "australia",
    "a-league": "australia"
  },
  "south-africa": {
    "south-african-premier-division": "south-africa",
    "premier-soccer-league": "south-africa"
  },
  ghana: {
    "ghana-premier-league": "ghana"
  },
  "saudi-arabia": {
    "saudi-pro-league": "saudi-arabia",
    "saudi-professional-league": "saudi-arabia"
  },
  scotland: {
    "scottish-premiership": "scotland",
    premiership: "scotland"
  },
  belgium: {
    "belgian-pro-league": "belgium",
    "jupiler-pro-league": "belgium"
  },
  austria: {
    "austrian-bundesliga": "austria",
    bundesliga: "austria"
  },
  greece: {
    "greek-super-league": "greece",
    "super-league-1": "greece"
  },
  romania: {
    "romanian-liga-i": "romania",
    "liga-i": "romania"
  },
  croatia: {
    "croatian-first-football-league": "croatia",
    "hnl-prva-liga": "croatia"
  },
  serbia: {
    "serbian-superliga": "serbia",
    "superliga": "serbia"
  },
  ukraine: {
    "ukrainian-premier-league": "ukraine",
    "premier-league": "ukraine"
  },
  egypt: {
    "egyptian-premier-league": "egypt"
  },
  morocco: {
    "botola-pro": "morocco",
    "botola-pro-1": "morocco"
  },
  kenya: {
    "kenyan-premier-league": "kenya"
  },
  uganda: {
    "uganda-premier-league": "uganda"
  },
  cameroon: {
    "elite-one": "cameroon",
    "elite-1": "cameroon"
  }
};

function normalizeSlug(value: string): string {
  return value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function competitionModelKey(competitionSlug: string, countrySlug?: string): string {
  const slug = normalizeSlug(competitionSlug);
  const direct = DIRECT_COMPETITION_KEYS[slug];
  if (direct) return direct;
  const country = countrySlug ? normalizeSlug(countrySlug) : "";
  const leagueKey = country ? LEAGUE_KEYS[country]?.[slug] : undefined;
  if (leagueKey) return leagueKey;
  return [country || "unknown", slug].join("::");
}
