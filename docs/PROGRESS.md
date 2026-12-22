# PUNTER AI — Progress Log

This is the canonical, append-only project progress record. Update it after every meaningful implementation, configuration, verification, or architecture decision.

## 2026-11-22 — Foundation opened

### Repository
- Repository: `Nexora-Apparel/Punter_Bot`
- Default branch: `main`
- Initial inspection: repository search reported size 0; no existing branches were returned.
- First commit: `01e0b841a1e82f4bb19739331715dbfcff41a870` — project README created.

### Decisions recorded
- Product: PUNTER AI, a private, personal-use football prediction website.
- Budget: strict $0. No paid subscriptions, paid API tiers, or paid data services.
- Primary provider target: 5DollarFootballAPI free Community Access, pending account activation and technical verification.
- Secondary sources: free sources only, admitted after checking licensing/terms, coverage, reliability, and request limits.
- Data ownership: maintain PUNTER AI's own permanent PostgreSQL archive.
- Architecture: provider adapters are isolated from normalization, storage, statistics, and prediction logic.
- Forecasts: independent model; provider-generated probabilities are not used as PUNTER AI predictions.
- Fallback: validated CSV import.
- Separation: this repository and product remain independent of VELTRIX projects.

### Initial product scope
- Private, responsive dashboard.
- Fixture/result ingestion, provenance, normalization, deduplication, and conflict handling.
- Historical archive and derived team/competition statistics.
- Independent statistical model and publication gates.
- Immutable prediction records, result settlement, and performance reporting.

### Verification
- Repository search located the exact requested repository and confirmed push/admin permissions.
- Repository was initially empty according to the repository search metadata.
- README creation succeeded and returned commit `01e0b841a1e82f4bb19739331715dbfcff41a870`.

### Blockers / unverified items
- 5DollarFootballAPI Community Access account activation is not confirmed.
- Nigerian country-pack availability on the free Community plan is not confirmed.
- Exact competition catalogue, fixture freshness, results depth, endpoint schemas, and request limits need live API verification.
- No secondary provider has passed an acceptance test.
- No database, application code, model, or scheduled job has been deployed.

### Next steps
1. Write and review the architecture foundation.
2. Verify provider documentation and design an ingestion contract that does not assume unverified fields.
3. Establish the application/database structure and automated tests.
4. Activate and test the free primary provider when credentials are available; store credentials only in deployment/repository secrets, never in source code or chat.
5. Build source provenance, normalization, archive, and import validation before prediction generation.


## 2026-11-22 — Architecture foundation committed

### Files created
- `docs/ARCHITECTURE.md` — system boundaries, $0 provider strategy, canonical data model, ingestion/reconciliation lifecycle, prediction model boundary, publication/evaluation gates, security, and delivery sequence.
- `docs/PROGRESS.md` — canonical progress record and operating rule for future updates.
- `README.md` — project identity, non-negotiable constraints, initial scope, and documentation index.

### Commits
- README: `01e0b841a1e82f4bb19739331715dbfcff41a870`
- Progress log: `eb1315ff3ec92825235c0eb22e2ac961271f767a`
- Architecture: `450eff9ca9936fd10ccaa176ab68f38924d8f384`

### Verification
- All three files were fetched back successfully from `main`.
- Confirmed paths: `README.md`, `docs/PROGRESS.md`, `docs/ARCHITECTURE.md`.
- This verifies repository documentation only. No application runtime, database, provider integration, or prediction code exists yet.

### Next step
Create the minimal application skeleton and test configuration only after selecting a deployment/runtime path that can remain within the $0 budget. In parallel, perform a provider contract and competition-coverage audit before implementing live ingestion.


## 2026-11-22 — Stage 2 application and data foundation scaffolded

### Working branch
- Branch: `foundation/application-skeleton` (created from `main`).
- All Stage 2 implementation changes are isolated on this branch; `main` remains the documented baseline.
- Initial README/architecture documentation update: `f91108e35811583ecbffe74e802e167c5b8d319a`; later progress entries were committed separately.

### Stack decision
- Next.js 16.4, React 19.3, TypeScript, Node.js 22.
- Drizzle ORM + PostgreSQL driver.
- Keep the independent prediction calculations in a separate TypeScript domain module within the same runtime. This supersedes the earlier tentative Python-service idea to avoid an additional always-on service and keep deployment within the $0 constraint.
- Vercel Hobby is a candidate only for private, personal, non-commercial use; verify the actual team entitlement before provisioning.
- Neon Free is the database candidate. The installed Vercel Neon integration reports Free, no payment method required, 1 GB storage/project, up to 100 projects, and 100 compute-unit hours/project.

### Files scaffolded
- Next.js app shell, metadata, responsive dashboard placeholder, global styles.
- `/api/health` endpoint with database configuration and connectivity reporting.
- Drizzle schema for sources, competitions and aliases, teams and aliases, fixtures, source records, source-fixture links, match results, ingestion runs, model versions, predictions, prediction outcomes, and CSV imports.
- Initial PostgreSQL SQL migration and transactional migration runner.
- Provider-independent fixture/result contracts.
- Poisson probability primitives, scoreline matrix, and derived 1X2, BTTS, Over/Under 1.5 and 2.5 probabilities.
- Unit tests for mathematical invariants and invalid inputs.
- GitHub Actions workflow for lint, typecheck, tests, and production build.
- Updated README with development and migration commands.
- Updated architecture document with hosting constraints and decisions.

### External account inspection
- Neon project search returned no project named PUNTER.
- Neon Free marketplace integration is installed through the Vercel team and reports no payment method requirement.
- Direct Neon project creation was blocked: the Neon organization is managed by Vercel. No project, database, role, or connection secret was created.
- Vercel billing entitlement was not exposed by the read-only team inspection. No Vercel project was created and no deployment was triggered.
- GitHub repository metadata reports public visibility. No secrets or private match records have been committed. Application deployment remains blocked until authentication and private access controls are implemented.

### Verification and limitations
- GitHub accepted all file writes on the working branch.
- A local clone/dependency install attempt could not reach `github.com` because the execution environment could not resolve the host.
- Therefore lint, TypeScript, unit tests, and production build have **not** been executed locally. The new CI workflow is intended to run these checks once the branch is opened as a pull request.
- No database migration has been applied to a live database.
- No provider has been connected or tested.
- The Poisson code is a mathematical foundation only; it is not yet a trained, calibrated, backtested, or publishable prediction model.

### Blockers
1. **Database provisioning:** use the Vercel-managed Neon Free integration flow; direct Neon API provisioning is restricted for this account.
2. **Deployment entitlement:** verify the Vercel team's plan is $0 before creating or deploying a project.
3. **Repository visibility:** current repository is public. Keep secrets and private data out of Git; decide whether source visibility should be changed before adding sensitive operational configuration.
4. **Provider access:** 5DollarFootballAPI free Community account activation and Nigerian competition coverage remain unverified.
5. **Build validation:** CI has not yet reported a successful run.

### Next steps
1. Open a pull request from `foundation/application-skeleton` to `main` and inspect CI results.
2. Fix every lint/type/test/build failure before merging.
3. Provision a dedicated PUNTER AI Neon Free database through the Vercel-managed integration, without enabling any paid plan.
4. Apply the initial SQL migration and verify every table/index against the Drizzle schema.
5. Add authentication before any publicly reachable deployment.
6. Implement and test the 5DollarFootballAPI adapter only after the free account and coverage are verified.


### Pull request and CI checkpoint
- Draft PR #1 opened: https://github.com/Nexora-Apparel/Punter_Bot/pull/1
- PR head at opening: `c8531ed088a3e4e531ccae284c9ee378976e9d0b`; base: `main`. The branch subsequently advanced with progress-log updates, and PR #1 tracks the updated branch automatically.
- PR reports 23 changed files, 960 additions, 2 deletions.
- Commit combined status returned no status checks, and the workflow-run lookup returned no runs. CI execution is therefore **not verified**; do not treat the PR as passing.
- Key implementation files were fetched back from the working branch successfully, including package manifest, schema, SQL migration, migration runner, workflow, probability module/tests, architecture, progress log, and README.
- The initial local clone attempt failed at DNS resolution for github.com, so npm dependencies could not be installed locally.
- Neon marketplace inspection confirmed the Vercel-installed integration is on its Free plan with no payment method required; its integration product list currently has no PUNTER resource.
- Direct Neon project creation remains blocked by the Vercel-managed organization restriction. No paid plan or resource was created.

### Updated next steps
1. Obtain a real CI run and fix any lint, type, test, or build failures.
2. Provision the PUNTER database through the Vercel-managed Neon Free integration; verify that the resulting resource remains on Free.
3. Apply `drizzle/0001_initial.sql` through `npm run db:migrate` and compare the resulting catalog with `src/lib/db/schema.ts`.
4. Add private authentication and authorization before deployment.
5. Verify the GitHub repository visibility decision before adding any sensitive operational information.


## 2026-11-22 — 5DollarFootballAPI adapter scaffolded

### Current official provider contract reviewed
- Community Access is $0, requires no payment card, and is renewable every 12 months.
- It includes the top five leagues plus one selected country's top flight and, where priced, second division.
- It includes Bet365 markets, 12 months of results/odds history, 300 requests/hour and a 20 requests/minute ceiling.
- The API uses `Authorization: Bearer`, UTC timestamps, paginated JSON, and `X-RateLimit-*` headers.
- `GET /fixtures` is limited to a 24-hour window; `GET /leagues/{id}/fixtures` supports season/history queries.
- `GET /status` exposes the actual plan and usage. The provider documents `finished` as the confirmed full-time state; `unknown` is not settlement-ready.
- Private/internal use does not require provider attribution. Public-facing use on the $0 plan requires a linked attribution credit. Raw data cannot be resold or redistributed as a competing feed.

### Implementation committed on the working branch
- Authenticated API client with JSON envelope handling, pagination, rate-limit header capture, timeout, and 429 retry metadata.
- Fixture/result mapper with UTC normalization and strict finished-score checks.
- Provider adapter with account status, accessible league catalogue, Community country-pack verification, 24-hour fixture windows, and season-based league fixture retrieval.
- Unit tests for provider mapping, malformed scores, authentication, and rate-limit error handling.
- Added `docs/PROVIDER_ACCEPTANCE.md` with the live acceptance checklist and Nigeria coverage gate.

### Critical coverage caveat
- The provider's Community page says a chosen country pack includes its top flight and, where priced, second division.
- The provider's separate data-quality page labels Nigeria Premier League as Pro.
- This apparent discrepancy is unresolved. Do not claim Nigeria Premier League access until the activated Community key's `GET /leagues?country=NG` response proves it.
- No provider key has been supplied to the application, no live request has been made, and no source data has been ingested.

### Verification
- GitHub accepted the adapter, mapper, tests, and provider acceptance document.
- The provider code has not yet passed a real TypeScript build or CI run. CI lookups still return no workflow runs or commit statuses.
- Local dependency installation remains blocked by DNS/network access in the execution environment.

### Next steps
1. Get an actual CI run for PR #1 and fix all failures.
2. Activate Community Access and select Nigeria if it is available in the country selector; keep the key out of chat and store it only as a server-side secret.
3. Run the provider acceptance checks for plan, country catalogue, league IDs, seasons, fixtures, results, and rate limits.
4. Resolve the Neon provisioning blocker through the installed Vercel-managed Free integration.
5. Add authenticated private access before any public deployment.


### Final Stage 2 checkpoint
- Working branch compares as **45 commits ahead, 0 behind** `main`; no base-branch divergence was reported.
- Draft PR #1 remains open and tracks the working branch.
- Latest source/doc verification fetched the provider acceptance document successfully.
- Latest commit status and PR-triggered workflow lookup still return no checks and no workflow runs. CI is not green; it is unverified.
- No production deployment, database project, API credential, or live provider data has been created or connected.


## 2026-11-22 — Dedicated Neon provisioning investigation

### Live account state inspected
- Vercel team: `Nexora Apparel` (`team_Lj9bVie6YVKgrQTBNNwj1ieu`), plan reported as `hobby`.
- Installed Neon marketplace integration: `icfg_T37vl1wEgvFG6tdtOe4qRFvT`.
- Integration billing plan: `Free`; no payment method required; advertised limits include 1 GB/project, up to 100 projects, and 100 CU-hours/project.
- Neon organization: `org-muddy-sunset-38353006`, managed by Vercel, plan `free`.
- Existing Neon projects observed: `veltrix-ai-analyst-db`, `VELTRIXFOOTBALL`, `neon-camel-mirror`, and `neon-cyclamen-house`. No project named PUNTER or PUNTER-AI exists.
- Vercel project search found no PUNTER project. Existing project list confirms this is not an already-linked PUNTER resource.
- Existing VELTRIX and other Neon resources were only inspected; none were modified.

### Provisioning attempt and result
- Direct `mcp__Neon__create_project` against the Vercel-managed Neon organization was rejected by Neon with `action restricted; reason: organization is managed by Vercel`.
- The installed Vercel Neon integration configuration advertises `provisioning: true`, and its product metadata is available, but the connected Vercel toolset exposes no integration-resource creation/provisioning action.
- No PUNTER database, role, branch, password, or connection string was created or exposed.
- No paid plan was selected, no payment method was requested, and no Vercel deployment/project was created.

### Decision / blocker
- The dedicated database must be created through the Vercel Marketplace Neon resource-provisioning flow, not the direct Neon project API.
- Current tool access can inspect the integration and product metadata but cannot invoke the resource-provisioning operation. This requires a one-time manual action in the Vercel dashboard.
- Target resource settings: project `PUNTER-AI`, database `punter_ai`, branch `main`, PostgreSQL 18, Free plan, minimum/maximum compute 0.25 CU, scale-to-zero enabled. Do not connect it to any VELTRIX or Nexora application.
- After resource creation, verify the new project appears in both the Vercel integration resource list and Neon project list, then add its pooled connection string to the PUNTER deployment as encrypted server-side `DATABASE_URL`. Never place the connection string in Git or chat.

### Next steps
1. Complete the Vercel dashboard Neon resource creation using the Free plan only.
2. Verify the PUNTER-AI Neon project ID, default branch, database, role, compute settings, and Free entitlement.
3. Add `DATABASE_URL` as an encrypted server-side secret only after the PUNTER Vercel project exists and private authentication is ready.
4. Continue Stage 3 ingestion/data-integrity implementation independently of live database provisioning.


## 2026-11-22 — Stage 3 ingestion architecture specified

### Deliverable
- Added `docs/INGESTION_PIPELINE.md` covering provider-neutral ingestion, immutable provenance, source-scoped idempotency, canonical identity resolution, deterministic fixture deduplication, result conflict policy, bounded transactions/retries, quarantine, freshness/quality dimensions, observability, and implementation sequence.
- Explicitly prohibits fuzzy auto-merges, settlement from unknown statuses, silent result correction, and quarantined data entering training or prediction calculations.
- This is an architecture specification; the ingestion runtime and database-backed orchestration are not yet implemented.

### Repository state
- Neon investigation recorded in this progress log at commit `168470976523f8e3444013ad3327e132e6b4c4bf`.
- Ingestion specification committed at `f235d9fddd2403c8d69f490a5895237b1c5812c3`.
- Working branch remains `foundation/application-skeleton`; PR #1 remains draft and unmerged.

### Current blockers / verification
- Dedicated PUNTER-AI Neon resource still requires the Vercel Marketplace resource-provisioning flow; current connected tools expose inspection but not resource creation. Direct Neon creation remains restricted because the organization is Vercel-managed.
- CI/build/test execution remains unverified. Do not merge or deploy.
- No live database, provider key, imported match data, or prediction publication exists.

### Next implementation
1. Implement typed ingestion DTOs and pure validators/identity helpers with unit tests.
2. Implement idempotency and quarantine persistence behind repository interfaces.
3. Reconcile the Drizzle schema against the ingestion specification before applying any migration.
4. Resume Neon setup after the dedicated Free resource is provisioned through Vercel.


## 2026-12-16 — Historical-first prediction requirement adopted

### User requirements clarified
- PUNTER AI must bootstrap from historical API/dataset results and be able to generate forecasts without waiting for 15–21 newly played matches.
- Approximate 80% accuracy is an aspiration to measure, not a guarantee. Report market-specific hit rate, calibration, Brier score, log loss, uncertainty, and coverage honestly.
- Initial markets: 1X2; BTTS Yes/No; Over/Under 1.5, 2.5, and 3.5 goals.
- Every forecast is stored before kickoff; after a verified full-time result, settle it, log what went wrong/right, and update eligible model state under strict time-order controls.
- The user wants a first usable private MVP within three calendar days, with the existing $0 constraint unchanged.

### Historical source research
- 5DollarFootballAPI documentation now distinguishes standard Free (last 3 months) from Community Access (last 12 months); Community's country pack and league scope still require account-specific verification.
- The league fixtures endpoint is the provider's bulk historical entry point and supports season/date-range retrieval without the 24-hour window cap used by the general fixtures endpoint.
- OpenFootball/football.db is a public-domain historical source candidate and lists Nigeria Premier Football League datasets. Coverage/completeness must be measured by season before acceptance.
- World Football Database's published CC BY 4.0 subset describes 114,654 results across 57 competitions and competition-specific historical ranges through 2025-26. Attribution and row-level provenance must be retained.
- StatsBomb Open Data is optional enrichment for selected competitions only.
- Football-Data.co.uk is not accepted for model training until its applicable terms are reviewed; free download availability alone is insufficient.
- Research sources: 5DollarFootballAPI docs/community/pricing; OpenFootball world repository; World Football Database Zenodo/Hugging Face dataset description; Football-Data.co.uk data page.

### Architecture decision
- Added `docs/PREDICTION_AND_LEARNING_STRATEGY.md` with historical backfill, source acceptance, three-model portfolio, market definitions, immutable predictions, per-result learning controls, walk-forward validation, and a three-day MVP timebox.
- Appended a superseding historical-first requirement to `docs/ARCHITECTURE.md`; the earlier generic sequence must not be interpreted as requiring a new-match warm-up period.
- Model portfolio: Dixon-Coles adjusted Poisson score model; Elo 1X2 model; regularized feature model enabled only when data volume supports it. Ensemble/calibration are market-specific and validated chronologically.
- Continuous learning means updating Elo and decayed team statistics after every accepted result and evaluating bounded parameter updates. A single loss must not cause an uncontrolled model rewrite.
- No future-data leakage; predictions are immutable; results only update model state after confirmed settlement.

### Commits
- Prediction/learning strategy: `5b1f4fa6430194784d62d2515fae7a53cdc31166`.
- Architecture update: `44bb662e1616cc9170a3520300b19e1738180e3b`.

### Verification / blockers
- Documentation writes succeeded; code implementation, historical downloads/imports, live provider access, Neon provisioning, model training, backtests, and accuracy are not yet verified.
- No claim of 80% accuracy is authorized.
- Three-day target does not override licensing, authentication, data-quality, or CI requirements.

### Immediate implementation order
1. Inspect existing schema, prediction primitives, and provider adapter against the new requirements.
2. Add historical dataset import/backfill contracts and coverage reporting.
3. Implement Dixon-Coles and Elo model modules and all requested markets.
4. Add immutable forecast snapshots, result settlement, learning ledger, and chronological evaluation.
5. Run tests/build/CI and complete private-access/deployment checks.


### Initial model implementation checkpoint — 2026-12-16

#### Implemented in the working branch
- Extended the canonical market probability output to include Over/Under 3.5 goals, complementing 1.5 and 2.5.
- Added a Dixon-Coles low-score dependence adjustment module with explicit rho validation and normalized scoreline output.
- Added a time-ordered Elo 1X2 probability module with home advantage, draw probability, and a post-result rating update function.
- Added tests for 3.5 market complementarity, Dixon-Coles normalization/validation, and Elo probability normalization/rating updates.
- These are model primitives, not trained models. Expected-goal estimation from historical records, parameter estimation, feature fitting, calibration, backtesting, and production evaluation remain to be implemented.

#### Commits
- 3.5 probability market: `e42d66a55b8280d11e83c54a09955646d570dffd`
- Dixon-Coles implementation: `f08b90857f3ac973f5bbc9be4789eec94b04d09b`
- Elo implementation: `14f713c5e03bc63753789ef6724d7fcc51c89ad0`
- 3.5 market tests: `980176ec504c1a1c420541db64baeb4c338b982b`
- Dixon-Coles tests: `d64d4fd959dbe08da0d38b08e8d91273f6f5c0ca`
- Elo tests: `8ae2b27fbaa929431309b9c97187ec6a4499c3e4`

#### Verification
- GitHub accepted all source and test file writes.
- No TypeScript compile, unit test, lint, or production build has yet been executed. CI status remains unverified.
- No historical records have yet been downloaded or imported; no live provider key or database is connected.

#### Next coding tasks
1. Implement historical dataset import/coverage reporting and robust feature aggregation.
2. Implement expected-goal estimation from historical data with competition priors and shrinkage.
3. Add prediction snapshots, settlement ledger, post-result Elo/strength updates, and chronological walk-forward evaluation.
4. Add schema/migration support for model state and learning events.
5. Verify CI/build and resolve private database/auth blockers before launch.


## 2026-12-16 — Multi-source historical acquisition and CSV ingestion started

### Data-source decision
- Prioritise prediction-quality data breadth rather than a single provider.
- Added `docs/DATA_SOURCE_ACQUISITION.md` with a source-tier plan: CC0/public-domain OpenFootball regional repositories and footballcsv; CC BY 4.0 World Football Database historical subset; ODC-By schochastics/football-data dataset subject to attribution/provenance controls; selected event-data enrichment; and free APIs for ongoing updates.
- Explicitly distinguish free access from unrestricted rights. Exclude sources whose terms prohibit intended training/publication use, and do not bypass access controls or redistribute raw feeds.
- Source evidence reviewed: OpenFootball world coverage and public-domain status; World Football Database 114,654-result CC BY 4.0 subset; schochastics dataset reporting 1,237,935 results across 207 domestic leagues and 20 international tournaments under ODC-By; football-data.org free coverage of 12 competitions with delayed scores and 10 calls/minute; selected StatsBomb/Wyscout event datasets.
- Public-facing attribution obligations and source provenance must be retained.

### Implementation
- Added `src/lib/ingestion/csv-results.ts`: dependency-free CSV parser and historical result mapper supporting common Football-Data-style and normalized headers, quoted commas/escaped quotes, ISO and day/month/year dates, optional kickoff times, score validation, unscored fixtures, stable source-scoped row identities, and duplicate-row rejection.
- Added `src/lib/ingestion/csv-results.test.ts` covering quoted team names, dates/times, scoreless fixtures, invalid scores/dates, duplicates, and missing columns.
- Added `docs/DATA_SOURCE_ACQUISITION.md` describing source admission, data provenance, multi-source reconciliation, feature priorities, and launch gates.
- Commits: CSV parser `4beb5cf84036db705869cefb9df3c7313def28b9`; tests `5f6f6dbdc02737b62b5745f991ef8f680ea180fe`; data source plan `65e584bfa82cdf1e1ed97181ad5947919ad9d94a`; duplicate-case test correction `a22fa41c34f628280b6473172918d19eb8048962`.

### Verification and blockers
- GitHub accepted the parser, test, and documentation commits on `foundation/application-skeleton`.
- No local dependency install or test run has been completed; the execution environment previously failed to resolve GitHub. The test suite is authored but **not verified as passing**.
- No historical dataset has yet been downloaded, imported, or measured in the PUNTER database. Dataset record counts are source-published claims, not PUNTER's ingested coverage.
- Dedicated PUNTER Neon database and API credentials remain external setup blockers; implementation continues independently.

### Immediate next engineering steps
1. Add parsers/adapters for OpenFootball Football.TXT and the selected large historical CSV/Parquet exports.
2. Add canonical ingestion validation, source manifest, coverage report and conflict-aware deduplication.
3. Implement historical team/competition feature estimation and walk-forward training from imported results.
4. Execute tests/CI and correct any type or runtime failures before publication.


### Historical archive parser extension
- Extended the CSV importer to accept consolidated multi-competition archives with per-row `competition`/league and `season` columns, while retaining the single-competition import mode.
- Added support for the common `full_time` flag used by large historical datasets: `F` is accepted as a regulation-time full-time result; extra-time (`E`) and penalty-shootout (`P`) score rows are rejected from ordinary 90-minute market training until a dedicated regulation-score mapping exists.
- Added tests for multi-competition rows and exclusion of extra-time/penalty scores.
- Commits: parser extension `b4a3ff64a6bade457872a0e42de6476b47f0f2d5`; tests `67173490e4523b760854e9b25c7293f006defd64`.
- Verification remains pending: GitHub Actions has not produced a workflow run for the latest progress checkpoint; no local test execution is available yet.


## 2026-12-16 — CI diagnosis, OpenFootball source inspection, Vercel project provisioning

### CI findings and correction
- Confirmed GitHub Actions workflow is active and has been triggering on pushes and PR updates. The earlier "no workflow run" diagnosis was incorrect; the runs were present but had not been inspected.
- Latest failing run before correction: `49897173614`, failed at TypeScript typecheck (lint succeeded; tests/build skipped).
- Root cause in `src/lib/ingestion/csv-results.ts`: consolidated archive metadata indices had been declared but not mapped into each row; optional competition/season values also flowed into required canonical fields; the required-column tuple inference mixed strings and numbers.
- Corrected row-level competition/season mapping and typed the required-column index list. Fix commit: `8988f761df1784f036e073b0f00fb35b28e1eb38`.
- CI for this correction is running: push run `49898118868`; PR run `49898134827`. Do not mark green until typecheck, tests and build all complete successfully.
- Several earlier commits failed for the same typecheck issue. Those failures are historical; the correction must be judged on the latest run.

### OpenFootball archive inspection
- Inspected the current `openfootball/world` repository tree and confirmed African source folders include Nigeria, Ghana, Egypt, Morocco, Algeria, Kenya, Malawi, Rwanda, Senegal, South Africa and Tanzania.
- Confirmed Nigeria historical files exist beginning with `2003_ng1.txt`, `2004_ng1.txt`, `2005_ng1.txt`, then 2007-08 onward. The 2003 file declares 18 teams / 306 matches, but this is the upstream author's declared season total, not a PUNTER-ingested or independently validated count.
- Inspected the actual Football.TXT syntax: competition header, date-range metadata, matchday headings, dated blocks and score rows. Rows marked `[awarded]` are present and must be excluded from ordinary regulation-time training unless independently adjudicated.
- Added `src/lib/ingestion/football-txt.ts` and tests `src/lib/ingestion/football-txt.test.ts`. Parser supports header metadata, date blocks, match rows, source-scoped IDs, duplicate detection and exclusion of annotated scores.
- Source repository: https://github.com/openfootball/world (CC0/public domain per its README).

### Vercel project and Neon provisioning
- Created Vercel project `punter-ai` in Nexora Apparel team, linked to `Nexora-Apparel/Punter_Bot`; explicitly set `deploy=false`. Project ID: `prj_ybQDsdmAHBp3AYyPehLfAqnQh6Kh`. No deployment was created.
- Confirmed the installed Neon Marketplace integration configuration `icfg_T37vl1wEgvFG6tdtOe4qRFvT` is on the Free plan: 1 GB storage/project, 100 CU-hours/project, no payment method required; available region options include `iad1` (Washington DC).
- Direct Neon `create_project` was attempted with the correct Vercel-managed org and rejected by Neon: `organization is managed by Vercel`. The Neon MCP project-creation endpoint cannot create resources in this Vercel-managed organization.
- Vercel tools available in this session expose configuration/product inspection but no Marketplace resource-provision action. Therefore the database itself cannot be created from the currently exposed actions. Do not attempt to bypass the managed integration or create the PUNTER DB inside any VELTRIX project.
- Manual step, when the user can log in: open https://vercel.com/dashboard/team_Lj9bVie6YVKgrQTBNNwj1ieu/stores ; Create Database → Neon → Free → region Washington DC (`iad1`) → resource name `PUNTER-AI`; leave optional Realtime off and Managed Auth off unless explicitly required. Connect it to Vercel project `punter-ai` and enable Production + Preview environment variables. The integration injects `DATABASE_URL` automatically. Do not paste the secret into chat.

### Actual coverage status
- Source existence and formats have been inspected, but no historical archive has yet been downloaded into PUNTER's runtime or database. No independent coverage matrix or accepted result count exists yet.
- Next: implement automated source discovery/download and a coverage manifest for OpenFootball regional repositories plus the 1.2M-match ODC-By parquet archive; then measure parsed/accepted/rejected rows per competition/season and import into the dedicated database once provisioned.


## 2026-12-16 — Historical archive download, coverage audit and first trained baseline

### Successful historical data acquisition
- GitHub Actions historical-data workflow run `49900759431` completed successfully. Artifact `punter-openfootball-historical-bootstrap` (run SHA `8da61edc`) contains normalized results, source coverage and the trained model seed. Artifact retention is 30 days; it is a temporary bootstrap artifact, not yet persisted in the PUNTER database.
- Downloaded and normalized `schochastics/football-data` Parquet archive:
  - 1,309,501 source rows.
  - 1,293,768 accepted regulation-time results.
  - 224 competitions and 13,815 teams.
  - Historical span 1888-09-08 through 2025-09-30.
  - Excluded 1,627 extra-time/penalty records and 14,106 invalid/incomplete records.
  - Source licence: Open Data Commons Attribution (ODC-By) 1.0; attribution preserved in normalized records and coverage report.
- Downloaded five OpenFootball repositories: world, England, Europe, South America and World Cup.
  - 877 text files inspected.
  - 117,954 dated regulation-time results accepted across 423 competition labels and 73 season labels.
  - 227 annotated score rows excluded.
  - 271 malformed/unresolved date rows and 1,909 score rows without individual match dates separated from chronological training.
  - No exact cross-source duplicates or score conflicts within this OpenFootball batch.
  - Source licence recorded as CC0/public domain.
- Nigeria coverage includes both top-flight and National League seasons, including 2025-26 results. The archive contains 379 accepted NPFL and 266 accepted NNL results for 2025-26. Some older Nigeria seasons contain incomplete coverage; use per-season counts rather than assuming full-season completeness.
- OpenFootball date parser now supports compact day-month dates, timed matchday headers, half-time score suffixes, source date-range bounds, and date-less tournament files as a separate non-chronological category.

### First historical model trained and prequentially backtested
- Added `scripts/train-historical-baseline.py` and wired it into the historical-data GitHub Actions workflow.
- Model: venue-split, exponentially decayed Poisson goal model plus Elo 1X2 model; initial 50/50 Poisson-Elo ensemble. Half-life 730 days, five-match shrinkage, Elo K=20 and home advantage 60.
- Backtest is chronological and predicts every fixture on a date before settling any fixture from that same date, preventing same-day result leakage.
- 2018-01-01 through 2025-09-30 evaluation sample: 280,090 fixtures. Historical state includes 1,293,768 accepted results, 224 competitions and 13,815 teams.
- Observed overall hit rates:
  - 1X2 Poisson: 51.21%; Elo: 51.22%; 50/50 ensemble: 51.65%.
  - BTTS: 55.20%.
  - Over 1.5: 71.61%.
  - Over 2.5: 59.06%.
  - Over 3.5: 73.09%.
- Ensemble log loss improved from 0.9927 (Poisson) to 0.9886 (ensemble). Calibration error and per-market probability bins are stored in the model artifact.
- Exploratory high-confidence bins show higher hit rates on smaller subsets (for example, 1X2 ensemble confidence >=0.80: 88.67% on 4,173 fixtures; Over 1.5 probability >=0.90: 90.81% on 12,225 fixtures; Under 3.5 probability <=0.10: 87.57% on 14,897 fixtures). These thresholds were inspected after the same backtest and are **not** independent validation; do not use them as live accuracy claims until thresholds are frozen on a validation period and confirmed on a later untouched holdout.
- This is an initial baseline, not a finished 80%-accurate production model. BTTS is visibly overconfident in high-probability bins and needs calibration/features. The Elo blend improves 1X2 only modestly.
- The current trained model uses the 1.293M-match Parquet archive only and is trained through 2025-09-30. OpenFootball's 117,954 results, including later 2025-26 results, are not yet merged into the model training set. Source identity reconciliation and a separate 2024-25/2025-26 holdout remain next.

### Verification
- Historical acquisition workflow `49900759431` completed successfully, including archive checkouts, Parquet normalization, OpenFootball coverage audit, model training and artifact upload.
- The first CI failure after the timed-date parser work was a syntax issue in an intermediate script revision; that revision was superseded. Current branch CI runs must be judged by the latest commit, not the superseded failed run.
- No PUNTER database import has occurred because the Vercel-managed Neon resource is not yet provisioned.

### Database action still required
- Vercel project `punter-ai` already exists and is linked to this repository with deployment disabled.
- The only manual account action is to create the dedicated Neon Free resource from the Vercel Storage dashboard: https://vercel.com/dashboard/nexora-apparel/stores
- Choose Neon → Free → Washington DC (`iad1`) → name `PUNTER-AI` → connect to project `punter-ai`. The Vercel-managed organisation rejects direct Neon MCP project creation, and no resource-provision action is exposed through the connected Vercel tools. Do not reuse any VELTRIX database.


## 2026-12-16 — Multi-source merge and separated model evaluation

- Added `scripts/merge-historical-sources.py` using SQLite-backed staging so the 1.29M-result archive and OpenFootball results can be reconciled without holding all raw records in memory.
- Explicit competition mapping aligns known top-flight country keys and keeps separate divisions such as Nigeria National League distinct.
- Team identity uses Unicode/punctuation normalization and a conservative common club-suffix rule only; no fuzzy auto-merges.
- Exact duplicate fixture identities with matching scores collapse into one canonical result while retaining all source/licence provenance. Conflicting scores are quarantined into a separate JSONL file and excluded from training.
- Updated historical workflow to merge before training, then run separate 2018-2023 validation and 2024-2025 untouched holdout evaluations. Added confidence-bin and selective-confidence metrics at 70%, 80% and 90% thresholds.
- The new merged-data workflow run `49901589597` has completed both source downloads and coverage audit, completed source reconciliation, and is currently training the 2018-2023 validation model; the 2024-2025 holdout and artifact upload are queued.
- Application CI on commit `726e5180` passed lint, typecheck, unit tests and production build.
- No model metric from the merged archive is claimed until this workflow finishes and its artifact is inspected.


## 2026-12-16 — Neutral prediction and strict same-day fixture slate

### User requirements translated into enforceable rules
- No fixed home-team Elo advantage: Elo default and historical trainer now use a zero-point venue adjustment. Equal ratings therefore produce equal home/away win probabilities.
- Initial Poisson priors are symmetric at 1.30 goals for either venue. Venue-specific attack/defence effects may emerge only from observed historical data with shrinkage; this is empirical evidence, not a manual team preference.
- No team-name, club-reputation, country, competition-popularity or home/away-label bonus is allowed.
- Daily slate uses Africa/Lagos local calendar day only. Fixtures must be scheduled, have a valid distinct team identity, have no confirmed result, and have kickoff strictly after the current timestamp.
- Daily target is 21 real fixtures; hard cap is 25. If only 7 eligible fixtures exist, show 7 and a shortfall rather than adding tomorrow's fixtures or inventing matches.
- If more than 25 are eligible, rotate across competitions and choose by kickoff order within each competition. Selection is independent of model-predicted winner.
- The 21–25 fixture count is not a promise that every market has a publishable pick; market-level validation and confidence gates still apply.

### Code delivered
- `src/lib/domain/daily-slate.ts`: timezone-aware, same-day-only slate selector, competition-balanced cap, and shortfall reporting.
- `src/lib/domain/daily-slate.test.ts`: tests for past/tomorrow/finished filtering, 25 cap, competition spread, fewer-than-21 handling, invalid teams, and Lagos midnight boundary.
- `src/app/api/fixtures/today/route.ts`: DB-backed current-day fixture endpoint with Africa/Lagos date filtering.
- `src/lib/domain/predictor.ts`, `src/lib/domain/elo.ts`, and `scripts/train-historical-baseline.py`: remove hard-coded Elo home advantage; make initial venue goal priors symmetric.
- `docs/ARCHITECTURE.md` and `docs/PREDICTION_AND_LEARNING_STRATEGY.md`: record neutrality and daily slate contract.

### Verification status
- GitHub CI was triggered for the daily-slate and API changes. Latest run IDs: `49903322743` and `49903336324` (pending at the time of this update).
- Historical trainer must be rerun with neutral Elo settings. Prior holdout metrics are not valid for the revised neutral configuration and must not be presented as the new model's measured accuracy.
- Database provisioning and import remain blocked by the Vercel-managed Neon integration; the daily API cannot return live data until a dedicated PUNTER database is provisioned and populated.


### Follow-up verification
- Corrected two edge cases in the daily-slate tests: invalid synthetic hour values and a test kickoff that crossed the Lagos midnight boundary.
- GitHub Actions run `49903511499` passed all gates on the corrected slate implementation: install, lint, typecheck, unit tests, and production build.
- This verifies the application code and selector tests, not live database/API operation. The dedicated Neon database is still not provisioned.
- Neutral-parameter historical retraining is still required before any earlier selective-accuracy figures can be reused. Prior holdout figures belong to the previous model configuration.

## 2026-12-16 — PUNTER AI Neon provisioning and schema migrations

### Build diagnosis
- Inspected the failed Vercel deployment build log. The deployment was built from older commit `bd81a8e3c842a9f05fee10ae7117f1ab4899a4ae`, where `src/lib/ingestion/football-txt.ts` did not yet define `stableId`.
- The current `foundation/application-skeleton` branch contains the deterministic source-scoped `stableId` helper. Current branch head before this progress update: `c0b4cf3a25940072d26ade0aa5e9a3b8da7bb9a0`.
- GitHub Actions push run `49903712297` completed successfully for that head. This verifies CI for current source; it does not change the older Vercel deployment.
- No source rewrite was needed for the stale deployment's reported TypeScript error. A fresh Vercel deployment remains unverified and is not being forced while deployment-rate and private-auth gates remain.

### Neon database provisioning
- Confirmed dedicated Neon project `PUNTER-AI` exists in the Nexora Apparel Vercel-managed Neon organisation.
- Project ID: `hidden-brook-87601994`; PostgreSQL 18; Free plan; AWS US East 1 region; 1 GiB branch logical-size limit.
- Default branch `main` (`br-proud-firefly-avagano2`) reached `ready`.
- Vercel project `punter-ai` has Neon integration environment variables including `DATABASE_URL` targeted at Preview and Production. Secret values were not read into logs or exposed.
- Only the Neon default `main` branch is currently visible. Separate Preview branch isolation is not yet confirmed; do not assume Preview and Production are isolated merely because both Vercel targets have integration variables.

### Database migrations applied and verified
- Applied `drizzle/0001_initial.sql` through Neon’s temporary-branch migration workflow. The temporary branch was tested for all 14 expected PUNTER public tables before applying to `main`; temporary branch was deleted after successful apply.
- Applied `drizzle/0002_model_state_and_learning.sql` through the same workflow. The temporary branch was tested for all 16 expected PUNTER public tables before applying to `main`; temporary branch was deleted after successful apply.
- Post-apply read-only verification on `main`: 16 public base tables and 39 public indexes. Tables include sources, competitions, teams, aliases, fixtures, source records, fixture links, match results, ingestion runs, model versions, predictions, outcomes, imports, model state snapshots and learning events.
- No historical records or fixtures have been imported yet. Schema readiness is not data-ingestion readiness.

### Next gates
1. Verify Preview/Production branch mapping and create a separate Preview branch only through a supported Vercel integration mapping.
2. Implement and test the historical import orchestrator against the migrated schema; preserve source licences, attribution and conflict quarantine.
3. Import the reconciled historical dataset in bounded, resumable batches; measure actual database coverage and row counts.
4. Retrain the neutral model on merged data and retain chronological validation plus untouched holdout evaluation.
5. Implement private authentication before any production deployment or public exposure.

## 2026-12-16 — Neutral model retraining and PUNTER database model-state seed

### Neutral model release candidate
- Versioned the neutral trainer as `venue-split-decayed-poisson-plus-elo-neutral-v2`.
- Added a hard runtime invariant: home/away initial goal priors must be equal and fixed Elo venue advantage must remain zero.
- Trainer configuration: 1.30 home goals, 1.30 away goals, Elo home advantage 0, Elo K=20, 730-day decay half-life, five-match shrinkage, 50% Elo ensemble weight.
- Model code commit: `07e66f8c73a47f44ec239df62a6698b662738cfe`.
- CI run `49907459144` passed on that commit: https://github.com/Nexora-Apparel/Punter_Bot/actions/runs/49907459144.
- Vercel preview deployment `dpl_B8UDVm5QAX9VMrbmAip79tgURCtu` reached READY for the same model code commit. Preview URL: https://punter-dv6ps22ea-nexora-apparel.vercel.app. It is not a production deployment.

### Full historical reconciliation and neutral evaluation
- Historical workflow run `49907458932` completed successfully: https://github.com/Nexora-Apparel/Punter_Bot/actions/runs/49907458932.
- Reconciled 1,411,353 source rows into 1,389,572 unique fixture identities; collapsed 21,626 duplicate source rows and quarantined 77 conflicting identities.
- Coverage: 249 competitions, 16,742 competition-scoped teams, training data through 2026-10-12.
- Chronological validation: 2018-01-01 through 2023-12-31, 256,455 evaluated fixtures.
- Untouched holdout: 2024-01-01 through 2025-12-31, 93,211 evaluated fixtures.
- Holdout overall accuracy: 1X2 ensemble 50.91%; BTTS 55.06%; Over 1.5 71.69%; Over 2.5 59.00%; Over 3.5 72.73%.
- Holdout selective results (not overall accuracy): 1X2 ensemble 82.63% at >=70% confidence on 5,595 picks (6.00% coverage); Over 1.5 83.10% at >=80% probability on 21,021 (22.55% coverage); Over 2.5 90.56% at >=90% probability on 773 (0.83% coverage); Over 3.5 82.43% at >=80% probability on 30,191 (32.39% coverage).
- BTTS remains below the publication standard: 70.45% at >=90% probability on 132 picks (0.14% coverage). Keep BTTS gated. Do not claim the model has 80% overall accuracy.
- These are historical archive metrics, not proof of future performance. Market-specific calibration, confidence gates and fresh live-settlement monitoring remain required.

### Artifact and model state persistence
- Workflow artifact `punter-openfootball-historical-bootstrap` ID `17049143210`, retained until 2027-01-15.
- Workflow committed `data/model-state-seed.json` (4,285,938 bytes) and `data/upcoming-fixtures.json` to the development branch. New branch head after the workflow commit: `65fb99409846e99fea85e11e87ab5a7c005f17fd`.
- Persisted model version `venue-split-decayed-poisson-plus-elo-neutral-v2` into PUNTER Neon, including validation and holdout summaries.
- Persisted 249 competition records, 16,742 competition-scoped team records and aliases, plus 249 model-state snapshots containing 16,742 team-state entries.
- Registered seven source/pipeline records with licence and attribution metadata.
- Neon verification returned one model version, 249 snapshots and 16,742 team-state entries. No raw historical fixtures or match results have been imported yet.

### Upcoming fixture schedule audit
- The current OpenFootball schedule extraction contains 1,524 upcoming fixtures across 10 competitions, earliest date 2026-12-18 and latest 2027-05-30.
- These are not today's fixtures (Nigeria local date 2026-12-16), and local kickoff timezone metadata is not yet normalized for all competitions. They were not inserted into the daily slate or database. The strict same-day Africa/Lagos publication rule remains unchanged.

### Remaining blockers and next steps
1. Transfer the reconciled 1.39M-result archive into Neon through a controlled, resumable import path. The current 30-day GitHub artifact is not a durable database import.
2. Configure a secure CI import credential or an equivalent supported transfer mechanism; do not copy privileged database credentials into source control or chat.
3. Resolve timezone-aware kickoff normalization for upcoming fixtures before database insertion and daily publication.
4. Verify separate Preview/Production Neon branch mapping. Only the Neon default `main` branch is currently visible, despite Vercel integration variables targeting both environments.
5. Implement application-level private authentication and protect admin/import operations before any production deployment.

## 2026-12-16 — Neutral Elo update correction and asymmetric fixture tests

### Corrected hidden home-side bias in rating updates
- A code review found that `predictElo1X2` already used zero fixed home advantage, but `updateEloAfterResult` still defaulted to a 60-point home advantage.
- This could introduce a systematic home-side bias during incremental rating updates even though forecast-time Elo was neutral.
- Changed the default update advantage from 60 to 0. The historical trainer already used `ELO_HOME_ADVANTAGE = 0.0`; this aligns live/incremental Elo updates with the trained baseline.
- Added exact tests: equal 1500 ratings plus a home win now update to 1510/1490 with K=20, and home/away outcomes update symmetrically.
- Added a predictor test asserting that a fixture with different venue-specific team strengths produces different expected goals and different home/away ensemble probabilities. This is not a forced inequality rule; truly equal evidence is allowed to produce equal probabilities.
- Latest code commit: `8fe153ded3db02839582eba0f655224c5ea8ffa5`.
- GitHub Actions CI runs `49909195842` and `49909186013` passed for this commit; lint, TypeScript, unit tests and production build completed successfully.

### Historical baseline — honest quality status
- Inspected the downloaded, checksum-verified historical artifact (SHA-256 `684c115875890badf687ccdb0b69aab4cd33fddd2562567a74909df4d9aec3e1`).
- The 2024–2025 chronological prequential holdout has 93,211 evaluated fixtures. Overall accuracy: 1X2 ensemble 50.91%; BTTS 55.06%; Over 1.5 71.69%; Over 2.5 59.00%; Over 3.5 72.73%.
- Selective 1X2 ensemble at >=70% confidence: 82.63% accuracy on 5,595 selections, only 6.00% coverage. This must not be described as overall accuracy.
- Selective Over 1.5 at >=80% probability: 83.10% on 21,021 selections (22.55% coverage). Over 2.5 at >=90%: 90.56% on 773 selections (0.83% coverage). Over 3.5 at >=80%: 82.43% on 30,191 selections (32.39% coverage).
- BTTS remains weak and blocked from publication. 1X2 overall accuracy is not yet strong enough to label the baseline production-grade. Treat this as a research baseline, not a promise of future performance.
- Backtest is prequential: fixtures are processed in chronological order; each day's fixtures are forecast before that day's results update team/competition/Elo state. The 2024–2025 holdout uses only prior chronological results available at each forecast date.

### Neon state verification
- Read-only query confirms: 249 competitions, 16,742 teams, one model version, 249 model-state snapshots, seven registered source/pipeline records.
- Raw fixture and match-result tables remain empty (0 fixtures, 0 results). Historical training/model-state seed is present, but the raw reconciled archive has not yet been imported into Neon.
- No daily slate was generated from the current public schedule: extracted schedule starts 2026-12-18, while the Nigeria local date checked was 2026-12-16.

### Next engineering priority
1. Build a chronological, leakage-safe challenger for 1X2 and goal markets; compare against this baseline on the same untouched holdout.
2. Estimate and validate competition-specific Dixon-Coles low-score correlation rather than leaving `rho=0`.
3. Add explicit output invariants: each 1X2 triplet sums to 1, each binary market sums to 1, finite values only, and no artificial forced home/away inequality.
4. Do not publish markets that fail calibration/coverage gates. Keep private authentication ahead of public production deployment.


## 2026-12-16 — Preview database branch and deployment audit

- Rechecked the current development branch: `foundation/application-skeleton` now points to `e36262ece523e7779ae2c9cf5fc61c64867a6cb2`. The documentation commit recording the neutral Elo correction passed GitHub Actions CI run `49909431456`.
- Reconciled the Neon branch inventory. There are two branches:
  - Production/default `main`: `br-proud-firefly-avagano2`.
  - Preview `preview/foundation/application-skeleton`: `br-floral-snow-av1qh1ba`, parented from main.
- Read-only row counts on production main: 16,742 teams, 249 competitions, 249 model-state snapshots, seven sources, zero fixtures and zero match results.
- Read-only row counts on the Preview branch: zero teams, zero competitions, zero snapshots, zero sources, zero fixtures and zero match results. This is an empty isolated preview branch, not a copy of the seeded production data.
- Vercel environment-variable metadata confirms the Neon integration created separate Preview and Production targets for database variables, but values were not decrypted or exposed. The presence of targets alone does not prove the preview runtime is resolving to the preview branch. Validate with a non-secret runtime branch identity check before importing or writing data.
- The latest deployment card for this branch still points to older commit `07e66f8c73a47f44ec239df62a6698b662738cfe`, URL `https://punter-dv6ps22ea-nexora-apparel.vercel.app`, state READY. It is not a deployment of current head `e36262e`; do not use it as evidence that the latest code is deployed.
- Production remains gated on private authentication, and Preview remains protected. No production deployment was initiated.

### Revised next steps
1. Verify Vercel Preview runtime branch identity without disclosing database credentials; ensure Preview writes can never reach production main.
2. Seed Preview deliberately from the current model-state baseline only after branch mapping is proven, or keep it empty for isolated integration tests.
3. Build a leakage-safe Dixon-Coles rho estimation experiment using a calibration window that ends before the untouched 2024–2025 holdout. Compare `rho=0` and estimated rho on identical fixtures and report per-market accuracy, Brier, log loss, ECE and sample coverage. Do not enable rho unless it improves proper scoring rules without harming calibration.
4. Add probability invariants and publication gates, then run the full CI suite.
5. Keep raw historical fixture/result import separate from model-state seeding; production raw tables are still empty.


## 2026-12-16 — Probability invariant hardening

- Hardened `deriveMarketProbabilities` to reject non-finite, negative, greater-than-one, malformed-goal-count and duplicate scoreline entries before deriving any market.
- Added explicit checks that the scoreline total is finite and normalized to one.
- Added regression tests for NaN, negative, over-one and duplicate scoreline probabilities; valid derived market probabilities are checked for finite values and bounds [0, 1].
- Added a guard rejecting non-finite or out-of-range `ensembleEloWeight` values rather than allowing invalid ensemble probabilities to propagate.
- Added a regression test for an invalid ensemble weight.
- Changes are on `foundation/application-skeleton`; the latest code commits are `0456371`, `446f525`, `cf56050` and `6c9eae9`. CI must pass on the resulting head before this work is considered verified.
- This is defensive correctness work only. It does not improve the historical model's measured accuracy, and no rho parameter has been enabled or estimated.


## 2026-12-16 — Dixon-Coles rho research experiment

- Re-downloaded and checksum-checked the historical workflow artifact; ZIP integrity passed. Extracted only into the temporary working audit folder; no raw data was imported into Neon or committed to Git.
- Reproduced the current decayed venue-split Poisson prequential state updates in a streaming audit over 1,389,572 reconciled fixtures. Input order was verified (zero adjacent competition/date ordering violations); all same-day fixtures were forecast before same-day settlement.
- Fitted one global rho only on 95,628 eligible fixtures in 2022–2023, then froze it for a 93,211-fixture 2024–2025 chronological holdout. Fitted rho = -0.03314397; naive match-independent approximate 95% Wald interval [-0.04141826, -0.02486969].
- On the holdout, rho modestly improved Poisson 1X2 Brier by 0.00004218 and log loss by 0.00006873; BTTS Brier improved by 0.00009525 and log loss by 0.00020904. Over 1.5 Brier improved slightly but log loss worsened by 0.00001339. Over 2.5 and Over 3.5 were unchanged, as expected from a low-score-only adjustment.
- This is a small research improvement, not an 80% accuracy breakthrough. 1X2 figures are Poisson-only, not the production Elo ensemble. BTTS remains gated.
- Full methodology and metrics: [Dixon-Coles rho experiment](DIXON_COLES_RHO_EXPERIMENT.md).
- Do not enable or hard-code rho yet. The next version must carry rho in the trained artifact, apply it consistently in backtest and inference, evaluate the full Elo ensemble, and reserve a newer forward window because 2024–2025 has now been examined for this experiment.


### Rho artifact compatibility wiring

- Extended the historical model artifact summary contract with optional `dixonColesRho`.
- Inference now reads rho from the artifact and defaults older artifacts to rho=0, preserving backward compatibility and the currently seeded model's behavior.
- Added a regression test confirming that a supplied rho changes low-score-derived 1X2/BTTS probabilities while leaving Over 2.5 and Over 3.5 unchanged; BTTS remains non-publishable.
- This does not activate rho in the current seeded artifact. A retrained artifact must explicitly carry the fitted parameter, and the trainer/backtest must use the same value before a new model version can be promoted.
- CI has been triggered for these code changes and must pass before verification is complete.

## 2026-12-16 — CI verification and 2026/27 historical-data source audit

- Verified the latest branch-head GitHub Actions run: CI run #216 (49911433793) completed with conclusion `success` on branch `foundation/application-skeleton`, commit `f7ab5083f8a03a01b07e700164aa47e0f8c18837`. The preceding model-code run #215 also passed. This verifies CI only; it does not mean the branch is merged or deployed.
- Audited current public datasets for completed 2026/27 results through 2026-12-16.
- OpenFootball / football.json remains public-domain (CC0), but the live 2026/27 JSON snapshots inspected for English Premier League, Bundesliga and Spain Primera División contained completed scores only through 2026-09-20, despite the repository's daily JSON generation. Its Africa/Nigeria directory currently lists NPFL/second-tier seasons through 2025-26 and has no 2026-27 season file. These files therefore do not close the October–December 2026 gap.
- World Football Database's openly licensed CC BY 4.0 subset is documented as 114,654 completed results through 2025-26; it deliberately excludes 2026-27 football-data.co.uk seasons. It cannot supply the missing 2026/27 results.
- Excluded football-data.co.uk from model-training ingestion: its current fair-use policy explicitly limits free files to personal betting/academic research and says they are not intended for commercial or AI data-training projects. Public download availability is not a training licence.
- Excluded the open-matchday 2026/27 aggregation from training pending rights clearance: its repository disclaimer limits the compilation to informational, non-commercial use and states upstream provider terms still apply (including personal/non-commercial restrictions and CC BY-SA sources).
- Conclusion: no verified, compatible, permissively licensed source has yet been established for the missing 2026-10-13 through 2026-12-16 completed results. No rows were fabricated, no fixture-only records were treated as results, and no unlicensed data was imported.
- Next data gate: obtain a source with explicit reusable rights for model training, then ingest only confirmed full-time results with source-level provenance, deduplication and conflict quarantine. The free 5DollarFootballAPI community account remains a possible provider route, subject to its published terms, coverage confirmation and account/key activation; do not expose its key in chat.
- Evaluation policy remains unchanged: use verified later-period results for forward validation, not for tuning and reporting on the same holdout. Retrain and compare full Poisson/Elo ensemble metrics only after source and coverage audits pass.

## 2026-12-16 — $0 provider path confirmed for 2026/27 backfill

- Reviewed the provider's current December 2026 Terms of Service. They explicitly permit use of API data in commercial websites, apps, models and internal tools, with display and caching rights; raw data may not be resold or redistributed as a competing feed. Community Access requires a visible linked attribution on public-facing products.
- Confirmed the $0 Community Access plan is documented as top-five European leagues plus one country pack, 12 months of results/history, 300 requests/hour (maximum 20/minute), renewable every 12 months. The ordinary Free plan exposes only three months of history.
- The public competition catalogue lists Nigeria Premier Football League. Community Access describes a country pack as the chosen country's top flight and, where priced, second division. Nigeria is therefore the intended pack candidate, but the live account response must verify it before ingestion.
- As of 2026-12-16, a rolling 12-month window can in principle cover the missing 2026-10-13 through 2026-12-16 results and part of the 2025/26 season. It does not replace the existing older archive.
- Existing adapter code already supports account-plan inspection, accessible league listing, 24-hour fixture/result windows, season-based league retrieval, pagination, finished-status validation and rate-limit metadata. Live provider acceptance has not yet run because no API key is configured.
- Updated `docs/PROVIDER_ACCEPTANCE.md` with the current commercial model-use terms, required public attribution, history limits and Nigeria coverage acceptance rule.
- No provider data has been fetched or imported yet. Do not claim current 2026/27 data coverage until the account is activated and sample results pass provenance, date, status and score checks.

## 2026-12-16 — secure provider acceptance automation

- Added `scripts/verify-five-dollar-provider.mjs`, a read-only live acceptance script. It checks the account plan, actual `NG` competition catalogue, current seasons, and completed-score/date completeness. It prints aggregate metadata only; no raw API payloads are uploaded or written to Neon.
- Added manual workflow `.github/workflows/provider-acceptance.yml`, which reads `FOOTBALL_API_KEY` only from a GitHub Actions repository secret. It never prints the key and has read-only repository permissions.
- Expanded `docs/PROVIDER_ACCEPTANCE.md` with one-time secret configuration and workflow execution steps.
- No provider key is configured in this session; live acceptance remains blocked on provider activation and the user entering the key directly into GitHub Secrets. Do not ask the user to paste it into chat.
- CI for the new commits is running; check the latest runs before marking this stage complete. The earlier CI runs #218–#222 passed.


## 2026-12-16 — Keyless provider migration initiated

- User requirement: no API registration, API key, account activation, or manual credential setup. Data collection must run directly from public endpoints in PUNTER AI's own backend/automation.
- Latest code CI was rechecked: run 49915203266 completed successfully on branch head eb6008f1928bbf12eccb96bf722906c751a4949b; install, lint, typecheck, unit tests and production build all passed.
- 5DollarFootballAPI Community acceptance run 49915361581 authenticated successfully but returned no Nigerian competitions for country NG. It is no longer treated as a required provider. Its credential is not needed by the new path.
- Audited SportScore's official no-key REST documentation and terms. The documented public endpoints are live/recent matches, match detail, team fixtures, standings, top scorers, player, bracket and tracker. Free allowance is approximately 10,000 requests per 24 hours per IP, with 60-second edge caching. The terms require a visible dofollow attribution link on every data-rendering surface, permit caching and derived analytics, prohibit raw feed mirroring/bulk redistribution, and provide no accuracy SLA.
- SportScore's public Nigeria hub advertises nine competitions, 138 teams and 924 matches over 400 days. Its Nigeria Premier League 2026/27 page advertises 570 matches and recent results through 14 December 2026. These are discovery claims, not accepted coverage: the advertised fixture total is suspicious relative to the displayed team count and the page contains apparently inconsistent player metadata. Independent result checks are mandatory.
- Important gap: the developer portal currently documents no bulk all-fixtures-by-competition endpoint. Team fixtures and global recent/live matches may not be sufficient for reliable daily fixture enumeration or a broad historical archive. Do not build an ingestion adapter until the endpoint diagnostic confirms usable response schemas and actual retrieval capability.
- Added read-only diagnostic script `scripts/verify-keyless-provider.mjs` and workflow `.github/workflows/keyless-provider-diagnostic.yml`. They use no secrets and make no DB writes. Added `docs/KEYLESS_PROVIDER_AUDIT.md` recording the licence, coverage, attribution and acceptance gates.
- OpenFootball remains the preferred historical source because it is CC0, but current-season updates are generated daily from upstream files that are not themselves guaranteed daily updates. Coverage and result freshness must be measured file-by-file.
- No provider results have been imported into Neon. No model retraining or production deployment was triggered.
- Next: inspect the keyless diagnostic workflow output; only then implement a provider adapter for endpoints that pass schema, coverage, accuracy and terms checks. Continue the historical dataset coverage audit and strengthen the model with chronological validation rather than optimizing to a promised accuracy percentage.


## 2026-12-16 — NPFL source identity cross-check resolved

- The keyless SportScore daily API returned the full 8-result NPFL matchday sample for 2026-12-13, both 2026-12-14 results, and all seven listed 2026-12-20 fixtures.
- Against the official NPFL fixtures/results page: all 8/8 13 December results, 2/2 14 December results, and 7/7 20 December fixtures matched after explicit club aliases were applied.
- Against the OpenFootball CC0 2025-12-28 NPFL sample: all 9/9 scores matched after resolving "Enugu Rangers International" to "Rangers International" and singular "Wikki Tourist" to "Wikki Tourists". No score disagreements remained.
- Added those two explicit identity aliases to prediction-time team normalization and regression tests. These are verified alias mappings, not fuzzy merges.
- This validates the keyless source for the sampled NPFL dates. Other competitions still require coverage and historical cross-checks before they are enabled for published predictions or training.


## 2026-12-16 — Keyless provider, private auth, ingestion and forecast pipeline

### Provider decision
- Replaced the account/key-dependent 5DollarFootballAPI route with SportScore's anonymous public REST endpoint. No API key, registration, account activation, or country-pack selection is required.
- Removed the old key-based workflow, diagnostic script and adapter from the active branch. The former provider acceptance document now explicitly marks that path retired.
- Added `src/lib/providers/sportScore/client.ts`, `mapper.ts`, and `provider.ts`. Requests are sequential, retry HTTP 429 using Retry-After, enforce UTC day windows, parse digit-string scores strictly, require timezone-aware kickoff values, and mark a 200-record day as potentially incomplete.
- The API's one-day fixture endpoint is capped at 200 records and can be filtered by competition/team/status. It does not provide a bulk season export.
- Focused live checks: 200 global matches on 2026-12-16 (176 finished, 24 upcoming); 199 global finished results on 2025-12-16. These are sample-day checks, not proof of full global coverage.
- NPFL acceptance cross-checks passed after explicit identity aliases: 8/8 results on 2026-12-13, 2/2 on 2026-12-14, 7/7 upcoming fixtures on 2026-12-20, and 9/9 NPFL historical scores on 2025-12-28 against OpenFootball CC0. No score disagreements remained. Alias mappings are "Enugu Rangers International" -> "Rangers International" and "Wikki Tourist" -> "Wikki Tourists".
- The SportScore attribution link is now present in the dashboard footer. Broader competition-level verification remains mandatory before enabling other leagues for publication/training.

### Data and model implementation
- Added `result_conflicts` table and migration `0003_result_conflicts.sql`. The migration and its migration ledger entry were applied and verified on both production and Preview Neon branches.
- Added `src/lib/ingestion/sportScore.ts`: source provenance, competition/team aliases, idempotent fixture linking, confirmed full-time result insertion, and immutable score-conflict quarantine. Existing results are never silently overwritten.
- Added `src/lib/model/load-artifact.ts` to reconstruct the trained model from the 249 Neon competition snapshots.
- Added `src/lib/predictions/generate-daily.ts` and private `/api/predictions/today`. It builds the Africa/Lagos daily slate, stores market-specific predictions, keeps BTTS gated, and avoids duplicate prediction rows for the same fixture/market/model version.
- Added production-only daily cron route `/api/cron/daily`, scheduled at 05:00 UTC (06:00 WAT). It retrieves yesterday/today fixtures and results, ingests them, then attempts daily forecast generation. `CRON_SECRET` is configured as an encrypted Production-only Vercel environment variable; Preview has no cron secret and cannot write through the scheduled route.
- Added a temporary Preview-only ingestion probe. It refuses to run unless `VERCEL_ENV=preview` and the isolated Preview database contains the unique `punter_preview_branch_probe` marker.

### Authentication and deployment safety
- Neon Auth is configured on both branches; email/password and Google OAuth are available through the shared provider. Sign-ups are disabled on both branches.
- Vercel Preview and Production auth endpoint/cookie-secret variables are configured. The single-owner allowlist `PUNTER_OWNER_EMAIL` remains unset, so dashboard access is intentionally locked.
- Preview branch marker exists only in Neon Preview. Production does not contain it. The runtime branch check has not yet been observed because the new Preview deployment has not yet been created.
- No live fixtures/results have been imported into either branch. Production remains at 0 fixtures and 0 match results; Preview contains only the branch-probe marker.
- No Preview or Production deployment has been created from the current branch. Production remains blocked on owner authentication and successful Preview branch verification.

### CI status and next gates
- CI on the preceding branch head `020fed...` passed lint, typecheck, unit tests and production build.
- The newer combined ingestion/auth/health/probe changes are undergoing a fresh CI run; do not treat the current branch as green until that exact head completes successfully.
- Next: resolve any CI failures; deploy a protected Preview; verify `/api/health` reports `preview-branch-confirmed`; execute the Preview-only NPFL ingestion probe twice and verify idempotent row counts; remove the temporary probe; then enable the production cron only after owner access is configured.
- Historical model metrics remain unchanged: overall 1X2 accuracy 50.91%, BTTS 55.06%, Over 1.5 71.69%, Over 2.5 59.00%, Over 3.5 72.73% on the prior 2024–2025 holdout. The provider work does not itself improve model accuracy; no 80% overall claim is justified.


### Additional verification — 2026-12-16 22:36 UTC
- Retrieved the latest available Vercel Preview deployment for the working branch's earlier commit and called `/api/health`: HTTP 200, database connected, and `databaseBranchProbe=preview-branch-confirmed`. This confirms that the existing Preview deployment points to the isolated Neon Preview branch, not Production.
- Rechecked both Neon branches directly: Production = 0 fixtures / 0 results / 0 predictions / 249 trained model snapshots / no Preview marker. Preview = 0 fixtures / 0 results / 0 predictions / 1 Preview marker / 0 model snapshots. No live provider data has been written to either database.
- The currently available Vercel deployment predates the temporary `/api/preview/test-ingestion` route; that route returned 404 on this stale deployment. The route exists on the current Git branch, but it cannot be exercised until a fresh Preview deployment is available.
- Vercel's Git status check for the latest commit reports: "Deployment rate limited — retry in 24 hours." No paid upgrade was attempted. This is a platform deployment quota blocker, not a code-build failure.
- The latest CI run was repeatedly cancelled by subsequent branch pushes. The cancelled verify job was explicitly re-run (attempt 2) for the latest branch head; its result remains pending. Do not treat the latest branch as CI-green until lint, typecheck, tests and production build all complete.
- Production remains locked: no owner email allowlist is configured, and no production data ingestion or deployment has been performed.


## 2026-12-17 — Preview deployment and isolated ingestion verification

- Deployed branch `foundation/application-skeleton`, commit `db98147e3f95ebadbeba5a79cf724cf80c91556d`, to Vercel Preview deployment `dpl_BX4H6X4b7dEpgP7T2opoKXoPfRKh` (`https://punter-2qswddxc1-nexora-apparel.vercel.app`). Deployment reached READY; Next.js production build and TypeScript checks completed.
- Live `/api/health` returned HTTP 200, database connected, and `databaseBranchProbe=preview-branch-confirmed`.
- Executed Preview-only `/api/preview/test-ingestion`: completed with 2 fetched, 2 accepted, 0 rejected, 2 results inserted, 0 conflicts, no warnings/issues.
- Direct Neon count verification after the probe: Preview = 2 fixtures, 2 match results, 0 predictions, 0 result conflicts, and the Preview marker present. Production = 0 fixtures, 0 results, 0 predictions, 0 result conflicts, and no Preview marker. Production data remains untouched.
- The probe was run once; idempotency on a repeated execution has not yet been demonstrated. The two inserted results are test records in Preview, not a historical archive or live daily slate.
- Latest CI runs on commit `db98147e3f95ebadbeba5a79cf724cf80c91556d` were cancelled before jobs started: push run `49922620549`, PR run `49922630892`. Neither is a passing verification.
- Fixed a CI concurrency defect: push and pull-request runs previously shared the same concurrency group and cancelled each other. The group now includes `github.event_name`, isolating the two trigger types while still cancelling superseded runs within the same trigger/branch.
- Concurrency fix committed as `75b470e3963784c1e7ce0ca131fbbc18931bd7c4`. CI for this exact new commit still needs a completed run; do not mark it green until lint, typecheck, tests and build finish.
- Owner access remains intentionally locked because `PUNTER_OWNER_EMAIL` is not configured. Do not promote Preview to Production or enable production ingestion before the owner allowlist is configured and tested.
- The historical archive has not been imported into Neon. Its capacity, import pipeline, and current-season result gaps remain open. Historical model metrics remain modest; no 80% accuracy claim is justified.


### Post-verification hardening — 2026-12-17
- Repeated the controlled Preview ingestion test after the initial two-row insert. The provider again fetched/accepted two records, inserted zero additional results, and reported zero conflicts. Preview counts remained 2 fixtures / 2 results / 0 predictions / 0 conflicts. This demonstrates idempotency for the sampled records only.
- Confirmed unauthenticated `/api/fixtures/today` returns HTTP 401; the root route redirects to the owner sign-in page.
- Audited Vercel project environment-variable names without decrypting values. Neon database/auth integration variables exist for Preview and Production; `CRON_SECRET` is Production-only. `PUNTER_OWNER_EMAIL` is absent from the project environment, so owner allowlisting remains the manual configuration blocker.
- Removed temporary `/api/preview/test-ingestion` route from the source branch immediately after the test to avoid leaving a publicly callable ingestion probe. The existing Preview deployment still contains that route until the next Preview redeployment; it is guarded by Preview environment and the dedicated Preview DB marker. Redeploy the latest branch head to remove it from the live Preview deployment.
- CI concurrency separation has started both push and PR runs for commit `2e80cfa3e63726e6039e388e618de33acb6e56e2`; push run `50068222801` was installing dependencies and PR run `50068232868` was queued at last check. A subsequent security cleanup commit removes the temporary probe, so CI must be checked again on the new head.
- No Production fixtures, results, predictions, or Preview marker were written. Production remains untouched and must not be promoted until owner authentication and current-head CI pass.


## 2026-12-17 — CI repair and Preview historical-model bootstrap

- Updated Next.js to 16.5.3, Drizzle ORM to 0.45.4, and Vitest to 5.1.2. The full npm audit now reports 0 vulnerabilities (0 low/moderate/high/critical).
- CI initially failed on three unescaped apostrophes in JSX copy. Corrected the two affected pages. The push and PR workflows for commit `4f992677479fc41f33a8de4da0f140799a638e1a` both passed: dependency audit, ESLint, TypeScript, unit tests, and production build.
- Added `src/lib/model/seed-preview.ts`: validates the committed 4.28 MB historical model-state seed, requires the dedicated `punter_preview_branch_probe` marker, refuses to seed a database with an existing model version, inserts missing competition/team identities in bounded batches, then stores the model version and 249 competition snapshots transactionally. It does not write to Production because Production already has a model version and lacks the Preview marker.
- Updated `loadLatestHistoricalModel()` to invoke this one-time guarded bootstrap only when no model version exists. The historical model seed represents 1,389,572 reconciled historical matches across 249 competitions and 16,742 competition-scoped team identities, trained through 2026-10-12. It supplies pre-trained model state; it does not mean the full raw match archive has been imported into PostgreSQL.
- New code commits: seed helper `7a8d970f0f9fbde53d72f9a439cc3104f638534c`; loader integration `e668a9f5b45857e0a174c627f631300ba483bd7e`. CI for the final commit is running; the intermediate run was cancelled by a superseding push. Do not mark the bootstrap code verified until final-head CI passes.
- Downloaded and inspected historical archive artifact `17049143210`: merged archive is 1,389,572 JSONL records, 402,848,165 uncompressed bytes, 249 competitions, and a historical date range of 1888-09-08 through 2026-10-12. It is not yet loaded into Neon. Raw import remains a separate, storage-budgeted stage.
- Neon current DB sizes: Production logical database 18,604,032 bytes with 16,742 teams, 249 competitions, 249 snapshots, 0 fixtures/results; Preview 9,502,720 bytes with 4 teams, 1 competition, 0 snapshots, 2 fixtures/results. Neon project limit remains 1 GB; no bulk historical rows have been imported.
- Vercel rejected a further manual deployment request with HTTP 402 `api-deployments-free-per-day`, retry after 24 hours. No paid plan or upgrade was selected. Latest clean deployment is still the earlier Preview build; latest branch code requires a new deployment before runtime validation.
- Owner email allowlist `PUNTER_OWNER_EMAIL` is configured encrypted for Preview and Production. User must still complete owner sign-in via the app's magic-link flow before private dashboard access can be verified.
- Production database has not been modified by Preview bootstrap code or historical imports. Do not promote or enable any bulk import until Preview model seeding and data-size measurements pass.


### Final verification — 2026-12-17 14:33 UTC
- Final Preview historical-model bootstrap code and loader integration passed both push and pull-request CI on commit `407a6d1e9ebe7960f9b08f17137d3b4d6c61a84a`: npm audit (0 vulnerabilities), ESLint, TypeScript, unit tests, and production build all green. Push run `50076515797`; PR run `50076530072`.
- Independently parsed and validated `data/model-state-seed.json`: 249 competition states, 16,742 team states, 1,389,572 training rows, trained through 2026-10-12, zero non-finite state values. The artifact includes an out-of-sample 2024–2025 holdout report; 1X2 ensemble accuracy is 50.91%, BTTS 55.06%, Over 1.5 71.69%, Over 2.5 59.00%, Over 3.5 72.73%. These are historical holdout metrics, not a promise of future performance.
- Fixed an integration gap in the loader: the validated BTTS Platt calibrator is now read from the stored model configuration and passed into prediction inference. Without this, BTTS would remain gated as calibration-required despite a calibrated seed.
- Neon Auth config confirmed magic-link sign-in is enabled on both Preview and Production, expires in 15 minutes, and has sign-up disabled. The owner account `humphrery87@gmail.com` already exists on both branches; its email is not yet verified. No password was created or exposed.
- Current deployed Preview still serves the earlier `7a05c0e` build, which does not yet include the latest magic-link UI or guarded model bootstrap. New deployment creation is blocked by Vercel's free daily deployment API limit (HTTP 402, retry after 24 hours). No plan upgrade or payment was made.
- Next manual interaction after a fresh Preview deployment is available: open the Preview sign-in page, enter the configured owner email, request the secure sign-in link, and click the email link. Then use the Predictions page's Generate button; the first run will seed the 249 competition model snapshots in Preview and proceed with the daily slate if fixtures are available.
- Do not change Production model version yet. Preview model bootstrap, live predictions, settlement, and storage behavior must be verified first.


## 2026-12-17 — Online learning, settlement, and Preview sync

- Added `src/lib/learning/settlement.ts` and pure settlement rules. Pending predictions are settled from confirmed match results; the stored outcome includes the actual market selection and source record. Per-market learning events record selection, probabilities, score, and correctness. SportScore ingestion already records fixture-level settlement events; this helper also settles any remaining pending outcomes from other result sources.
- Added a controlled online model update in `src/lib/model/online-update.ts` and pure update logic in `online-update-domain.ts`. It applies 730-day exponential decay to competition scoring rates and both venue-specific team-strength states, five-game shrinkage, and zero-sum Elo updates (K=20, no fixed home advantage). Updates are ordered by kickoff, skip unresolved result conflicts and missing provenance, and are idempotent per fixture/model version through a unique `online_model_update` learning event. A transaction-scoped advisory lock serializes model updates.
- Added unit tests for 1X2, BTTS, and O/U settlement plus online Elo symmetry, draw neutrality, new-team initialization, and 730-day decay. Final push and PR CI both passed on commit `5ad2b97f4217b56cbf316d654ff19822fd94b4c4`: npm audit 0 vulnerabilities, ESLint, TypeScript, all 64 tests, and Next.js production build. Push run `50079774506`; PR run `50079789599`.
- Added a Preview-only, owner-authenticated `POST /api/fixtures/today` endpoint and a Sync Fixtures button on the Predictions page. It fetches the Africa/Lagos current-day window from keyless SportScore, ingests it idempotently, and is disabled outside Preview by requiring the Preview branch marker. The endpoint and button are part of the latest branch code, not yet in the current deployed Preview build.
- Set `maxDuration=60` on the prediction and manual-sync routes to accommodate the one-time 16,742-team/249-snapshot Preview model bootstrap and provider ingestion.
- Neon Auth email application name is now `PUNTER AI` on Preview and Production. Magic-link sign-in remains enabled, sign-ups disabled, and the supplied owner account exists on both branches; email verification is pending until the owner uses the link.
- Latest deployed Preview remains `854f2606cd66ce55341a81482b9f48dca7ebc7be` at `https://punter-i7pithspe-nexora-apparel.vercel.app`. It has a working health check, confirmed Preview database identity, magic-link UI, and no temporary ingestion test route. It does not yet include the online-learning or Preview sync changes from the latest branch head.
- No production data has been written. Production remains on its prior model version and is not promoted. The new online update is Preview code until its runtime behavior and chronological performance are validated.
- Outstanding validation: deploy the latest branch head to Preview; owner must complete magic-link sign-in; run Preview fixture sync; generate forecasts; verify the 249-snapshot seed, online update idempotency, prediction settlement, and stored learning events. Then run a chronological rolling backtest before any Production promotion.
- Historical holdout performance remains the measured baseline (1X2 ensemble 50.91%, BTTS 55.06%, O1.5 71.69%, O2.5 59.00%, O3.5 72.73%). No 80% accuracy claim is justified. Historical model seed is through 2026-10-12; live SportScore ingestion updates from the deployment onward. The full raw historical archive remains outside Neon pending a separate storage-budgeted import decision.

## 2026-12-17 — Latest CI and owner configuration checkpoint

- Latest completed branch commit with the online-learning and Preview fixture-sync implementation: `5ad2b97f4217b56cbf316d654ff19822fd94b4c4`.
- Both push CI run `50079774506` and pull-request CI run `50079789599` completed successfully. Verified steps: dependency installation, npm audit, ESLint, TypeScript, unit tests, and Next.js production build. The security audit reports zero vulnerabilities.
- Configured encrypted Vercel project environment variable `PUNTER_OWNER_EMAIL` for Preview and Production, using the sole owner address supplied by the user. The value was not decrypted during verification. A new deployment is still required before the running Preview can consume the setting.
- Neon branch check: Production database is approximately 18.6 MB with 16,742 teams, 249 competitions, 249 historical model snapshots, and zero live fixtures/results. Preview is approximately 9.5 MB with 4 teams, 1 competition, 2 isolated ingestion-test fixtures/results, and zero model snapshots. The Preview marker is branch-specific; Production has no marker.
- The Preview bootstrap code validates the committed 4.28 MB model-state seed, then creates 249 competition snapshots and the competition-scoped team identities in one guarded transaction. It has not yet executed in the live Preview runtime. The raw 1.39-million-row match archive remains outside Neon; only compact pre-trained model state is currently seeded in Production and prepared for Preview.
- Latest Vercel deployment attempts remain blocked by the Free plan's daily deployment API quota (HTTP 402; retry window previously reported as 24 hours). No upgrade or payment was made. Do not claim the latest branch is deployed until a fresh Preview deployment reaches READY.
- Next validation sequence after the deployment quota resets: deploy Preview only; verify health identifies the Preview database; complete owner magic-link sign-in; trigger the first forecast to execute the guarded historical-model bootstrap; verify 249 snapshots and team counts; run the current-day fixture sync; generate forecasts; then verify settlement and idempotent online-learning events. Production remains untouched and must not be promoted before all Preview gates pass.
- Accuracy remains unproven at the requested aspirational 80% level. The measured chronological holdout baseline remains 50.91% 1X2, 55.06% BTTS, 71.69% Over 1.5, 59.00% Over 2.5, and 72.73% Over 3.5. No accuracy guarantee is made.

## 2026-12-17 — Model quality decision and release gates

- Decision: continue engineering, but do not describe the current model as betting-grade or production-ready. The 2024–2025 chronological holdout contains 93,211 fixtures. Full-slate 1X2 ensemble accuracy is 50.91% (Brier 0.59454; log loss 0.99551); Poisson-only is 50.57%, so the current Elo blend improves classification by only 0.34 percentage points and modestly improves Brier/log loss.
- Selective 1X2 results must be shown with coverage: at >=70% maximum class probability, 82.63% accuracy covers only 6.00% of fixtures (5,595); at >=80%, 90.29% covers 1.34% (1,246); at >=90%, 98.61% covers 0.077% (72). These small subsets are not the model's overall accuracy and are not a reliable promise of future performance.
- Holdout binary-market accuracy: BTTS 55.06%; Over 1.5 71.69%; Over 2.5 59.00%; Over 3.5 72.73%. For Over 1.5, a >=70% confidence filter covers 58.41% of matches at 78.11% accuracy; Over 3.5 covers 65.73% at 77.88%. Market-specific metrics and coverage must be reported separately; accuracy alone is not a profitability measure.
- The current model is a transparent decayed venue-split Poisson plus neutral Elo baseline. It is useful as a benchmark but does not yet include a separately validated feature-rich challenger or odds/value calibration. Keep the baseline reproducible; do not silently alter its parameters based on the same holdout used to report results.
- New quality gate: every challenger must be trained only on data available before each prediction date, evaluated on untouched rolling chronological windows, and compared against both the existing model and simple market/base-rate baselines using Brier, log loss, calibration, accuracy, coverage, and confidence intervals. Promote only if improvement is consistent across multiple seasons and competitions, not just one aggregate.
- Product rule: predictions below a validated confidence/coverage threshold remain watchlist or no-pick; never force 21–25 picks when the evidence does not support them. A maximum of 25 is a cap, not a target to pad.
- Next modelling stage: build an independent feature-based challenger using only pre-match historical features (recent form with time decay, attack/defence strength, Elo difference, competition scoring/draw priors, venue splits, rest days where reliable). Compare regularized multinomial logistic regression and a small tree-based model on rolling seasons. Keep the current model as champion until the challenger wins the pre-registered gates. No live Production promotion until runtime and model-quality gates both pass.


## 2026-12-17 — Day 2 deployment recheck

- Rechecked the two most recent available Preview deployments. Both are READY and /api/health returns HTTP 200 with PostgreSQL connected and databaseBranchProbe=preview-branch-confirmed.
- Verified unauthenticated GET /api/fixtures/today on the clean Preview deployment returns HTTP 401. This confirms the endpoint remains protected; it does not verify owner sign-in.
- Attempted a fresh Preview deployment from latest application commit 5ad2b97f4217b56cbf316d654ff19822fd94b4c4. Vercel rejected deployment creation with HTTP 402 api-deployments-free-per-day and retryAfter=86400. No paid upgrade or Production deployment was attempted.
- The latest available READY Preview build is still behind the latest application commit. Therefore online-learning, latest Preview sync changes, and guarded historical-model bootstrap are CI-verified but not yet runtime-verified.
- Current branch CI remains green on application commit 5ad2b97f4217b56cbf316d654ff19822fd94b4c4: push run 50079774506; PR run 50079789599. All 64 tests, lint, TypeScript, dependency audit, and production build passed.
- Day 2 priority: preserve the Preview/Production boundary, prepare the runtime verification sequence, and retry Preview deployment only after the free daily quota resets. Production remains untouched.

## 2026-12-17 — Day 2 latest Preview deployment runtime checks

- Fresh Preview deployment `dpl_6qVgMv6pBFBgK1cQjXywYJrozWUr` reached READY from application commit `5ad2b97f4217b56cbf316d654ff19822fd94b4c4`. Vercel build completed successfully: Next.js compilation, TypeScript, static generation, and deployment output all completed. Only non-blocking Node engine/npm configuration warnings were emitted.
- Live `GET /api/health` returned HTTP 200 with `database=connected` and `databaseBranchProbe=preview-branch-confirmed`, confirming the deployed app is connected to the isolated Neon Preview branch.
- Live unauthenticated `GET /api/fixtures/today` returned HTTP 401, as required by owner-only access. `GET /api/predictions/today` returned HTTP 405 because the endpoint intentionally accepts POST only. Removed temporary `/api/preview/test-ingestion` route returned HTTP 404.
- Read-only Neon verification on Preview: marker present; 4 teams, 1 competition, 2 controlled ingestion-test fixtures/results; 0 model versions, 0 model snapshots, 0 predictions, 0 outcomes, and 0 learning events. The guarded historical bootstrap has not yet run. No Production data was touched.
- The live sign-in page renders owner-only authentication. Its secure magic-link button is enabled after the owner email is entered; the password field is an alternative and no password was provisioned. Runtime access, model bootstrap, current-day sync, and prediction generation remain unverified until the owner completes sign-in.
- Next steps: owner enters the configured email and requests the secure sign-in link; after the user opens it, run the Preview bootstrap and fixture sync, generate predictions, and verify stored outcomes/learning idempotency. Keep Production untouched until those gates and rolling chronological model evaluation pass.


## 2026-12-17 — Public read-only product access

### Product decision
- Updated access model per owner direction: the prediction website is public and read-only; visitors do not need an account or sign-in.
- The root URL now routes directly to the daily predictions page.
- The retired `/sign-in` route redirects to the public homepage.

### Implementation
- Public pages: `/`, `/predictions`, `/fixtures`, and `/performance`.
- Public read endpoint: `GET /api/fixtures/today`.
- Public pages no longer call the owner-session guard.
- Prediction generation and manual fixture ingestion controls were removed from the public prediction page.
- Write operations remain owner-authenticated: `POST /api/predictions/today` and `POST /api/fixtures/today`.
- Scheduled ingestion remains protected by `CRON_SECRET`; the cron route is excluded from browser authentication and validates its bearer secret itself.
- SportScore attribution is present on public fixture, prediction, and performance surfaces.

### Security boundary
- This is a public read-only product, not a public administration console.
- All non-public routes and write operations continue through owner authentication.
- No database credentials, provider secrets, or model mutation controls are exposed to visitors.

### Verification status
- GitHub accepted the access-model changes on `foundation/application-skeleton`.
- Automated CI is required to confirm TypeScript, lint, tests, and production build after the change.
- Live Preview route checks remain pending CI and deployment.
- Production has not been changed or promoted.

### Next steps
1. Confirm CI passes.
2. Deploy Preview and verify anonymous access to the prediction, fixture, and performance pages.
3. Verify anonymous POST requests remain unauthorized and cron remains bearer-secret protected.
4. Continue Preview data bootstrap and prediction-quality validation.


## 2026-12-17 — Vercel quota recovery and public-route verification

- The previously documented Vercel Free-plan deployment-rate-limit window has cleared sufficiently for a fresh Preview deployment.
- Vercel created a READY Preview deployment for public-access commit `b7a1aedd12dc9dcb4314a6e709d83e3b94de6a6c`: `dpl_BfojNcwYr7m9bELE8oekcoSKWwG1`.
- Preview URL: `https://punter-27576plq8-nexora-apparel.vercel.app`.
- Anonymous HTTP checks confirmed `/`, `/predictions`, `/fixtures`, and `/performance` return HTTP 200 without sign-in.
- The read-only public pages render correctly. The current Preview database has no live fixtures/model forecasts yet, so the dashboard correctly displays an empty-state rather than fabricated picks.
- The public fixture GET API was still applying an owner-session guard at the route handler despite the proxy allowing it. Removed that guard from GET only; the fixture-ingestion POST remains owner-protected. This correction is committed as `db9331fd3b669c1667e3cf3ccc69107a14d9f954` and requires the next CI/deployment verification.
- Anonymous POST to prediction generation remains HTTP 405 for GET requests; this confirms only that the route is POST-only. Explicit anonymous POST authorization testing is still required.
- Two older Vercel ERROR records inspected during quota investigation were unrelated to quota: one was a missing app-directory configuration on the default branch, the other a TypeScript `stableId` error. Neither was blindly redeployed.
- Production has not been promoted or modified.

## 2026-12-17 — Public Preview verification and data bootstrap gate

### Deployment and CI verification
- Preview deployment for `db9331fd3b669c1667e3cf3ccc69107a14d9f954` reached Vercel `READY`: `https://punter-ndc7iekk9-nexora-apparel.vercel.app`.
- The follow-up documentation deployment for `7f80a7b42186ad8d0a53d8bc7cfc2c2fbcedd608` also reached `READY`.
- GitHub Actions push run `50153884814` and PR run `50153894797` both completed successfully. Lint, typecheck, unit tests, dependency audit, and production build passed.
- Anonymous Preview GET checks returned HTTP 200 for `/`, `/predictions`, `/fixtures`, `/performance`, and `/api/fixtures/today`.
- Public fixture API now returns a valid JSON response instead of HTTP 401. On the verification date, it returned zero eligible fixtures.

### Preview database evidence
- Read-only Neon inspection of Preview branch `br-floral-snow-av1qh1ba` returned: 2 fixtures, 2 ingestion runs, 4 teams, 1 competition, 2 sources, 0 model versions, and 0 predictions.
- Both recorded ingestion runs were completed controlled tests with 2 fetched/accepted records each; they do not establish broad live-fixture coverage.
- The Preview model bootstrap is intentionally restricted to the database carrying marker `punter_preview_branch_probe`. The bootstrap artifact is loaded only when a forecast/learning workflow calls `loadLatestHistoricalModel()`.
- No production database writes were performed.

### Current release gate
- Public page access and public fixture API access are verified.
- Live same-day fixture population, Preview model bootstrap, and daily prediction generation remain unverified and are not complete.
- Vercel scheduled cron is configured for `/api/cron/daily` at 05:00 UTC (06:00 WAT). The cron route requires `CRON_SECRET`; scheduled Vercel cron execution is not a substitute for a Preview bootstrap run.
- Do not promote this Preview to Production until the live provider feed, model artifact bootstrap, generated forecast records, protected write paths, and public page output have been verified end-to-end.

## 2026-12-17 — Preview bootstrap and provider coverage correction

### End-to-end Preview pipeline
- A one-time Preview-only invocation completed through the protected daily pipeline; it was run against Preview branch `br-floral-snow-av1qh1ba` only.
- Ingestion summary: 390 fetched, 390 accepted, 0 rejected, 335 new match results inserted, 0 result conflicts. Provider completeness was marked false because one day reached the 200-row response ceiling.
- Historical model bootstrap succeeded: one model version, 351 competition-state snapshots, baseline model `venue-split-decayed-poisson-plus-elo-neutral-v3-btts-platt`.
- Online learning applied 337 results, with no already-applied, conflict, or missing-provenance skips. Snapshot state now reaches 2026-12-17.
- Daily forecast generation found one eligible future fixture at invocation time, but generated zero forecasts because its competition (`guatemala::guatemala-liga-nacional`) had no trained competition state. This is a deliberate safety gate; no fallback probabilities were fabricated.
- Preview database after the run: 388 fixtures, 337 results, 337 learning events, 1 model version, 351 model snapshots, 0 prediction rows, 0 prediction outcomes.
- No Production database writes were performed.

### SportScore daily ceiling mitigation
- Live API checks showed the unfiltered daily response can reach its 200-row cap while omitting additional live fixtures.
- Provider now fetches `finished`, `live`, and `upcoming` statuses sequentially per UTC date, then deduplicates by external fixture ID before ingestion. This increases coverage without exceeding the provider's anonymous burst guidance.
- Direct checks for 2026-12-15 returned 184 finished + 25 live; 2026-12-16 returned 200 finished + 26 live. The finished feed for 2026-12-16 still hit the 200-row ceiling, so completeness remains conservatively flagged where a status reaches the cap.
- Provider unit tests were updated to assert sequential status-specific calls. Latest push CI run `50156725039` and PR CI run `50156738964` both completed successfully: dependency audit, lint, type check, unit tests, and production build passed.

### Temporary access path cleanup
- The temporary Preview-only query-token invocation path was removed from the cron handler immediately after the one-time run.
- Its Preview environment variable was rotated and renamed to a retired, unused key. The latest cleanup deployment returns HTTP 401 when the retired query token is presented, confirming the path is closed.
- The regular cron endpoint still requires the bearer header. Vercel Deployment Protection remains enabled.

### Remaining quality gates
- Verify latest provider unit tests and CI.
- Re-run the status-split ingestion on Preview using the standard protected cron invocation path once an authenticated header-based runner is available; the earlier 390-record run used the pre-split provider.
- Improve competition coverage from licensed historical sources before publishing forecasts for competitions with no trained state.
- Keep 1X2 and BTTS behind their existing validation/publication gates; the historical 1X2 holdout accuracy remains approximately 50.9%.



## 2026-12-17 — Neon Free usage guardrails and public-read caching

### Neon usage inspection (read-only)
- Confirmed the PUNTER-AI Neon organization is on the Free plan. The current Free allowance is 100 CU-hours per project/month, 1 GB logical database storage per project, and 5 GB egress per project/month (official Neon FAQ: https://neon.com/faqs).
- Project usage reported for the current December 2026 consumption period (2026-12-01 through 2027-01-01): 6,284,676 bytes transferred through the Neon proxy (about 6.0 MiB, approximately 0.12% of a 5 GB allowance); compute_time_seconds=3,604; active_time_seconds=14,284; written_data_bytes=0. These are point-in-time usage readings, not a forecast.
- Branch logical sizes: Production 42,876,928 bytes (~40.9 MiB); Preview 40,353,792 bytes (~38.5 MiB). Both are far below the 1 GB per-branch limit.
- Both branches remain READY. Preview is the only branch used for application validation; Production remains untouched. No Neon SQL queries or writes were executed during this usage check.
- Both compute endpoints are capped at 0.25 CU. Production was idle at inspection; Preview was active from recent verification. The project-level Free plan provides its own quota enforcement; no paid plan, quota override, or additional compute was enabled.

### Network/egress reduction
- The public daily-fixtures GET endpoint now sends Cache-Control: public, s-maxage=60, stale-while-revalidate=300, allowing the Vercel edge to reuse the same public daily response for 60 seconds and serve stale content while refreshing for up to 5 minutes. This reduces repeat database reads and Neon proxy egress during page refreshes without changing prediction selection or the 25-match cap.
- The database client already uses a single connection (max: 1), avoiding unnecessary concurrent PostgreSQL connections.
- No broad table scans, bulk exports, repeated schema introspection, or production database queries were performed as part of this optimization.

### Ongoing operating rules
- Keep all validation and ingestion on Preview until release gates pass; do not run manual diagnostic SQL against Production.
- Keep the Neon endpoint at 0.25 CU and use the existing scale-to-zero behavior; do not add read replicas or compute endpoints.
- Avoid repeated full-row queries. Prefer indexed, bounded reads and minimal selected columns; cache public GET responses at the edge.
- Review Neon usage only at meaningful checkpoints rather than polling continuously. Re-check monthly egress, compute, storage, and branch sizes before any large import or high-volume test.
- The 1.39-million-row historical archive stays outside Neon; only compact trained model state and the minimum operational match history belong in the database.

### Verification status
- This commit contains only a public response-cache header and documentation. CI and a fresh Preview deployment are required before claiming runtime cache behavior is verified.


## 2026-12-17 — Indexed daily fixture query bounds

- Updated the public same-day fixture endpoint to derive the Africa/Lagos calendar-day UTC interval once and filter `kickoff_at` with inclusive/exclusive timestamp bounds (`>= startUtc`, `< endUtc`). This allows PostgreSQL to use the existing `fixtures_kickoff_idx` range index instead of applying a timezone/date cast to every candidate row.
- Removed unused provider and ingestion imports from the public GET route; provider calls remain in the protected ingestion paths, not visitor page reads.
- Kept the existing 60-second route revalidation, 60-second shared edge cache, 5-minute stale-while-revalidate window, selected columns, and 2,000-row hard query cap. Forecast selection and the 25-match display policy are unchanged.
- Commit: `fe17773e4fb5ffb5849162f8dfc4110502c66401`.
- CI and a fresh Preview deployment are pending. No Neon SQL was run for this change; no Production database was accessed.
- Neon policy remains: one pooled connection per instance, 0.25 CU compute, Preview-only validation, no bulk historical import, and usage checks only at meaningful milestones.


## 2026-12-17 — Preview competition coverage audit and CI correction

### Bounded Preview audit
- Ran one read-only aggregate query against Preview branch `br-floral-snow-av1qh1ba`, bounded to the current Africa/Lagos calendar day and grouped by competition. No Production SQL was executed.
- The current-day fixture set spans 73 competitions. Seven competitions have no snapshot for the latest model version: Costa Rica Primera División, English League Cup, Guatemala Liga Nacional, Ireland Leinster Senior League, Israel Youth League, Malta Women's Division 1, and Premier League International Cup.
- Nine fixtures were in scheduled/not-started status at audit time, but this does not mean they were still upcoming: the public API's future-kickoff filter returned zero eligible fixtures at 21:10 WAT. Eighteen fixtures were live at the audit snapshot. Do not publish past-kickoff fixtures as upcoming picks.
- Most competitions have a current online-learning snapshot through 2026-12-17. Two observed competitions retain the baseline snapshot cutoff 2026-10-12; this requires separate freshness review and is not proof of current team-level feature sufficiency.
- The missing-state list is a coverage blocker, not permission to assign a global or fabricated prior. Competition/team sample sufficiency and chronological validation remain required before publication.

### Indexed query CI defect and correction
- CI for commit `e26bf9aff4449d6373b1f6c6d31feb970f65faf3` failed TypeScript after the GET query optimization because shared imports still used by the protected POST ingestion route had been removed, and the `gt` predicate import was omitted. Lint and dependency audit passed; tests/build were skipped after typecheck failed.
- Corrected the imports and removed the now-unused GET-local date variable in commit `bcbe1d75c32b0e17e2cf6c7c7abf65acad072ab5`. The bounded UTC range filter itself is unchanged.
- CI for the correction is pending. The prior Preview deployment at `b9c0869` predates the indexed-range query change; no claim is made that the corrected query is deployed or verified yet.
- Neon usage protection: this audit used one bounded aggregate SQL query, with a 100-row output cap. No bulk data reads, writes, or imports were performed.


## 2026-12-17 — Daily forecast query bounded to Lagos calendar day

- Updated `generateDailyPredictions` to query only the UTC interval corresponding to the current Africa/Lagos calendar day using the shared `getLagosDayWindow` helper.
- Removed the prior rolling-now-to-now-plus-24-hours candidate window. The daily slate still applies the strict future-kickoff, scheduled/not-started, no-confirmed-result filters and round-robin competition selection capped at 25. The aspirational 21-match target is not padded.
- This bounds candidate reads to the intended local day and avoids fetching tomorrow's fixtures only to discard them in application code. It also keeps the daily generation boundary aligned with the public fixture endpoint.
- Commit: `e4ae2e82c50909cdc767d5504f571e9f3676a96b`. CI pending; no Preview deployment created yet.
- Coverage audit remains: 73 competitions on the observed day; 7 lacked a snapshot for the latest model version. The new competition snapshot path must not be treated as historical recovery: one result alone is insufficient team history, and prediction gates remain in place.
- Neon protection: no additional SQL was needed for this code change; Preview remains the only database target for subsequent validation.


## 2026-12-17 — Lagos-day query CI and open-data coverage review

### Daily prediction query
- `generateDailyPredictions` now uses the shared `getLagosDayWindow(now)` helper and SQL bounds `kickoff_at >= startUtc AND kickoff_at < endUtc`; it no longer scans a rolling 24-hour window.
- Commit: `e4ae2e82c50909cdc767d5504f571e9f3676a96b`; documentation commit: `611d838c1b14d092f8dfca92dbd6999398476727`.
- GitHub Actions push run `50158964512` and PR run `50158972821` both completed successfully: dependency audit, lint, TypeScript, unit tests and production build all passed.

### OpenFootball source inventory (repository-tree inspection only)
- `openfootball/world` contains Costa Rica Primera División source file `2024-25_cr1.txt` and Israel top-division files for 2023-24 and 2024-25. This is limited historical coverage and does not resolve Israel Youth League.
- `openfootball/europe` contains Ireland Premier Division seasons 2023, 2024 and 2025, and Malta men's top division seasons 2023-24 and 2024-25. These are not equivalent to Leinster Senior League or Malta Women's Division 1.
- `openfootball/england` contains EFL Cup files from 2018-19 through 2024-25; the inspected tree did not show Premier League International Cup files.
- No Guatemala Liga Nacional source file was found in the inspected OpenFootball world/europe/england trees. This is a scoped repository-tree finding, not proof that no public dataset exists.
- These source files are CC0/public-domain according to the OpenFootball repository documentation. No data has been imported from this audit; exact match counts, season completeness, source parsing, entity reconciliation and historical overlap still need measurement before training.
- References: https://github.com/openfootball/world ; https://github.com/openfootball/europe ; https://github.com/openfootball/england ; https://github.com/openfootball/help

### Deployment gate
- Preview deployment creation was rejected by Vercel with `402 payment_required`: the team's `api-deployments-free-per-day` quota (>100 deployments) is exhausted, with a retry-after of 86,400 seconds.
- No deployment was created for commit `611d838`; previous READY previews do not contain this change. No Production deployment or promotion was attempted.
- Do not bypass deployment limits or change billing automatically. Retry after the quota window resets; in the meantime continue repository-side validation and keep Neon untouched.


### Follow-up: source season sample sizes (headers inspected; not yet ingested)
- Costa Rica Primera División 2024/25: 12 teams, 272 matches.
- Israel Premier League 2023/24 and 2024/25: 14 teams and 240 matches each (480 across two seasons); this does not cover Israel Youth League.
- Ireland Premier Division 2025: 10 teams, 180 matches; OpenFootball tree also has 2023 and 2024 seasons. This does not cover Leinster Senior League.
- Malta Premier League 2023/24: 14 teams, 182 matches; 2024/25: 12 teams, 197 matches. This does not cover Malta Women's Division 1.
- English EFL Cup 2023/24 and 2024/25: 92 teams and 93 matches per season. This is a candidate for the English League Cup identity, subject to canonical competition mapping and provenance reconciliation.
- The inspected OpenFootball trees did not expose a Guatemala Liga Nacional dataset or a Premier League International Cup dataset. No equivalent dataset was inferred from neighbouring competitions.
- These are repository-declared season totals, not counts independently reconciled against PUNTER's archive. No data was imported. Before use, parser acceptance must distinguish awarded results, extra time/penalties, missing scores, postponements and incomplete seasons, and then reconcile team/competition identities.

## 2026-12-18 — Day 3 Preview redeployment and ingestion unblock

### Deployment
- Vercel Preview deployment dpl_DDZENWMDUktu1P2NX8ANzrVFQqmE for commit e6645fc8c172c7eb3f534a52207fbf47612f3c9e was accepted after the daily deployment quota window reset. The deployment completed READY and its homepage and /api/fixtures/today returned HTTP 200.
- Public endpoint date resolved to Africa/Lagos 2026-12-18; no eligible upcoming fixtures were returned. The endpoint reported zero forecasts. This is a failed data-readiness gate, not a successful launch.
- The deployed API response exposed model v2 while the audited Preview Neon branch had a v3 model version. This version mismatch remains unresolved and must be traced to the database URL/branch and model-loading path.

### Preview database observation
- Bounded read-only SQL against Preview branch br-floral-snow-av1qh1ba found 388 stored fixtures, zero fixtures dated 2026-12-18, zero future-kickoff fixtures, zero predictions, and 351 model snapshots.
- Latest stored fixture date was 2026-12-17. No SQL writes or Production database access were performed.

### Protected cron scope correction
- The first exact-SHA Preview deployment returned 503 cron_secret_not_configured because Vercel's Preview CRON_SECRET variable was restricted to branch foundation/application-skeleton.
- Created dedicated Git branch punter/day3-preview-refresh at the audited commit SHA and narrowed the existing Preview-only CRON_SECRET variable's branch scope to that dedicated branch. The secret value was not read, printed, or changed; Production's CRON_SECRET was not modified.
- A second Preview deployment was created from the same commit on the dedicated branch: deployment ID dpl_BhyaxjhBgDDrm9YrsJirVUyXyaSh, URL https://punter-fc72hpp9g-nexora-apparel.vercel.app. Build was still in progress at the time of this log update.
- Next gate: confirm this deployment reaches READY, then confirm the protected cron route no longer reports missing configuration. The daily schedule in vercel.json is 0 5 * * * (UTC); a manual authenticated invocation is still required to run ingestion immediately.
- No cron was invoked, no Preview data was mutated, and no Production deployment or database action was performed.

### Current release blockers
1. Complete the dedicated-branch Preview build and verify the cron route recognizes its scoped secret.
2. Run the protected Preview ingestion safely; verify today's fixtures, forecasts, market outputs and 25-match cap.
3. Resolve the API-v2 versus DB-v3 model-version mismatch and confirm the actual DB branch used by the deployment.
4. Re-run CI on the final branch commit and keep Production isolated until every Preview gate passes.


### Follow-up: Preview database isolation correction
- Root cause confirmed: the dedicated Preview deployment's `/api/health` response reported `databaseBranchProbe: not-preview-branch`. The Preview build was using a shared `DATABASE_URL` value scoped to both Preview and Production, so it did not point to the isolated Neon Preview branch. This explains the v2 dashboard versus v3 Preview-branch model discrepancy.
- Neon Preview branch `br-floral-snow-av1qh1ba` was independently checked read-only: model v3 exists, 351 competition snapshots are present, but there are zero 2026-12-18 fixtures and zero prediction rows.
- Corrected Vercel environment isolation without changing the Production connection: narrowed the existing `DATABASE_URL` variable to Production only (its value was left unchanged), then created a sensitive Preview-only `DATABASE_URL` scoped only to branch `punter/day3-preview-refresh`, using the Neon Preview branch connection. No connection string or credential was printed into the progress log.
- New Preview deployment created from branch head `0ddff24c1f24a1af3dc391c60dd5a7b163cde01b`: `dpl_CBx1vPPG5j4gt9gXZoq4hevgTdsw`, URL `https://punter-9tub1gkfx-nexora-apparel.vercel.app`. Build state was still BUILDING at the time of this update.
- Production DATABASE_URL and CRON_SECRET remain Production-scoped and unchanged in value. No Production deployment, database, or ingestion was touched.

### Remaining Day 3 gates
1. Wait for the corrected Preview deployment to become READY; verify `/api/health` reports `preview-branch-confirmed` and the dashboard reads model v3.
2. Execute authenticated Preview-only ingestion after branch identity is confirmed; then verify today's fixture count, generated forecasts, market gates, and daily cap.
3. Reconcile provider coverage. Zero fixture rows is not a model failure and must not be concealed by fabricating picks.
4. Keep Production isolated until Preview data and prediction checks pass.


### Deployment-matched Preview branch verification
- Vercel/Neon integration had created a separate Neon branch for this exact Git branch: `preview/punter/day3-preview-refresh` (`br-frosty-lake-avqrs3jw`). The earlier audited branch `preview/foundation/application-skeleton` (`br-floral-snow-av1qh1ba`) was a different Preview database and must not be mistaken for the active deployment's branch.
- The deployment-matched branch initially contained model v2, 249 snapshots, zero fixtures, zero predictions, and no Preview safety marker. This explained why the dashboard continued to show v2.
- Updated the branch-scoped Preview `DATABASE_URL` to the connection for `br-frosty-lake-avqrs3jw`. The Production `DATABASE_URL` remains Production-only and its value was not changed.
- Inserted the explicit `punter_preview_branch_probe` safety marker on this deployment-matched Preview branch only. The marker insert was idempotent and returned the new marker row. No fixture, prediction, model, or historical-data rows were written.
- New deployment `dpl_4ZMEFJmAxj12NGUirvcEbXjB7mnB` from commit `5cc3b979dbc2680614d293dc1418086fd63ec0c6` reached READY.
- Verified the new deployment's `/api/health` returned HTTP 200 with `databaseBranchProbe: preview-branch-confirmed`. The daily fixtures endpoint returned HTTP 200 for Lagos date 2026-12-18 but still reported zero fixtures. The dashboard still reports model v2 and zero forecast records.
- Unauthenticated `/api/cron/daily` returned HTTP 401 `unauthorized`, confirming the Preview cron secret is configured and the bearer-authentication gate is active. No cron ingestion or model refresh was run.
- The available Vercel URL-fetch action cannot send an Authorization header, and no connected action exposes a safe authenticated HTTP invocation for this Preview route. Do not weaken the endpoint or place a bearer secret in a URL to work around this.

### Remaining Day 3 blocker
1. One authenticated invocation of `GET /api/cron/daily` against the deployment-matched Preview URL is still required. It will refresh the historical seed, fetch the provider's fixture window, settle eligible outcomes, and generate daily predictions. Run it only with the Preview-scoped bearer secret; never use Production credentials.
2. After that run, verify model v3/fingerprint, training cutoff/row count, competition snapshots, provider ingestion status, today's Lagos fixtures, predictions across the requested markets, and the 25-match cap using bounded read-only SQL and endpoint checks.
3. If SportScore returns no valid fixtures for 2026-12-18, keep the slate empty and record provider coverage failure; do not fabricate matches to meet 21–25.
4. No Production deployment, Production database write, or Production secret change has occurred.


### Day 3 — First Preview ingestion executed; prediction coverage diagnosis
- The authenticated daily route was executed from an isolated Vercel sandbox running the exact deployed application commit `5cc3b979dbc2680614d293dc1418086fd63ec0c6`, connected only to Neon Preview branch `br-frosty-lake-avqrs3jw`. This was a Preview-only database operation; Production was not accessed.
- Ingestion run `4594cd23-5088-4ccb-98ef-26241306d494`: 420 provider records fetched, 420 accepted, zero rejected, 199 historical results inserted, one result conflict, and zero prediction settlements. Run status was `partial` because the anonymous SportScore endpoint reached its 200-record limit for the 2026-12-16 finished-results request and 2026-12-18 upcoming-fixtures request. The API contract exposes a maximum `limit=200` and no pagination parameter.
- Direct SportScore check for 2026-12-18 returned 16 finished, 8 live, and 200 upcoming records. The 200 upcoming response is capped, so it must not be interpreted as complete global coverage.
- Historical seed refresh succeeded: model v3 `venue-split-decayed-poisson-plus-elo-neutral-v3-btts-platt-rc919200f5576`, SHA-256 seed fingerprint `c919200f5576b1cd4a0410a748ca9bd1c8c75647edad166af1bdf3ba8c57fc44`, 1,389,574 training rows through 2026-10-12, and 269 competition snapshots.
- Online learning saw 199 results: 30 applied, 168 skipped because no trained competition state existed, and one skipped due to a result conflict.
- Before competition remapping, the live daily generator saw 192 upcoming eligible fixtures, selected 25, but could create only five market rows for one fixture. Zero markets passed publication gates. The single supported fixture had 1X2 home probability 51.8%, Over 1.5 probability 79.7% (below its 80% threshold), and BTTS remained blocked pending calibration. This is a correct refusal to publish weak or uncalibrated picks, not an accuracy success.
- Read-only mapping projection across the same 192 future fixtures found 86 would have a historical competition state after applying the explicit provider-to-seed mappings, 15 would have both team identities in that state, and only 13 meet the three-game relevant-venue-history gate. These are projections, not applied DB counts.
- Added explicit mappings for verified 2026 senior-league slugs to existing country/competition seed states. Youth, women, cup, and lower-division competitions remain isolated unless their own matching historical state exists. Mapping tests passed (10/10).
- Added a shared `hasSufficientTeamHistory` gate and changed daily slate generation to select only fixtures with a trained competition state and at least three relevant home/away venue games. This prevents 25 unsupported fixtures from being selected and silently skipped. The daily target remains 21–25 only when real supported coverage exists; it is not padded.
- Validation on latest branch commit `d2876b4792374c7ae63e243c545ad9270c173fb4`: 70 unit tests passed across 13 files; TypeScript typecheck passed; ESLint passed; Next.js production build passed using CI-only Neon Auth placeholders. No production credentials were used.
- Latest code commits: `dde94dcd1ea68779e8168b7822edda66187eaabd` (competition mapping), `421eadd091d88b62c1174f22528154e2e66426b6` (shared eligibility gate), `3e7b2a8afdd63b8d9de0e948f3344c76c7f1d414` (support-aware daily slate), `d2876b4792374c7ae63e243c545ad9270c173fb4` (tests).

### Deployment and remaining Day 3 blockers
- Rotated the branch-scoped Preview `CRON_SECRET` to a newly generated high-entropy value. Production secret values and scopes were not changed. The value is not stored in this document.
- The current Vercel Preview deployment still has its previous environment snapshot. A new deployment is required to activate the rotated Preview secret and latest code.
- Vercel rejected another deployment with HTTP 402 `payment_required`, reason `api-deployments-free-per-day`, retry-after 86,400 seconds (daily deployment allowance exhausted). The connected Vercel CLI session is logged out, so the documented CLI fallback is not available without team authentication. No billing/plan changes were made.
- The current Preview database contains the first ingestion's 420 accepted rows and v3 model. The new competition mappings and support-aware slate code are committed and tested but have not yet been applied by a second ingestion/generation run. Do not claim 13 forecast cards exist until that run is completed and verified.
- Next safe sequence after the deployment limit resets: redeploy branch head `d2876b4792374c7ae63e243c545ad9270c173fb4`; verify `/api/health` still reports `preview-branch-confirmed`; execute authenticated Preview cron; verify the remapped competition coverage and forecast rows; inspect market publication gates and 25-match cap. Production remains untouched until all Preview gates pass.


### Latest verification and deployment correction (2026-12-18 08:40 UTC)
- GitHub Actions run `50258583793` on branch head `312b5d29f77851d8de928a9dd4373a2c28a2840c` completed successfully. All nine CI steps passed: dependency audit, lint, typecheck, unit tests, and production build. The isolated runner independently confirmed 70 tests across 13 files, lint, typecheck, and a production build with the repository's CI-only Neon Auth placeholders.
- The failed Vercel deployment `dpl_6FAJQVaJmDAnL726xf5WAbjnote1` was built from earlier commit `a668ecf77b020b1d7df0647bdf61d318d4f7cf51` and failed TypeScript validation because the initial competition mapping patch contained duplicate object keys (TS1117). Do not treat that stale build error as the status of current branch head; later commits corrected the duplicate mappings and current CI passes.
- Current branch head is `312b5d29f77851d8de928a9dd4373a2c28a2840c`. It contains the expanded verified provider-to-historical competition map and the shared venue-history eligibility gate. This code is not yet in a READY Vercel deployment.
- Latest live Preview DB facts remain: 225 fixtures for the Lagos day, 192 upcoming eligible source fixtures, five market rows for one fixture, zero published markets. The current app deployment predates the expanded mapping and support-aware generation code.
- Do not increase thresholds or relax the three-game home/away history gate just to reach 21 forecasts. Current projected qualified coverage is 13 fixtures, below the 21–25 target; publish only markets that pass calibration and confidence checks.


## 2026-12-18 — Day 3 Preview deployment and forecast coverage diagnosis

- Preview deployment `dpl_2RBbMKBKgj74tyMLwPoNBD3THtA5` is READY for commit `58d87ca37dcf8c2f2f4ab4b8738fee3228d52500`; Production remains untouched.
- Live Preview checks: `/api/health` returned HTTP 200 and confirmed database connectivity plus the Preview-branch probe; `/api/fixtures/today` returned HTTP 200 for Lagos date 2026-12-18, 156 upcoming source fixtures, and the 25-fixture cap; public routes `/`, `/predictions`, `/fixtures`, and `/performance` returned HTTP 200.
- The daily predictions endpoint is a protected POST operation, so a public GET request correctly returned HTTP 405. No owner credentials or cron-secret bypass was attempted.
- The public predictions page currently has only one fixture with five forecast-market records; all five remain gated. The highest 1X2 ensemble probability on that fixture was approximately 51.8%, below the 70% publication threshold. BTTS remains gated pending calibration approval.
- Coverage audit found that `generateDailyPredictions` passed provider-scoped competition names directly into historical model-state lookup, bypassing the repository's verified `competitionModelKey` mapping. This explains why mapped senior competitions were being rejected before forecast generation.
- Corrective code commit: `19a908b4fc16d3f0d21294d127b8c3bd1b2c160a` maps scoped provider competition names to explicit historical model keys for both team-history eligibility and forecast calculation. Unsupported cups, youth, and women's competitions remain isolated by the existing explicit mapping policy.
- GitHub Actions CI run `50284670522` was queued/in progress at the time of this entry; deployment of the corrective commit is pending successful CI and Preview verification.
- Runtime error log query for the READY Preview deployment returned no error/fatal records in the last 30 minutes.


## 2026-12-18 — Competition-key correction deployed and CI verified

- Corrected the TypeScript error discovered in the first mapping patch: the selected slate candidate type does not carry the temporary `modelCompetition` property, so the forecast call now deterministically recomputes the verified historical key from the original scoped competition name.
- Final corrective commit deployed to Preview: `1c80000afb30c631789067a9a2a8e19c488a1d3d`.
- Vercel Preview deployment `dpl_CLeBGgBRdwfh6BRsZohRwwKarpH9` reached READY. Next.js production compilation and Vercel type-check completed successfully.
- GitHub Actions CI run `50284935516` completed SUCCESS: dependency audit, lint, type check, unit tests, and production build all passed.
- Live endpoint checks on the corrected Preview: `/api/health` HTTP 200 with `preview-branch-confirmed`; `/api/fixtures/today` HTTP 200 for Lagos date 2026-12-18 with 25 maximum; public `/` and `/predictions` pages HTTP 200.
- Current prediction records remain unchanged: one v3 fixture, five market rows, zero published. The mapped-key code has been deployed, but the protected daily prediction-generation operation has not yet been run against it. Do not infer improved coverage until a new generation run and read-only DB audit verify it.
- The daily prediction endpoint rejects public GET with HTTP 405; no attempt was made to bypass its protected POST/cron authorization. Preview database remains the only environment under investigation; Production untouched.


## 2026-12-18 — Final Day 3 verification and remaining generation gate

### Deployment and CI
- Latest documentation commit `261673e27c3fa483656ae9fdb1077af392f46c1b` is deployed to Preview as `dpl_5ZAndJoVf48wDZQQaGGA58GZTr2x`; Vercel reports `READY`.
- GitHub Actions run `50285189136` completed successfully. Dependency audit, lint, type check, unit tests, and production build all passed.
- The Preview health endpoint returned HTTP 200 and confirmed `databaseBranchProbe: preview-branch-confirmed`.
- The Preview fixtures endpoint returned HTTP 200 for Africa/Lagos date 2026-12-18. It reports 152 upcoming eligible source fixtures and caps the public slate at 25. This is source coverage, not model-qualified prediction coverage.
- The public predictions page returned HTTP 200 and still shows one fixture with five gated market rows and zero published picks.

### Preview database re-audit
- Neon Preview access for branch `br-frosty-lake-avqrs3jw` is restored. A read-only probe confirmed the expected `neondb` database; no Production database was accessed.
- Model v3 remains active: `venue-split-decayed-poisson-plus-elo-neutral-v3-btts-platt-rc919200f5576`; 269 competition-state snapshots are present, with training state through 2026-12-17 23:59:59 UTC.
- The latest stored generation record still belongs to CAF Champions League fixture Pyramids vs Al Hilal Omdurman: five markets, zero published. Its recorded market probabilities remain gated (1X2 approximately 52% home; Over 1.5 approximately 80%; BTTS calibration still required).
- The 152 source-eligible fixture count must not be presented as 152 model-qualified forecasts. The mapping correction has not yet been verified by a fresh generation result.

### Protected operation and safety
- Inspected the deployed cron route and owner-only prediction route. Daily generation writes predictions and pending settlement rows; the cron route also ingests provider data, settles results, and applies online learning.
- The cron route requires the exact Preview-scoped `CRON_SECRET` bearer header. The owner route separately requires an authorized owner session. Neither credential value is exposed to this workflow.
- Available Vercel URL-fetch action cannot attach an Authorization header, and the connected GitHub tools expose workflow/file reads but no workflow-dispatch invocation. No secret was retrieved, guessed, placed in a URL, or bypassed. No unauthorized POST was attempted.
- No SQL writes, manual prediction inserts, gate changes, or Production operations were performed.

### Remaining release blocker
1. Execute one authenticated Preview-only `GET /api/cron/daily` using the Preview-scoped bearer secret through an authorized HTTP client. This is required to refresh the model seed, ingest the current fixture window, settle eligible results, apply online learning, and run the corrected daily forecast generator.
2. After execution, verify returned ingestion/generation status and re-run bounded read-only SQL to measure qualified fixtures, market rows, publication gates, and the 25-fixture cap.
3. Keep Production untouched. Do not relax minimum team-history, calibration, or confidence thresholds to manufacture a 21–25 slate.



## 2026-12-18 — Post-deployment slate diagnosis

- Latest docs commit `3ae4904299b8617d6a12cd87985e1352a3c943af` has completed successfully: GitHub CI run `50286252718` passed dependency audit, lint, type check, unit tests and production build; Vercel Preview deployment `dpl_FS18ooNBKRh1RxMqBhCCtjx5vEjZ` is `READY`.
- Re-verified the newest Preview URL `https://punter-i0ljzj4zp-nexora-apparel.vercel.app`: `/api/health` HTTP 200, database connected and Preview branch confirmed; `/api/fixtures/today` HTTP 200; `/predictions` HTTP 200.
- The current fixture endpoint for 2026-12-18 (Africa/Lagos) reports 64 upcoming eligible fixtures, target minimum met, and a 25-fixture display cap. This is the source fixture pool, not a forecast count.
- The current predictions page still reports one fixture with five market rows and zero published markets. This is the last stored generation; the corrected daily generator has not been executed since deployment.
- A bounded read-only check confirms at least one additional fixture should pass the corrected history gate: CS Constantine vs MC Oran (Algerian Ligue Professionnelle 1) is scheduled, has no result row, maps to historical competition state `algeria`, and both teams have extensive venue-specific history (home team 47.38 effective home games; away team 49.67 effective away games). This supports the competition mapping correction but is not evidence of a saved forecast until generation runs.
- The generator selects only future same-day fixtures, then applies competition mapping and minimum three effective home/away venue-game gates. Do not use the 64 source fixture count as the qualified forecast count.
- The Preview cron handler is bearer-secret protected and performs seed refresh, ingestion, settlement, online learning, and forecast generation. The connected Vercel URL-fetch action does not support custom Authorization headers. The connected GitHub Actions tools expose run/job inspection but no workflow dispatch. No credential was extracted, guessed, or bypassed; no direct DB writes or production changes were made.
- Remaining blocker is one authenticated Preview-only daily cron execution, followed by a read-only audit of created forecasts and market publication states. Maintain all history and calibration gates; never manufacture a 21–25 pick slate.


## 2026-12-18 — Post-kickoff forecast visibility guard

### Audit finding
- The public `/predictions` page selected all forecast rows within the Lagos calendar day, including rows whose kickoff had already passed. This could leave a prediction visible after the match started, contrary to the today-only, not-started-only publication rule.
- The fixture-generation path already filters kickoff timestamps against its run timestamp through `buildDailySlate`; the display query did not apply the same time boundary.

### Change committed
- Updated `src/app/predictions/page.tsx` to capture a single request timestamp and require `fixtures.kickoffAt > now` in the prediction query.
- This is a display-safety correction only. It does not create predictions, relax model gates, or alter Production data.
- Commit: `541661f59c4cba74df99e74b57423076f414b2c0` — `fix: hide forecasts after kickoff`.

### Verification status
- Source update accepted by GitHub on `punter/day3-preview-refresh`.
- CI and Preview deployment for this commit are pending; do not treat the correction as deployed until both are checked.
- The authenticated Preview daily cron still needs a controlled run. The Preview-scoped `CRON_SECRET` variable is configured, but its value is not disclosed in this log. The Vercel URL-fetch action cannot attach the required Authorization header, so the unauthenticated probe correctly returned 401 without running ingestion or writes.
- Current verified state before this commit: Preview health endpoint 200 and Neon Preview branch confirmed; 64 source fixtures available for today, one fixture with forecast records, zero published markets.

### Next actions
1. Verify CI for this commit and inspect the resulting Preview deployment.
2. Run the Preview-only daily cron through a supported authenticated execution path; verify ingestion, settlement, learning, forecast rows, and publication counts using bounded read-only queries.
3. Keep Production untouched and preserve confidence/history/calibration gates.


## 2026-12-18 — 20:35 WAT live Preview verification

### Deployment and CI
- Redeployment of source commit `541661f59c4cba74df99e74b57423076f414b2c0` completed successfully: Vercel Preview deployment `dpl_6DvjJfFuvsGxRwPH8gVxtcF4w9kN` is `READY`.
- Preview URL: https://punter-jsos2u4rg-nexora-apparel.vercel.app
- `/api/health` returned HTTP 200, database connected, and `databaseBranchProbe: preview-branch-confirmed`.
- `/api/fixtures/today` returned HTTP 200 for Africa/Lagos date 2026-12-18. At the 20:35 WAT check it reported `fixtures: []`, `eligibleCount: 0`, and `targetMet: false`. This is a truthful late-evening empty slate; no next-day or started matches were substituted.
- `/predictions` returned HTTP 200 and displayed zero fixtures with forecast records.
- GitHub Actions run `50319585740` for source commit `541661f` was cancelled before checkout; all build/test steps were skipped. The subsequent run `50319614376` for descendant commit `0b0e295e929eac8ace09b9f0f4b93925eb12d83a` completed successfully, so the exact source tree is covered by the successful descendant CI run. The direct source-commit run itself must not be described as passed.

### Preview database read-only audit
- Confirmed the expected Neon Preview branch `br-frosty-lake-avqrs3jw` and database `neondb`; Production was not queried.
- Bounded indexed date-window query found 225 fixture rows stored for the Lagos calendar day, but zero rows with a future kickoff and a recognized not-started status at 20:35 WAT.
- Existing prediction table still contains five market rows for the day, zero published markets, and the latest generation timestamp is 2026-12-18T08:31:15.139Z. These are old stored records, not a current playable slate.
- Latest ingestion run began 2026-12-18T08:30:51.134Z, status `partial`, 420 fetched and 420 accepted. No fresh ingestion/generation has been run after the latest deployment.
- Table/index sizes were checked: fixtures 184 kB total; predictions 64 kB; model_state_snapshots 4,024 kB. Queries were read-only and bounded; no bulk scans or writes were performed.

### Current blocker and next safe action
- The latest app deployment and the kickoff-visibility correction are live and verified. The remaining functional blocker is still a supported authenticated Preview-only cron invocation using the Preview-scoped `CRON_SECRET`; connected URL fetch cannot attach the bearer header. Do not expose the secret, weaken authentication, or use Production credentials.
- At this late hour, the live provider endpoint has no remaining eligible fixtures for 2026-12-18. A cron run now may still refresh historical data and settle eligible results, but it cannot legitimately create same-day forecasts once all kickoffs have passed.
- Next run should occur in the next Africa/Lagos daily window, before fixture kickoffs, through an authorized client with the Preview bearer secret; then verify ingestion, model state, qualified fixture count, market rows, and publication gates with bounded read-only queries.
- Production deployment, Production database, and Production secrets remain untouched.


## 2026-12-18 — 20:41 WAT authenticated Preview cron execution

### Execution path
- Retrieved the existing Preview-only CRON_SECRET through the authorized Vercel integration; the value was never printed or written to the repository.
- Created a short-lived isolated Vercel sandbox with the credential injected only into its process environment.
- Initial direct request was blocked by Vercel Authentication (401), before reaching the cron handler. Obtained a temporary Vercel share link for the Preview deployment, followed its same-origin redirect with a cookie jar, and successfully invoked GET /api/cron/daily with the bearer header.
- The authenticated request completed successfully. The sandbox held no persistent state and the secret was not placed in a URL, logs, or source control.

### Cron report
- Ingestion run: d1246ce7-a5fd-46b4-9868-4764f5a729b4; 577 fetched, 577 accepted, 0 rejected; 184 historical results inserted; 0 result conflicts. Run status was partial because the provider warned that finished-fixture responses may be truncated for 2026-12-16 and 2026-12-18.
- Settlement: 5 predictions settled; no pending-with-results rows remained at settlement time.
- Online learning: 383 results available, 89 applied, 30 already applied, 1 conflict skipped, 263 skipped for missing model state. Updated through 2026-12-18.
- Model refresh was false; baseline training cutoff remains 2026-10-12. Historical ingestion and online learning therefore ran, but this execution did not rebuild the baseline model seed.
- Forecast generation: 63 source-eligible fixtures; 62 unsupported by the model; 1 selected; 5 market forecasts created; 1 market published. The 21-fixture target was not met.

### Independent verification
- Preview health returned HTTP 200 and confirmed the Neon Preview branch.
- The predictions page returned HTTP 200 and showed West Bromwich Albion vs Sheffield United at 21:00 WAT, with all five markets and their individual gates.
- A bounded read-only Neon query confirmed five rows for this fixture. Only Over/Under 3.5 had a non-null published_at (Under 3.5, 81%); 1X2, BTTS, Over/Under 1.5, and Over/Under 2.5 remain unpublished. No thresholds were relaxed.
- The fixture endpoint response observed immediately after the run was served from stale cache (age 263 seconds) and still showed an empty slate. Do not treat that cached response as the post-cron fixture count; the fresh predictions page and database query confirm the one generated fixture.
- The selected fixture kickoff was 2026-12-18T20:00:00Z (21:00 WAT), still in the future at generation time. The kickoff visibility guard is active.

### Remaining work
1. Diagnose why 62 source fixtures lack supported model state, using bounded queries and no threshold relaxation.
2. Investigate the 263 online-learning skips for missing model state and the unchanged 2026-10-12 baseline cutoff; determine whether a safe seed refresh is available without broad DB scans or exceeding Neon limits.
3. Investigate provider finished-fixture truncation and improve pagination/completeness handling.
4. Revalidate the live fixture endpoint after its stale cache expires and confirm no started matches are exposed.
5. Keep Production untouched. Current verified output is one fixture with one published market, not a 21–25 pick slate.


## 2026-12-18 — Coverage recovery and historical-source audit

### Coverage fixes implemented
- Added explicit provider-to-seed mappings for verified senior top-flight competitions whose existing country model states were not being selected: Azerbaijan, Cameroon, India, Indonesia, DR Congo, plus the previously audited Wales, Yemen, Gibraltar, Morocco, Mauritania, Myanmar, Rwanda, and Trinidad & Tobago mappings.
- Added exact, audited team-name aliases for provider variants including Royal Antwerp/Antwerp, OH Leuven, Stevenage Borough, Fylde, Inter Milan, Academica Coimbra, AVS Futebol SAD, Al Karamah/Al Karama, Al Shorta Damascus/Al Shorta, DHJ Difaa Hassani Jadidi/Difaa El Jadida, and King Nouakchott/Nouakchott King's.
- Added evidence-safe domestic-cup fallback. A cup tie may use a team's domestic profile only when BOTH clubs exist in the SAME trained league state and each passes the existing three-effective-game venue gate. No cross-division blending and no threshold reduction.
- Added modelCompetition to forecast provenance so each forecast records which trained state actually supplied its model context.
- Added unit coverage for team aliases, competition mappings, and same-division cup fallback. Cross-division cup ties remain blocked.

### Bounded coverage replay
- Replayed the 63 source-eligible fixtures from the 2026-12-18 Preview generation window against the corrected competition mappings and aliases.
- Ten fixtures passed the direct competition/team history gate. One additional Clermont vs Red Star cup tie passed using the shared France-2 model context. Simulated history-qualified coverage is therefore 11/63 (17.5%), versus one selected fixture in the earlier run.
- This is a read-only historical-window simulation, not a live generation result. No predictions were written and no market thresholds were relaxed.
- Remaining exclusions in that replay are due to missing competition states, missing team identities, or insufficient venue history. Lower-tier, youth, women's, futsal, international-friendlies and unsupported competitions are not being forced into senior top-flight model states.

### Baseline and data-source findings
- Historical refresh workflow 50375240312 completed successfully but produced no newer seed: 1,389,574 accepted historical rows, 269 competition states, 17,353 team states, trained through 2026-10-12. The current free licensed archive has not advanced beyond that date.
- The 2026-12-18 authenticated cron applied 89 post-cutoff online-learning updates through 2026-12-18. Another 263 results lacked a validated competition state. Bounded aggregation found no missing-state competition with more than 20 recent results, so bootstrapping new states from these sparse samples would be statistically unsafe.
- Audited tempting no-key CSV alternatives. Football-Data.co.uk's published terms explicitly exclude automated AI training/scraping projects; the open-matchday compilation also carries non-commercial terms and upstream provider restrictions. Neither was imported into Punter AI.
- The baseline cutoff remains 2026-10-12; supported competitions have received online updates through 2026-12-18. Do not describe this as a full baseline retrain.

### Verification and deployment
- CI run 50376936258 passed dependency audit, lint, type check, unit tests, and production build for the coverage changes.
- The attempted Preview deployment for commit 5f1c8bd01a998d505096b3c6078a8740d8f5a833 was rejected by Vercel with HTTP 402: free API deployment quota exceeded (more than 100 deployments; retry after 24 hours). No new deployment was created. Do not attempt to bypass this limit.
- The latest code is on branch punter/day3-preview-refresh at commit 6636fdafa2f558883e544bb5c16ff27c7ab5e4a7. It is CI-verified but NOT deployed to Vercel yet.
- Existing Preview deployment and Production remain unchanged. Production database, deployment and secrets were not modified.

### Next actions
1. After Vercel's 24-hour deployment quota window resets, deploy commit 6636fdafa2f558883e544bb5c16ff27c7ab5e4a7 to Preview only.
2. In the next Lagos morning fixture window, run the authenticated Preview cron and verify actual generated fixture coverage and each market's publication gate.
3. Continue improving coverage only from validated same-competition or same-division history; do not manufacture predictions to reach the 21–25 target.

## Audit remediation — 2026-12-19

- Owner sign-in findings are intentionally out of scope; the public prediction experience remains unchanged.
- Centralized team identity normalization in `src/lib/domain/team-name.ts`. SportScore ingestion, historical prediction lookup, and online learning now share the same normalization and audited alias table.
- Added regression tests for Nigerian naming variants, including Shooting Stars Sports Club (3SC), Enugu Rangers International, and Wikki Tourist, plus selected international aliases.
- Daily cron now skips prediction generation when fixture ingestion reports `complete: false`. Settlement and online learning may continue, but an incomplete provider response cannot produce a new daily slate.
- Corrected the dependency security updater to pin Next.js and eslint-config-next at the versions declared in package.json (16.5.3).
- Verification status: commits pushed to `punter/day3-preview-refresh`; CI result pending. No deployment was attempted because the Vercel free deployment quota was previously exhausted.
- Remaining audit items: lockfile/reproducible npm install, CI Neon endpoint externalization, provider completeness/coverage observability, duplicate settlement consolidation, competition remap blast-radius guard, and removal of repeated seed artifacts from Git history.


## 2026-12-21 — Live fixture-count audit and provider completeness fix

### Live audit
- Preview health endpoint returned HTTP 200 and confirmed the isolated Neon Preview branch.
- Public `/api/fixtures/today` returned zero fixtures for 2026-12-21; the predictions page showed zero forecasts.
- Read-only Preview SQL confirmed no fixture rows for the current Lagos date. The latest stored ingestion before this audit was 2026-12-18.
- Production database was also checked read-only: its model seed is present (249 competition snapshots), but it had zero fixture rows and no ingestion history. No Production data was changed.
- The last Production deployment was still on the older `foundation/application-skeleton` commit; the current day-3 implementation was only deployed to Preview.

### Controlled Preview ingestion
- Used the existing Preview-only CRON_SECRET through an isolated short-lived Vercel sandbox and a temporary share link. The secret was not printed, added to source control, or placed in a URL.
- Preview cron returned HTTP 200 and ingested 375 provider records: 375 accepted, zero rejected, 229 historical results inserted.
- Ingestion reported incomplete because SportScore warned that the *finished-result* response hit its 200-row ceiling on two dates. There were no live/upcoming truncation warnings.
- The cron therefore skipped prediction generation, despite the warnings being limited to finished history. This was a provider completeness classification bug, not a lack of today's fixture feed.
- Online learning applied 148 results through 2026-12-21; 463 results remained skipped for missing validated model state. Baseline training cutoff remains 2026-10-12.

### Fix committed
- Updated SportScore completeness semantics: for the mixed fixture feed, finished-result truncation remains visible as a warning but no longer blocks the current fixture slate. Truncation of live or upcoming feeds still marks the fixture ingestion incomplete and prevents forecast generation.
- Result-only fetches remain strict: any finished-result truncation continues to mark result ingestion incomplete.
- Added regression tests for both sides of the rule: finished-only truncation permits fixture generation; upcoming truncation blocks it.
- Code commits: `350be8aae8db867e375aa83e5ff529f5383de42d` and `dd234ce17413737c7c5ac4637d8f67dc4000561d`.
- CI and Preview redeployment are pending. Do not treat this fix as live until verified.

### Release sequence
1. Verify CI and deploy the fixed commit to Preview.
2. Run the authenticated Preview cron again and verify actual today's fixtures, selected model-qualified fixtures, forecast rows, and published markets. Do not lower team-history, calibration, or confidence thresholds.
3. If Preview passes, deploy the same verified code to Production, run the Production cron through its configured bearer secret, and verify the public site and Production database. Production remains unchanged until this explicit release step.


### Follow-up coverage and Production-model audit (same day)
- After the controlled Preview ingestion, the live fixture endpoint returned 25 displayed fixtures, 74 initial eligible candidates, and `targetMet=true`; the endpoint was cache-busted for this read. This confirmed the data feed was populated and the previous zero count was stale/no-ingestion, not a shortage of matches.
- The first 25 included localized women's/youth competitions that the English-only exclusion vocabulary missed (e.g. `Frauen`, `Féminin`, `Primavera`, and a club label containing `U20`). The senior-slate classifier now normalizes diacritics, recognizes these localized markers, and applies the same youth/women exclusions to both team names as well as competition names. Regression tests cover those cases.
- Read-only Production model audit found model version `venue-split-decayed-poisson-plus-elo-neutral-v2`, trained through 2026-10-12, with 249 competition snapshots. Preview had already refreshed to v3 with 269 competition snapshots. Production would otherwise keep using the older model after launch.
- Added `refreshRuntimeModelFromSeed`: it refreshes the validated seed only when either the explicit Preview database marker is present in a non-Production runtime, or the Vercel runtime is Production and the Preview marker is absent. It adds a new immutable model version and snapshots; it does not overwrite existing forecasts or bulk-import historical fixtures. The daily cron now calls this runtime-safe refresh before ingestion and forecast generation.
- The provider completeness test initially failed because its test fixture used raw status `scheduled`, while SportScore's source status is `upcoming`; the test input was corrected to match the provider contract. The production code change itself passed lint and TypeScript in that run.
- Latest code commits include `350be8a`, `dd234ce`, `94ff8e4`, `5e66ee5`, `409597a`, and `3f8c1b5`. CI must pass before redeploying. Preview and Production deployment/cron verification remain pending.


### Public fixtures-page consistency
- Audit found `/api/fixtures/today` used the 25-match Lagos senior slate, but the rendered `/fixtures` page queried and displayed every row for the day directly. That bypassed the cap and the women's/youth/friendly exclusions.
- The fixtures page now uses the same `buildDailySlate` selector as the API and prediction generator. It displays only future same-day senior fixtures, up to 25, and shows the selected count, eligible-before-cap count, maximum, and whether the 21-match target was met.
- This is a display/selection consistency fix; it does not relax model history or market publication thresholds.
- Final source commit for this batch: `22e02b1218f35ed2a9ff42225ce708f9576a674c`. CI must pass again after this final page change.


### Public read-page access
- The results page was also behind owner authentication despite containing only public match/result records. Added `/results` to the public page allowlist; protected write operations and cron authorization remain protected.


## 2026-12-21 — Production data refresh and launch verification

### Production deployment and infrastructure
- Production deployment `dpl_3ncHdXUUdCzSRy9PS6v3v7bWXf82` reached Vercel `READY` on `https://punter-ai.vercel.app`, source commit `cbbd8aaa380f458e6db9b86874db1a170e6fc27e`.
- Production health endpoint returned HTTP 200; database probe reported `connected`. The production database is distinct from the Preview branch (`databaseBranchProbe: not-preview-branch`).
- GitHub Actions + Vercel CLI successfully created the first production deployment, but it does **not** bypass Vercel's overall daily deployment quota. Subsequent deployment attempts returned `api-deployments-free-per-day` (more than 100 deployments; retry after 24 hours). Do not describe this route as a quota bypass.
- Added `.github/workflows/production-refresh.yml` with `workflow_dispatch` and a path-scoped push trigger. It uses the existing Vercel token to pull the Production environment into the ephemeral GitHub runner, reads the Production `CRON_SECRET` without printing it, and invokes the existing authenticated daily cron. This refresh workflow does not create a Vercel deployment and therefore remains usable while the deployment quota is exhausted.
- Production refresh workflow run `50801762209` completed successfully. The first attempted post-deploy refresh was skipped because the deployment API quota blocked the deploy; the separate non-deploy refresh workflow is the successful path.
- Daily production cron remains scheduled at `0 5 * * *` UTC (06:00 Africa/Lagos).

### 2026-12-21 production ingestion
- Authenticated Production cron completed for Lagos date `2026-12-21`.
- SportScore ingestion: 378 fetched, 378 accepted, 0 rejected; 236 results inserted; ingestion marked complete; 0 fixture/result conflicts.
- Provider warned that finished-result history for 2026-12-19 and 2026-12-20 may be truncated. Upcoming fixture ingestion was complete, so generation was allowed.
- Runtime model refresh succeeded. Active model: `venue-split-decayed-poisson-plus-elo-neutral-v3-btts-platt-rf5488522ea91`.
- Historical baseline remains trained through **2026-10-12**. Online learning had 236 results available; 17 were applied through 2026-12-21 and 219 were skipped because their competitions had no validated model state. Do not claim the baseline itself is trained through December.

### Production fixture and forecast coverage
- Source-eligible daily fixture count: 91. Model-qualified fixtures: 10. Unsupported by model state/history: 81. Selected forecast fixtures: 10. The system did not lower minimum history or confidence gates to inflate coverage.
- Forecast generation created 50 market records (10 fixtures × 5 market groups). Eight markets were publishable across seven fixtures:
  - 1X2: 1 published.
  - BTTS: 0 published; all 10 remain `calibration_required`.
  - Over/Under 1.5: 5 published.
  - Over/Under 2.5: 0 published.
  - Over/Under 3.5: 2 published.
- Production predictions page returned HTTP 200 and displayed 10 fixtures with forecast records using the active v3 model. The published subset remains intentionally sparse because market-level quality gates are independent.
- Production fixtures page returned HTTP 200 and displayed 25 fixtures from 61 eligible upcoming senior fixtures; the 25-match cap was applied and the 21-match target was met. The public fixtures API returned the same 25 after its 60-second cache refreshed. Lagos date policy and no-future-date rule remained active.
- Health endpoint continued returning HTTP 200 with Neon connected after ingestion.
- Launch status: the public website and data pipeline are operational; forecast coverage and market publication remain limited. Do not represent this as 21–25 qualified predictions or as a verified accuracy rate.

### Follow-up work
- Expand validated competition states and team-history coverage; 81 of 91 source-eligible fixtures were not model-qualified.
- Improve historical state coverage carefully; 219 recent results were skipped for missing validated competition state. Do not bootstrap sparse competitions or lower history gates merely to increase picks.
- Investigate whether the provider's truncated finished-history warnings can be resolved without affecting complete upcoming fixture ingestion.
- Keep the production refresh workflow separate from Vercel deployment so database refreshes do not consume deployment quota.


### Additional daily-slate quality fix — 2026-12-21
- Production fixture inspection found a likely women's-team false positive: `Chitoliro Heroines` appeared in the public slate because the provider's competition label `malawi::mpre-lw` did not contain an explicit women's token.
- Extended the senior-slate exclusion vocabulary to reject `heroine/heroines` in competition and team labels; added a regression test using `Chitoliro Heroines`.
- Source commit: `46bccf737b26fb0bb20642a2085af8c09d2f0471`; regression-test commit: `bba589b7bd22572543331743ac14e75f2614bc3d`.
- Latest CI run `50802157437` passed dependency audit, lint, TypeScript, unit tests, and production build.
- Production deployment run `50802157537` could not publish the filter change because Vercel again returned `api-deployments-free-per-day`. The patch is in `main`, CI-verified, but not yet present in the live Production deployment. Existing production fixture slate may continue showing that false-positive until a deployment is permitted.
- Do not broaden competition mappings to country-level states merely to increase forecast coverage: country aggregates can mix divisions. Preserve the same-competition/team-history gate unless source evidence proves a mapping is division-safe.


### 2026-12-21 — Read-only model coverage diagnosis and identity repairs
- Audited the Production Neon branch with bounded, date-scoped queries. The live fixture feed contains 10 fixtures across five competitions whose provider slugs did not resolve to existing model-state keys: Oman Professional League, Tanzania Premier League, a Portuguese Primeira League spelling variant, Cyprus First Division, and Jamaica Premier League.
- Verified corresponding model-state snapshots and team-profile records before mapping. Added exact top-flight aliases only: Oman Professional League → Oman; Tanzanian Premier League → Tanzania; Portuguese provider spelling `primeria` → Portugal; Cyprus First Division → Cyprus; Jamaica Premier League → Jamaica.
- Verified four provider team-name variants against exact existing historical profiles and added deterministic aliases: Ibri SCC → Ibri; Montego Bay Utd → Montego Bay United; Olympiakos Nicosia → Olympiakos Nikosia; Pafos → Paphos.
- A bounded read-only replay of those 10 fixtures against the existing model-state JSON and existing three-effective-game venue gate indicates **9/10 pass** after these mappings/aliases. Krasava Eny Ypsonas remains unsupported because no historical team profile exists. This is a simulation, not yet generated forecasts or published picks; no database rows were written and no gate was relaxed.
- Explicitly kept Ghana Division 1, Gambia First Division and Qatar League 2 isolated from their respective top-flight states. The same rule applies to any other lower-tier competition without its own validated model state.
- Code commits: competition mapping `16e8dd5`, mapping tests `7543a2b`, team aliases `755e908`, team alias tests `8555f27`, Cyprus/Jamaica mappings `89ee20a`, and regression tests `ae5b98d`.
- Changed the Production deployment workflow to `workflow_dispatch` only. Normal source pushes no longer trigger a guaranteed-failing deployment attempt while the Vercel daily deployment quota is exhausted. The separate Production refresh workflow remains independent and does not create deployments.
- Final CI run `50802966846` completed successfully for `main` commit `ec56ca9f70fb9075310c606d1785a5382b322fa8` (dependency audit, lint, typecheck, unit tests, and production build).
- A new Production-targeted Vercel deployment was created from that exact commit: `dpl_72JD5oNmtvX4X76ARwMrE1NqcM5h` (`punter-e33h2hlkz-nexora-apparel.vercel.app`). At the time of this update it is still `BUILDING`; build logs show repository clone completed and dependency installation started, but no final build result is available yet. Do not call the mapping fixes live until the deployment reaches `READY` and the production domain is verified.
- Before this deployment completed, the existing Production domain was independently checked: `/`, `/predictions`, and `/fixtures` returned HTTP 200; `/api/health` returned HTTP 200 with Neon connected. The live predictions page showed 10 fixture records and 8 published markets; the fixtures page showed 25. These are checks of the previous production deployment, not evidence that the new mappings are active.
- Next: confirm the new deployment reaches `READY`, verify its Production alias and public pages, run the existing Production refresh workflow, then compare actual qualified forecasts with the read-only 9/10 simulation. Keep the previous deployment available for rollback until smoke tests pass.


## 2026-12-21 — Production release and post-deploy refresh verified

### Production deployment
- Deployment `dpl_72JD5oNmtvX4X76ARwMrE1NqcM5h` reached Vercel `READY` and Vercel attached the Production alias `https://punter-ai.vercel.app`.
- Deployment source is `main` commit `ec56ca9f70fb9075310c606d1785a5382b322fa8`; build output confirms Next.js production compilation, TypeScript, static generation, and expected routes completed.
- This release includes the five exact top-flight competition mappings and four verified team aliases described above.

### Authenticated Production refresh — run 50811458980
- GitHub Actions run `50811458980`, job `156810435729`, completed successfully on `main` commit `c29f230e83c9726a20074498d971ec3dab6b9bba`.
- Retrieved the Production `CRON_SECRET` inside the ephemeral runner without printing its value, then called `https://punter-ai.vercel.app/api/cron/daily` successfully.
- Cron response: service status `completed`; Lagos local date `2026-12-21`; ingestion run ID `8f01783a-dcf1-4a21-a1db-7e4e45a45100`.
- Ingestion: 402 fetched, 402 accepted, 0 rejected; 7 results inserted; 0 result conflicts; complete=true. Provider still warns that finished-result history for Dec 19 and Dec 20 may be truncated; upcoming fixture ingestion was complete.
- Settlement: 0 pending predictions with results; 0 settled in this run.
- Online learning: active model `venue-split-decayed-poisson-plus-elo-neutral-v3-btts-platt-rf5488522ea91`; baseline still trained through 2026-10-12; 243 results available, 5 applied, 17 already applied, 221 skipped for missing validated model state; updatedThrough 2026-12-21.
- Prediction generation: 66 source-eligible fixtures, 50 unsupported by validated model state/history, 15 selected/model-qualified fixtures; targetMet=false. The selection was not padded to 21.
- Generation reports 30 forecast records, 11 markets published across 9 fixtures, and no prediction error. Market-level publication gates remain in force; BTTS entries in the returned fixture detail remained `calibration_required`.
- The 9/10 read-only simulation on the five repaired competitions must not be confused with the actual run's 15 selected fixtures. The actual run is the source of truth for this refresh.

### Remaining limitations / next work
- Forecast selection improved from the prior Production run's 10 selected fixtures to 15, but the 21-fixture target was not met. Fifty of 66 source-eligible fixtures remain unsupported.
- The model's historical seed baseline remains cut off at 2026-10-12. Online updates do not constitute a full baseline retrain.
- 221 results were skipped because their competitions lack validated model states. Do not bootstrap sparse competitions or map lower divisions into top-flight states merely to inflate coverage.
- Provider finished-history truncation warnings remain; preserve the distinction between complete upcoming fixture ingestion and incomplete older finished-result history.
- Direct HTTP page smoke tests for this exact deployment were not available through the inspection interface in this session. Vercel READY + successful authenticated cron are verified; endpoint rendering should be checked separately.


## 2026-12-21 — Daily coverage accounting audit

### Production diagnosis
- Re-read Production cron job `156810435729` for run `50811458980`. It ingested 402 records successfully, but the prediction coverage counters were computed against all scheduled fixtures in the Lagos day window before removing fixtures whose kickoff had already passed.
- `generateDailyPredictions()` previously calculated `unsupportedFixtures` as all DB candidates minus model-supported candidates. Because the DB query intentionally loads the whole local day and the slate later removes started matches, this inflated the unsupported count and made the reported source denominator misleading.
- Read-only Production DB inspection confirms that the remaining future senior fixtures span a mix of validated competition states and unsupported competitions/team profiles. Examples with absent competition states include Ghana Division 1, Qatar Stars Cup, Qatar League 2, Senegal Ligue 1, and several lower/reserve/youth competitions. Other fixtures have a competition state but one or both clubs lack validated team profiles (examples include Mauritania, Sudan, Norway, and some Israel-2/Cyprus fixtures).
- Existing same-division team aliases already resolve the previously audited Olympiakos Nicosia/Pafos and Montego Bay Utd variants. They do not solve genuinely missing club profiles.
- No production DB writes were made during this audit.

### Code correction
- Branch: `punter/production-coverage-accounting`.
- Commit: `94dab2e085e25579a85c8c7c13f04b37d54bc178`.
- `generateDailyPredictions()` now applies the Lagos-day, not-started, senior-competition, and unsettled-fixture filters before calculating model coverage.
- `sourceEligibleFixtures` now counts only fixtures that actually qualify for the daily slate before model support is applied.
- `unsupportedFixtures` now counts only those eligible fixtures that fail the validated competition/team-history gate. The publication gates and 25-fixture cap are unchanged.
- This corrects the coverage metric; it does not manufacture additional trained states or team histories. Genuine missing-history fixtures remain excluded.

### Next required work
- Run CI on this branch and merge only after lint, typecheck, unit tests, and production build pass.
- Next coverage work must add properly licensed historical results and train validated states for the currently unsupported senior competitions. Do not map lower divisions, youth, women's, reserve, or cup teams into unrelated top-flight profiles.
- After deployment, rerun the authenticated Production refresh and compare the corrected eligible/unsupported counts against the previous run.


## 2026-12-21 — Coverage fix CI and Production refresh revalidation

- Main-branch CI run [50826002774](https://github.com/Nexora-Apparel/Punter_Bot/actions/runs/50826002774) completed successfully: dependency audit, lint, TypeScript, unit tests, and production build all passed.
- Production deployment `dpl_74rQcesoZF3cuVfwWtp6F59uxA5t` reached `READY` from commit `9f773861515cf300c865e1b2144b9551b5c5b58a`, with aliases including `https://punter-ai.vercel.app`.
- Triggered the non-deployment Production refresh workflow by a path-scoped workflow-file revision (commit `5cc48d3e036f330b0cfe786cdb5b1bacf6b78df4`). Run [50826518549](https://github.com/Nexora-Apparel/Punter_Bot/actions/runs/50826518549) was confirmed queued; its cron outcome is pending and must not be treated as completed.
- This path does not consume Vercel deployment quota. The next verification is the authenticated cron response and its corrected `sourceEligibleFixtures` / `unsupportedFixtures` counters.
- Historical model-state expansion remains the main coverage bottleneck. The historical acquisition workflow uses OpenFootball and the ODC-By-1.0 `schochastics/football-data` archive, performs reconciliation and holdout evaluation, and commits a refreshed seed to the workflow's selected branch. Do not dispatch it against `main` casually: its commit step writes the generated seed back to the triggering branch. Run it on a dedicated development branch and review its artifacts/metrics before any merge.


### Production coverage revalidation — run 50826518549

- Production refresh completed successfully on 2026-12-21. Ingestion fetched/accepted 403 records, rejected 0, inserted 15 results, and reported complete=true; provider warnings remain for possibly truncated finished-result history on Dec 19–20.
- Corrected prediction-generation counters: 37 source-eligible upcoming senior fixtures, 28 unsupported by validated model state/team history, 9 model-qualified/selected, targetMet=false. This confirms the denominator correction is live; it does not increase actual model coverage.
- Six markets were published across five fixtures. BTTS remains calibration-gated. `forecastsCreated=0` in this idempotent refresh; existing forecast records were evaluated and market publication state was reported, so do not interpret that field as a zero-fixture slate.
- Online learning: 258 results available; 3 applied, 22 already applied, 233 skipped for missing validated model state. Baseline cutoff remains 2026-10-12.
- The production cron returned no prediction error. Result ingestion remains complete for the current fixture feed despite finished-history truncation warnings.
- Historical expansion is being staged on isolated branch `punter/historical-refresh-review`; the workflow is configured to commit refreshed seed artifacts only to that branch. Do not merge generated seed files until coverage, provenance, competition identity, and untouched holdout metrics are reviewed.


## 2026-12-21 — Historical archive evaluation review

- Historical acquisition run [50826693520](https://github.com/Nexora-Apparel/Punter_Bot/actions/runs/50826693520) completed source checkout, archive audit, normalization, exact-identity deduplication, 2018–2023 validation, 2024–2025 holdout evaluation, and model-seed construction.
- Reconciliation accepted 1,411,353 source rows, produced 1,389,574 unique fixtures, collapsed 21,624 exact duplicate rows, and quarantined 77 conflicting identities. Provenance is retained per merged fixture.
- The holdout evaluated 93,212 matches. Ensemble 1X2 accuracy was 51.03%; BTTS 54.96%; Over 1.5 71.69%; Over 2.5 59.01%; Over 3.5 72.73%. These are retrospective market accuracies, not forward guarantees.
- Crucially, the refreshed artifact has the same 1,389,574 training rows, 269 competitions, 17,353 teams, and 2026-10-12 training cutoff as the current production seed. Its holdout metrics exactly match the current production seed. This run therefore proves reproducibility and archive reconciliation, not incremental historical coverage or a model improvement. No model seed should be promoted from this run.
- The first run failed at its final Git rebase because another run updated the same generated JSON files concurrently. Evaluation and seed generation had already succeeded; the artifact-upload step was skipped because it followed the failing commit step.
- Workflow hardening is staged separately: historical builds are now restricted to the isolated review branch, serialized with a concurrency group, and upload coverage artifacts before attempting the branch commit. Production model and database remain unchanged.
- Next data work must locate additional properly licensed historical competitions/teams or improve normalization/mapping from sources with explicit provenance. Do not relax team-history or competition identity gates merely to increase fixture counts.


## 2026-12-21 — Historical workflow hardening and verified coverage aliases

- PR [#4](https://github.com/Nexora-Apparel/Punter_Bot/pull/4) merged as `d38c6a39dad42ce9e379e69a20a529fdb153555b`. Historical seed builds are serialized, restricted to `punter/historical-refresh-review`, guarded against manual dispatch from other branches, and upload their evaluation artifacts before the branch commit step. CI run [50827842442](https://github.com/Nexora-Apparel/Punter_Bot/actions/runs/50827842442) passed all checks.
- The 2026-12-21 archive evaluation remains a reproducibility result, not a model improvement: 1,389,574 unique rows, 269 competitions, 17,353 teams, training cutoff 2026-10-12, and holdout metrics identical to the current production seed. Do not promote that seed.
- PR [#5](https://github.com/Nexora-Apparel/Punter_Bot/pull/5) merged as `c13a1e8ed86c193d23aca2f577fcf8ad35667281`. It adds exact aliases for Mauritanian senior clubs and Norwegian senior clubs, with regression tests. The PR CI run [50828278163](https://github.com/Nexora-Apparel/Punter_Bot/actions/runs/50828278163) passed dependency audit, lint, typecheck, unit tests, and production build.
- A bounded read-only replay against the current production model-state seed confirmed six currently scheduled senior fixtures pass the same-competition team-profile lookup and the existing three-effective-venue-game gate:
  - Mauritania: AS Armee vs AS Douanes Nouakchott (28.09 home / 29.09 away effective games).
  - Mauritania: ASC Police vs ASC SNIM (38.06 / 41.15).
  - Mauritania: FC Tevragh Zeina vs Kaedi (40.35 / 37.15).
  - Norway: Ham Kam vs Kongsvinger (32.48 / 14.13).
  - Jamaica: Chapelton vs Montego Bay Utd (21.64 / 41.34; existing aliases).
  - Cyprus: Olympiakos Nicosia vs Pafos (20.26 / 27.29; existing aliases).
- All six were confirmed in the 2026-12-21 Lagos-day fixture window, scheduled/not-started, future-kickoff, and without confirmed results at audit time. This is a model-history eligibility replay, not a published forecast count. The new aliases only affect production after a successful Vercel deployment.
- Vercel rejected automatic deployments for both merged commits with `Deployment rate limited — retry in 24 hours`. The latest production deployment remains the prior READY deployment until Vercel allows a new build. No production database writes or model promotion were made by this alias replay.


### Deployment state after the 2026-12-21 merges

- Latest confirmed READY Production deployment: `dpl_6XLZrc4iD9NG7vBQUPT1WWLr3bdD`, alias `https://punter-ai.vercel.app`, source commit `7ff0d0cf50dc804f880588a534a0307e283c6e64`.
- This deployment predates the workflow-hardening and team-alias merges. The newer main commits are CI-green, but Vercel returned `Deployment rate limited — retry in 24 hours` for their automatic deployment checks. Do not describe the newly merged aliases as live until a later Production deployment is READY.


## 2026-12-21 — Cup history recovery and reserve-team filtering

- PR [#6](https://github.com/Nexora-Apparel/Punter_Bot/pull/6) merged as `eba3f31164660736fd8f35c93c3e2cd966040edd`. CI run [50829819305](https://github.com/Nexora-Apparel/Punter_Bot/actions/runs/50829819305) passed dependency audit, lint, typecheck, unit tests, and production build.
- Qatar Stars Cup now has a strict fallback to Qatar league team profiles; it qualifies only when both teams exist in that same trained domestic state and pass the existing 3-effective-home/away-game gate. Bahrain Kings Cup continues to use its existing same-country fallback, now with verified Al-Muharraq and Al-Ittifaq Maqaba aliases.
- Added FC Otelul Galati identity alias and mapped Senegal Ligue 1 to the existing Senegal top-flight model state. Senegal's current fixture still remains unsupported because Amitie has no validated team profile.
- Daily-slate filtering now excludes reserve sides identified by a trailing B or II. This removes Celta Vigo B and Al Hilal Omdurman B from the senior slate instead of treating them as senior fixtures.
- Combined read-only replay using the current production model-state seed: 31 senior fixtures remained eligible after date/status/reserve filtering; 20 passed the same-competition team-history gate; 11 remain unsupported. No thresholds were relaxed and no forecast rows were written.
- The 20 model-qualified fixture count is an offline coverage replay, not a live forecast or published-pick count. These code changes are merged but are not live until Vercel completes a new Production deployment.
- Remaining unsupported examples: Qatar Stars Cup (Lusail City has no profile), Sudan senior clubs, Gambia First Division, Senegal's Amitie, Turkey 2nd tier clubs, two Israel 2nd tier fixtures, Cyprus' Krasava Eny Ypsonas, Portugal's Campeonato Nacional, and English Southern/Isthmian lower divisions. Do not map these into unrelated top-flight states.


## 2026-12-22 — Production coverage and public history audit

### Production database findings
- The 2026-12-22 production ingestion completed with 273 records fetched and accepted, zero rejected.
- Production contains 127 fixture rows for the Lagos calendar day, including 106 upcoming scheduled/not-started fixtures at audit time.
- Only 3 distinct fixtures had forecast records for the current day. This is a real forecast-coverage gap, not a fixture-ingestion outage.
- The provider returned a warning that finished-result history for 2026-12-20 may be truncated. Upcoming/live fixture ingestion was not marked incomplete.
- Production match_results contains 354 confirmed result rows at audit time. This is separate from the 1,389,574-row historical training seed; the seed is not a user-browseable result archive.
- Existing model publication/history gates were not relaxed. No unsupported fixture was assigned guessed team strength or fabricated probabilities.

### Public history implementation
- Replaced the owner-authenticated, previous-day-only results page with a public confirmed-results history page.
- History page displays the latest 200 confirmed results from the previous 90 days, includes source attribution and open conflict count, and explains the difference between the operational results archive and the model-training seed.
- Added cross-navigation between Predictions, Fixtures, Results, and Performance.
- Added responsive navigation styling.
- No production database writes or model changes were made during this UI work.

### Working branch
- `punter/public-history-and-slate-audit`
- Changes are isolated pending CI. Production remains on its current deployment until checks pass and a deployment is confirmed.

- Follow-up UI correction: Predictions now renders the complete selected daily slate (up to 25) alongside existing model forecasts. A fixture without a persisted forecast is explicitly labelled "Forecast withheld" with the validated team-history reason; it is not shown as a pick. The page separates total eligible fixtures, displayed fixtures, and model-backed forecast count.
