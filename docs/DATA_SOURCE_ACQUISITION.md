# PUNTER AI — Historical Data Acquisition Plan

## Objective

Build the broadest reliable historical archive that can be assembled at $0, then train and validate the first prediction models immediately. Source selection is driven by usable coverage, result quality, updateability, and terms compatible with PUNTER AI's intended use.

## Source order and admission policy

### Tier A — unrestricted/public-domain result backfill

- **OpenFootball / football.db** — CC0/public-domain match fixtures and results. Use the regional repositories rather than a single narrow league feed: world (including Nigeria, Egypt, Morocco and Algeria), Europe, South America, football.json, World Cup, and other competition repositories. Dataset updates are volunteer-maintained, so record retrieval timestamps and do not assume completeness or freshness. Source: https://github.com/openfootball
- **footballcsv** — public-domain/CC0 league-result CSV collections. Use only repositories whose individual dataset metadata confirms CC0/public-domain status. Source index: https://github.com/footballcsv
- **International football results dataset** — use the public dataset for national-team history only after recording the exact dataset version and metadata/terms associated with the downloaded release.

### Tier B — openly licensed large historical datasets

- **World Football Database historical results subset** — 114,654 results across 57 competitions, 1888-89 to 2025-26; CC BY 4.0. Import the subset with row-level upstream provenance and preserve attribution in product documentation and any required redistribution notices. It deliberately excludes upstream records that do not meet its licensing filter. Dataset: https://huggingface.co/datasets/mattcrawford/world-football-match-results ; DOI: https://doi.org/10.5281/zenodo.24420784
- **schochastics/football-data** — reports 1,237,935 results across 207 top-tier domestic leagues and 20 international tournaments (1888-2023), under Open Data Commons Attribution License (ODC-By). It is a high-value candidate for historical breadth, but its database-level attribution obligations must be preserved and the release's provenance/schema must be inspected before production import. Source: https://github.com/schochastics/football-data
- **StatsBomb Open Data** — event-level data for selected competitions/seasons. Use as a feature-enrichment source, not a substitute for broad results coverage; preserve its attribution and usage conditions. Source: https://github.com/statsbomb/open-data
- **Wyscout Pappalardo research dataset** — CC BY 4.0 event data for selected historical competitions. Optional feature enrichment; preserve paper/dataset attribution. Source: https://github.com/koenvo/football-data

### Tier C — free APIs for fixture discovery and prospective updates

- **5DollarFootballAPI Community** — free community access, subject to actual account plan and country/competition coverage verification. Use for fixtures/results updates and its documented historical range where accessible. Never assume Nigeria coverage until the account catalogue proves it.
- **football-data.org Free** — free coverage of 12 listed competitions, delayed scores/schedules, and 10 calls/minute. Useful as a corroborating and prospective fixture/results source, not a broad historical backfill. Confirm exact endpoints and historical depth before enabling. Sources: https://www.football-data.org/coverage and https://www.football-data.org/pricing
- Other $0 sources may be added after a repeatable acceptance check. No paid plans or paid dataset subscriptions.

## Explicit exclusions

- Do not use a dataset whose terms expressly prohibit the intended model-training or commercial/publication use.
- Do not treat web visibility, free download, or a public GitHub repository as proof that every upstream record is unrestricted.
- Do not use Football-Data.co.uk-derived bulk data for training until its applicable terms are confirmed to permit that use.
- Do not ingest scraped pages in a way that bypasses authentication, paywalls, access controls, or technical restrictions.
- Do not redistribute raw provider feeds as a competing data service. PUNTER's product is its own predictions and derived analysis.

## Multi-source quality control

For each source/release, persist:
- source code, dataset title/version, retrieval date, source URL, declared licence/terms URL, attribution text, and source file hash;
- competition and season, earliest/latest event date, fixture/result counts, missing-score count, duplicate count, rejected count, and unresolved identity count;
- schema/mapping version and source-specific status semantics.

Cross-source reconciliation:
1. Normalize team and competition aliases without discarding original names.
2. Match likely duplicates using competition, season, team identity, kickoff date/time and home/away orientation.
3. Accept corroborating identical scores as added provenance.
4. Quarantine conflicting scores; never select the latest row blindly.
5. Treat neutral venues, extra time, penalties, abandoned/awarded matches and date-only timestamps explicitly.
6. Keep training data restricted to validated completed matches with unambiguous scores.

## Model feature priority

1. Historical full-time goals and competition identity: mandatory baseline.
2. Home/away splits, rolling form, opponent-adjusted attack/defence and recency decay.
3. Elo and competition-level scoring priors.
4. Event-level xG, shots, possession and chance-quality features only where coverage is sufficiently complete and definitions are comparable.
5. Market odds are not labels and are not mandatory. If used as a benchmark feature, store separately and ensure timestamp is pre-kickoff.

## Launch gate

Start with the widest high-quality result archive available. Do not block the first model on event-level data. Enable advanced features only where the coverage matrix shows adequate completeness. The first model must be trained from historical results before any new-match warm-up period; new results then update the archive and enter controlled chronological retraining.
