# PUNTER AI — Architecture Foundation

**Status:** Monolithic application, private-authentication gate, keyless SportScore adapter, ingestion service, result-conflict quarantine, and daily prediction pipeline are implemented on `foundation/application-skeleton`. Preview deployment, branch-mapping verification, and live ingestion tests are the next gates.

## 1. System boundaries

PUNTER AI is a private web application. It has no Telegram dependency and must not share runtime, credentials, databases, or prediction logic with VELTRIX projects.

Logical layers:

1. **Presentation** — private, responsive dashboard.
2. **Application API** — authenticated operations for fixtures, predictions, imports, results, and reporting.
3. **Ingestion adapters** — one adapter per external source and one CSV importer.
4. **Normalization and quality** — canonical team/competition identities, timezone normalization, duplicate detection, source reconciliation, validation.
5. **Persistence** — PostgreSQL archive with source provenance and immutable prediction snapshots.
6. **Statistics** — team form, home/away splits, competition baselines, strength estimates.
7. **Prediction engine** — independent probability model and market derivation.
8. **Evaluation and settlement** — chronological backtesting, calibration, outcome settlement, performance metrics.
9. **Operations** — scheduled collection, retry policy, audit logs, health checks, and backup/restore procedures.

External providers must never be called directly by the prediction model. The model consumes normalized, persisted data.

## 2. Provider strategy and $0 constraint

### Primary keyless source
SportScore public REST API.

- No API key, registration, or account activation is required for the documented anonymous daily fixtures endpoint.
- `GET /api/v1/fixtures/` returns one UTC calendar day's matches and supports date, competition, team, and status filters, with a maximum of 200 records per response.
- The adapter uses sequential requests, bounded 429 retries, explicit timezone validation, strict finished-score parsing, and truncation warnings.
- The provider requires visible "Powered by SportScore" attribution where its data is used. The dashboard now includes the linked attribution.
- NPFL acceptance sample: 8/8 results on 13 December 2026, 2/2 results on 14 December 2026, and 7/7 fixtures on 20 December 2026 matched the official NPFL page after two explicit team aliases. A 9/9 NPFL results sample on 28 December 2025 matched the OpenFootball CC0 archive.
- These are targeted acceptance samples, not proof of complete global coverage or a full 12-month archive. Competitions must be enabled for forecasts only after their identity mapping, history, and quality are verified.

### Historical sources
- OpenFootball/football.db CC0 data provides the historical baseline; the reconciled archive and model-state seed are already available.
- Other sources remain subject to their own licence, attribution, coverage, and data-quality gates.
- 5DollarFootballAPI and its API-key workflow have been retired from the active architecture. PUNTER AI does not require a user-obtained API key.

### Secondary sources
Candidate free sources may be added only after checking:
- Explicit permission and applicable license/terms.
- Competition and season coverage.
- Update cadence and historical depth.
- API limits and stability.
- Field definitions, timezone conventions, and data quality.

A source is not accepted merely because it has a free endpoint or downloadable data.

### Resilience
- Provider adapters are replaceable.
- Persist every accepted source observation with provider, retrieval time, source update time when available, and external identifier.
- Preserve raw source payloads where terms permit.
- Reconcile conflicting records explicitly; persist disagreements in `result_conflicts` and never silently overwrite a confirmed result.
- A day response at the 200-record ceiling is marked potentially incomplete; it cannot be treated as a complete competition slate.
- CSV import is a controlled fallback with validation and an import audit trail.
- No paid tier, trial that later bills, or paid infrastructure dependency is permitted.

## 3. Canonical data model

Initial PostgreSQL entities:

- `sources` — provider identity, terms/attribution notes, enabled state.
- `ingestion_runs` — run status, timestamps, counts, errors, and source.
- `source_records` — source identifiers, retrieval metadata, raw payload or permitted payload reference, normalized record link.
- `competitions` — canonical competition identity and country.
- `competition_seasons` — season identifiers and coverage windows.
- `teams` — canonical team identity.
- `team_aliases` — source-specific names/IDs mapped to canonical teams.
- `fixtures` — kickoff, competition/season, home/away teams, status.
- `match_results` — final score, status, confirmation provenance.
- `result_conflicts` — immutable candidate score conflicts; existing confirmed scores are never silently overwritten.
- `team_match_statistics` — only fields actually supplied by verified sources or computed internally; each field carries provenance.
- `predictions` — fixture, market, selection probabilities, model version, generated/published timestamps, input snapshot reference.
- `prediction_outcomes` — settlement state and result.
- `model_versions` — model configuration, code revision, training cutoff, validation summary.
- `imports` — CSV import metadata, validation errors, accepted/rejected counts.

Use stable internal IDs and unique constraints for source identities. Store timestamps in UTC and render them in the user's local timezone (WAT by default). Preserve source timestamps separately from ingestion timestamps.

## 4. Ingestion and reconciliation lifecycle

1. Schedule or manually initiate a source pull.
2. Record an ingestion run before requesting data.
3. Fetch only documented endpoints and respect provider quotas.
4. Validate response shape, status, timestamps, IDs, and required fields.
5. Normalize competition, season, team, fixture, and result identities.
6. Match source records to canonical entities using stable IDs first; aliases are controlled mappings, not fuzzy auto-merges.
7. Detect duplicates and conflicting fixture/result observations.
8. Persist accepted records and provenance transactionally.
9. Quarantine ambiguous or invalid records for review.
10. Record counts, errors, and completion state.

A failed source must not erase previously stored records. Retries must be bounded, back off, and remain within free request limits.

## 5. Prediction model boundary

Initial candidate: attack/defence strength with competition scoring baselines and a Poisson scoreline matrix.

Potential inputs, only where sufficiently available:
- Historical goals for and against.
- Home/away splits.
- Competition scoring rates and home advantage.
- Opponent strength.
- Recency-weighted form with shrinkage for small samples.

Derived markets:
- 1X2.
- BTTS Yes/No.
- Over/Under 1.5 goals.
- Over/Under 2.5 goals.

The model must not:
- Copy a provider's forecast probabilities.
- Invent missing statistics.
- Treat unavailable xG, lineups, injuries, or odds as known.
- Force a prediction for every fixture.
- Train or evaluate with information occurring after the prediction timestamp.

Every published prediction stores the model version, data cutoff, probability vector, and reproducible input snapshot/reference.

## 6. Publication and evaluation gates

Do not publish a forecast when:
- Fixture identity, kickoff, or status is uncertain.
- Required team/competition history is insufficient.
- Source conflicts are unresolved.
- Inputs are stale or fail validation.
- Model output is invalid or uncalibrated for the target market.

Evaluate chronologically with strict prevention of future-data leakage. Report sample size and uncertainty alongside hit rate. Track Brier score, log loss, calibration, market-specific performance, and dated prospective results. Do not label a strategy profitable without a sufficiently large, independently evaluated sample and reliable odds/outcome records.

Predictions are immutable after publication. Corrections are represented by explicit superseding records, never by silently rewriting historical forecasts.

## 7. Security and privacy

- Keep the dashboard private and require authentication.
- Store database credentials and cron signing secrets only in encrypted environment variables. The active SportScore ingestion path requires no API key.
- Neon Auth email/password sign-up is disabled. Access is restricted to a single configured owner email; that email must be supplied before dashboard access is enabled.
- Never commit secrets, tokens, personal data, or production database URLs.
- Use least-privilege credentials and redact secrets from logs.
- Validate and limit CSV uploads.
- Maintain backups and test restoration before relying on the archive.

## 8. Initial delivery sequence

1. Repository documentation and architecture baseline.
2. Technology/runtime selection and minimal application skeleton.
3. Database schema and migrations.
4. Source adapter interface and CSV import contract.
5. Primary provider contract tests and free-tier coverage audit.
6. Ingestion, normalization, provenance, and reconciliation.
7. Historical archive and data-quality reporting.
8. Statistical feature generation.
9. Independent prediction engine and unit tests.
10. Walk-forward validation and calibration.
11. Private dashboard, prediction history, and settlement.
12. Scheduled operations, monitoring, backup, and release checks.

## 9. Current verification boundaries

Verified:
- Keyless SportScore endpoint access and strict adapter mapping.
- Targeted NPFL results/fixtures cross-checks against the official league page and OpenFootball CC0.
- Production and Preview Neon branches both have the result-conflict migration applied.
- Private Neon Auth is configured on both branches with sign-up disabled.
- Daily ingestion and prediction-generation code is implemented and covered by CI as it completes.

Not yet verified:
- Complete global competition coverage and historical depth for every league.
- Vercel Preview runtime mapping to the isolated Preview Neon branch.
- A live end-to-end fixture/result import and daily prediction generation.
- Owner account creation; the owner email allowlist is intentionally unset.
- Production deployment and cron execution.
- Prospective prediction accuracy. The historical baseline remains below the 80% overall aspiration; market-specific quality gates must remain in force.


## 10. Stage 2 implementation decisions

### Application runtime
- Next.js 16.4 with React 19.3 and TypeScript on Node.js 22.
- Keep the initial application, API routes, ingestion orchestration, and independent probability engine in one TypeScript codebase.
- Use a separate domain module for prediction calculations. It must not import UI, database, or provider-specific modules.
- This replaces the earlier tentative Python-engine proposal. A second always-on runtime would add deployment and operations complexity without improving the initial Poisson/scoreline calculations. The single-runtime design is better aligned with the strict $0 requirement.
- PostgreSQL access uses Drizzle ORM and the `postgres` driver.
- SQL migrations are versioned in `drizzle/` and applied transactionally by `scripts/migrate.mjs`.

### Hosting candidates and verified plan constraints
- **Vercel Hobby** is a $0 deployment candidate for this private, personal, non-commercial application. Vercel describes Hobby as intended for personal use and restricts it to non-commercial use. It includes a free monthly resource allowance; excess usage is not an automatic paid overage on Hobby. See [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) and [Vercel limits](https://vercel.com/docs/limits).
- **Neon Free** is the PostgreSQL candidate. The installed Vercel Neon integration reports the Free plan, no payment method required, 1 GB storage per project, up to 100 projects, and 100 compute-unit hours per project. Neon documents 5 GB public network transfer per project and scale-to-zero after inactivity. See [Neon Free plan limits](https://github.com/neondatabase/website/blob/main/content/faqs/free-plan-limits-and-quotas.md).
- These are free-plan constraints, not a promise of unlimited uptime or capacity. The system must handle database suspension, cold starts, quota exhaustion, and backups.
- No custom domain purchase is required. Use the provider's free deployment hostname if deployment is approved.

### Current provisioning status
- A read-only Vercel account inspection found the Neon marketplace integration installed on the Free plan, with no payment method required and no PUNTER project provisioned.
- Direct Neon project creation was rejected because the connected Neon organization is managed by Vercel. The database must be provisioned through the Vercel-managed Neon integration or an authorized dashboard flow. No database was created and no credentials were generated.
- The Vercel team's current billing entitlement has not yet been verified; do not create a deployment project until its $0 status is confirmed.
- Repository search currently reports the GitHub repository as public. Keep all credentials and personal/private match data out of Git. Do not expose an application deployment until authentication and access controls exist.

### Scaffolded implementation
- Next.js app shell and responsive dashboard placeholder.
- `/api/health` endpoint that reports database configuration/connectivity without exposing credentials.
- Drizzle PostgreSQL schema for sources, competitions, aliases, teams, fixtures, source records, provenance links, results, ingestion runs, model versions, predictions, settlements, and imports.
- Initial SQL migration and transactional migration runner.
- Provider-neutral fixture/result contracts.
- Poisson scoreline matrix and derived 1X2, BTTS, and totals probabilities.
- Unit tests for zero-rate behavior, invalid inputs, normalized scoreline matrices, and complementary market probabilities.
- GitHub Actions workflow for lint, typecheck, unit tests, and production build.

### Verification boundary
- GitHub file writes succeeded, but the local environment could not resolve `github.com`; dependency installation and local build/test execution were therefore not possible in this session.
- CI must pass before the scaffold is considered build-verified.
- The probability functions are mathematical primitives only. They are not a trained, calibrated, validated match prediction model and must not be published as forecasts.


## 11. 5DollarFootballAPI integration baseline

Community Access is the selected $0 target plan. The current provider documentation states: top five European leagues plus one selected country's top flight and, where priced, second division; Bet365 markets; 12 months of results/odds history; 300 requests/hour with a 20 requests/minute ceiling; annual renewal; no payment card. Private/internal use does not require attribution, while public display requires a linked credit. Raw feed resale/redistribution is prohibited.

The adapter uses:
- `GET /status` to confirm the actual plan and usage.
- `GET /leagues?include=seasons` to discover the competitions actually available to the key.
- `GET /leagues?country=NG&include=seasons` to verify Nigeria coverage.
- `GET /fixtures` for date windows of no more than 24 hours.
- `GET /leagues/{id}/fixtures` for historical league fixtures and season-based retrieval.

The adapter handles Bearer authentication, pagination, UTC normalization, provider error codes, 429 retry metadata, rate-limit headers, and provider fixture/result mapping. It does not embed credentials.

**Nigeria coverage remains unverified.** The Community plan page says a chosen country pack includes its top flight and, where priced, second division, but the provider's data-quality page labels Nigeria Premier League as Pro. PUNTER AI must verify the actual Community account response before treating Nigerian competitions as accessible. See `docs/PROVIDER_ACCEPTANCE.md`.

The provider adapter is not yet connected to a key. No live API request, competition audit, or production ingestion has been performed.


## 12. Superseding requirement — historical-first launch and continuous learning

This section supersedes any interpretation of the earlier delivery sequence that would require waiting for 15–21 newly played matches before launch. The canonical detailed strategy is `docs/PREDICTION_AND_LEARNING_STRATEGY.md`.

### Historical-first initialization
- Backfill verified historical fixtures and results from accepted APIs and openly licensed/public-domain datasets before generating the first forecasts.
- Build a competition/season coverage matrix and preserve each source's license, provenance, source IDs, and retrieval timestamp.
- The 5DollarFootballAPI Community plan currently advertises 12 months of history; the standard Free plan advertises 3 months. Historical league fixtures are retrieved from the league-fixtures endpoint, not by attempting to pull an unbounded range from the 24-hour fixtures endpoint.
- Add OpenFootball/football.db and the CC BY 4.0 World Football Database dataset as historical backfill candidates, subject to per-competition completeness and license/attribution checks. Do not use datasets whose terms prohibit the intended model-training use.
- Do not wait for new matches to create an initial dataset. No arbitrary 15/21-match new-data gate is allowed.
- Use competition-level priors and shrinkage for teams with limited history; disclose reduced confidence or abstain if the actual information remains inadequate.

### Initial model portfolio and markets
- Model A: Dixon-Coles adjusted Poisson scoreline model for goal distributions and derived markets.
- Model B: time-ordered Elo model for an independent 1X2 probability estimate.
- Model C: regularized market-specific feature model, enabled only when the historical sample supports stable chronological validation.
- Ensemble weights and calibration are market-specific and learned only from chronological out-of-fold predictions.
- Initial supported markets: 1X2; BTTS Yes/No; Over/Under 1.5, 2.5, and 3.5 goals.
- Do not claim all three models are trained or accurate until implementation and walk-forward evaluation are complete.

### Continuous post-match learning
- Store each forecast immutably before kickoff, with probability distributions, model versions, feature snapshot, and strict data cutoff.
- Settle only after a verified finished result.
- Update Elo and recency-weighted team strength statistics after every accepted result.
- Log model errors and calibration residuals. Use bounded updates, regularization, rolling chronological evaluation, and champion/challenger promotion; never blindly change parameters after a single loss.
- Never use a result in the model state for a prediction whose kickoff preceded that result. Never rewrite historical predictions.

### Accuracy and release gates
- Approximately 80% is an aspiration to measure, not a guarantee or a target that can be honestly promised for all markets. Report hit rate with denominator/uncertainty, Brier score, log loss, calibration, and coverage separately by market and competition.
- Use walk-forward backtesting, untouched chronological holdout, and prospective monitoring. Compare against simple baselines.
- A high hit rate alone does not prove calibration or betting value. Never hide abstentions or change old forecasts to inflate the score.

### Delivery timebox
- Target a three-calendar-day initial usable private MVP. Prioritize historical import, two robust baseline models, market probabilities, immutable settlement/learning ledger, walk-forward evaluation, and private access.
- The timebox is not permission to skip security, licensing, data validation, tests, or to claim unverified accuracy. External account activation and hosting/database provisioning may remain blockers.


## 11. Neutral model and strict daily slate

- The prediction engine must not assign manual preference based on home/away label, club reputation, competition popularity, or identity.
- Elo's baseline is symmetric: equal ratings produce equal home/away win probabilities and the default fixed home advantage is zero. Updates are result-driven and zero-sum.
- Poisson starting priors are equal across venues; later venue-specific differences are estimated from data with shrinkage, not hard-coded assumptions.
- The daily publication window is the current Africa/Lagos calendar date only. Fixtures after local midnight belong to the next day's slate and cannot appear early.
- Daily fixture target is 21; hard maximum is 25. A short real-world fixture list remains short and is reported as such. Do not pad with future dates, duplicate fixtures, or low-quality invented events.
- When capping a large slate, distribute selection across competitions before selecting additional fixtures from any one competition. This rotation is independent of predicted winner and team identity.
- Fixture count is not a promise of 21 publishable selections. Market-level confidence gates and data quality remain mandatory.
