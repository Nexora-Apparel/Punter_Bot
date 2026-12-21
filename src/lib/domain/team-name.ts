/** Shared, deterministic team identity normalization for ingestion, inference and online learning. */
export function normalizeTeamName(value: string): string {
  const normalized = value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(sports club|football club)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
  const parts = normalized.split(" ").filter(Boolean);
  while (parts.length > 0 && ["fc", "afc", "cf", "sc", "ac", "club"].includes(parts[parts.length - 1])) parts.pop();
  const key = parts.join(" ");
  const aliases: Record<string, string> = {
    "enugu rangers international": "rangers international",
    "enugu rangers": "rangers international",
    "wikki tourist": "wikki tourists",
    "shooting stars sports club": "shooting stars",
    "shooting stars 3sc": "shooting stars",
    "royal antwerp": "antwerp",
    "oud heverlee leuven": "oh leuven",
    "stevenage borough": "stevenage",
    "clermont": "clermont foot 63",
    "red star 93": "red star",
    "lorient": "fc lorient",
    "versailles 78": "fc versailles",
    "academica coimbra": "academica de coimbra",
    "avs futebol sad": "avs",
    "inter milan": "inter",
    "al karamah": "al karama",
    "al shorta damascus": "al shorta",
    "dhj difaa hassani jadidi": "difaa el jadida",
    "king nouakchott": "nouakchott king s",
    "rc strasbourg alsace": "rc strasbourg",
    "nantes": "fc nantes",
    "ibri scc": "ibri",
    "montego bay utd": "montego bay united",
    "olympiakos nicosia": "olympiakos nikosia",
    "pafos": "paphos",
    "as armee": "asc armee",
    "as douanes nouakchott": "as douanes",
    "asc snim": "snim",
    "fc tevragh zeina": "tevragh zeine",
    "ham kam": "hamkam",
    "kongsvinger": "kongsvinger il",
    "al muharraq": "muharraq",
    "al ittifaq": "al ittifaq maqaba",
    "fc otelul galati": "otelul galati"
  };
  return aliases[key] ?? key;
}
