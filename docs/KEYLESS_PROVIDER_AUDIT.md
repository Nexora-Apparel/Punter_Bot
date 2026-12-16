# Keyless Football Data Provider Audit

**Decision:** retire 5DollarFootballAPI as the required ingestion dependency. Do not require the owner to obtain, store, rotate, or configure an API credential.

## Candidate: SportScore public REST API

Official documentation:
- Developer portal: https://sportscore.com/developers/
- API reference: https://sportscore.com/developers/api/
- Terms: https://sportscore.com/developers/terms/
- OpenAPI document: https://sportscore.com/developers/openapi.yaml
- Nigeria country hub: https://sportscore.com/football/country/nigeria/
- Nigeria Premier League 2026/27: https://sportscore.com/football/competition/nigeria/nigeria-premier-league/9k82rekhv1zrepz/2026-2027/

### What is documented

- Public `/api/widget/` endpoints are GET/JSON, no API key, CORS open.
- Football endpoints include live/recent matches, match detail, team fixtures, standings, top scorers, player details, brackets and tracker.
- Approximate free-tier allowance: 10,000 requests per 24 hours per IP; edge cache is 60 seconds.
- A visible, crawlable, dofollow `Powered by SportScore` link is required on every page/screen that renders their data, including early-stage commercial projects.
- API responses may be cached and combined with other sources into derived analytics. Raw responses may not be scraped/mirrored/rehosted as a competing feed, and bulk fixture dumps may not be redistributed.
- No SLA or accuracy warranty. SportScore expressly warns that scores and kickoff times can change after publication.

### Public coverage observations (not yet independently accepted)

The public Nigeria hub currently advertises nine competitions, 138 teams and 924 matches in the last 400 days. The Nigeria Premier League 2026/27 page advertises a 570-match season and recent results through 14 December 2026. These are discovery observations only: the advertised season total appears inconsistent with the listed team count and conventional round-robin fixture arithmetic. Some top-scorer metadata on the page also appears inconsistent with the listed competition. Treat this as a material data-quality warning, not as verified match coverage.

### Newly discovered daily fixtures endpoint

The live OpenAPI document also exposes `GET /api/v1/fixtures/`, which is more useful than the widget feed:
- Returns all matches for one UTC calendar day.
- Supports `date=YYYY-MM-DD`, `status=live|finished|upcoming`, `competition=<slug>`, `team=<slug>`, and `limit` up to 200.
- The OpenAPI description explicitly permits anonymous use; an API key only raises the documented rate ceiling to 6,000 requests/minute.
- This endpoint can support exact daily fixture enumeration. For Africa/Lagos dates, query both adjacent UTC dates and filter the normalized kickoff back to the requested Nigeria-local date.
- The endpoint is day-scoped, not a bulk season export. Historical-depth acceptance still requires testing old calendar dates and rate-limit behavior.

### Acceptance gates

1. Run `scripts/verify-keyless-provider.mjs` from GitHub Actions with no secrets.
2. Record exact JSON envelope, field names, status semantics, fixture counts, and endpoint availability.
3. Verify Nigeria competition filtering and the all-fixtures daily endpoint with real responses.
4. Test historical dates, including the previous season, to establish actual accessible depth.
5. Confirm completed-result status and integer score fields before settlement. Never infer full-time from a score alone.
6. Use SportScore only for permitted response caching and derived operational data. Do not build a public raw-data mirror or redistribute bulk fixture dumps.
7. Keep source-level provenance, retrieval timestamps, independent cross-checks, duplicate detection and conflict quarantine.

## Historical training source: OpenFootball

- Repository: https://github.com/openfootball/football.json
- Licence: CC0 1.0 public domain.
- Raw JSON files can be retrieved directly from GitHub without a key.
- The repository has multi-season files and a global/world collection; exact Nigeria and competition coverage must be audited file-by-file.
- Latest-season JSON snapshots are generated daily, but upstream Football.TXT source files are not automatically updated daily. A daily JSON build does not guarantee fresh results.
- Use OpenFootball for historical training only after checking each competition/season's actual result coverage, date range, and team/score completeness. Do not treat scheduled fixtures as results.

## Other candidates

- OpenLigaDB: no-key supplementary source, but community-maintained and selective competition coverage; use only where a competition-specific acceptance check passes.
- Do not use unofficial ESPN endpoints or scrape undocumented endpoints as a foundation.
- Do not use feeds whose terms prohibit commercial use or AI/model training.

## Current engineering status

The old 5DollarFootballAPI adapter remains in the repository for reference but must not be a required runtime dependency. The new diagnostic workflow is read-only, requires no secret and performs no database writes. A successful HTTP response is not equivalent to data-source acceptance, historical coverage, or permission to train on the feed.
