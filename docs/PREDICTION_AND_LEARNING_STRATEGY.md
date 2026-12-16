# PUNTER AI — Historical-First Prediction and Learning Strategy

**Product requirement:** launch from historical data, not by waiting for new matches to accumulate. The target is approximately 80% hit rate where statistically attainable, measured separately by market. No accuracy guarantee is made.

## 1. Non-negotiable operating requirements

- Historical fixture/result backfill is a launch prerequisite and must run before first forecast generation.
- Do not impose an arbitrary requirement such as 15 or 21 newly played matches.
- Do not confuse newly observed matches with historical training data. The archive is bootstrapped from licensed historical datasets and API history.
- New fixtures can be forecast immediately when the teams, competition, and kickoff are resolved and sufficient historical context can be assembled.
- If a team has sparse history, use hierarchical/competition priors and shrinkage with a lower confidence rating. Do not fabricate team-specific statistics.
- If the actual historical coverage is inadequate or identity is unresolved, label the fixture unavailable/low confidence rather than manufacturing a confident pick.
- Save every pre-match forecast immutably, then settle it only after a verified full-time result.
- Learn from each newly settled match through controlled, time-safe updates. Never rewrite the forecast that was made before the match.

## 2. Historical-first data acquisition

### Source tiers

1. **Primary live/API source:** 5DollarFootballAPI Community, after the user activates the free account and actual account coverage is verified. Its current Community plan advertises the top-five leagues plus one country pack and up to 12 months of results history. Actual country/league coverage must be tested against the key.
2. **Public-domain historical backfill:** OpenFootball/football.db. Its public-domain datasets include selected leagues in Africa and Nigeria's Premier Football League. Import only the competitions/seasons actually present and validate completeness.
3. **Openly licensed historical backfill:** World Football Database CC BY 4.0 subset. Its published dataset describes 114,654 completed results across 57 competitions, with competition-specific coverage from 1888-89 through 2025-26. Retain required attribution and each row's source/license provenance.
4. **Specialist event data:** StatsBomb Open Data only for its selected competitions/seasons, if its agreement and attribution conditions are satisfied. It is optional enrichment, not a dependency for every match.
5. Additional APIs/datasets must pass explicit license/terms, coverage, freshness, schema, identity, and free-tier acceptance before use.

Do not ingest a source merely because it can be downloaded. In particular, do not use datasets whose terms prohibit model training, automated collection, redistribution, or the intended use.

### Backfill workflow

- Discover all available competitions and seasons per source.
- Build a coverage matrix: competition, season, date range, fixture count, finished-result count, missing scores, duplicate count, source license, retrieval date.
- Import oldest-to-newest or use stable date windows; checkpoint every page/window so interrupted backfills resume safely.
- Normalize team/competition aliases; preserve original source IDs and raw provenance.
- Deduplicate cross-source fixtures using resolved team IDs, competition/season, kickoff tolerance, and orientation.
- Quarantine ambiguous identities, malformed scores, and conflicting results.
- Reconcile counts and season boundaries before marking a season accepted.
- Prefer deeper verified history over a large but poorly identified dataset.
- Do not assume that an API's current free plan exposes every historical season listed on its public website.

### Data depth policy

There is no universal hard cutoff of 15 or 21 recent matches. Use all available valid historical matches with time decay, opponent-strength adjustment, competition context, and Bayesian shrinkage. Record effective sample size and uncertainty. A team with little history can borrow information from its competition and prior seasons, but the system must visibly reduce confidence.

## 3. Initial prediction markets

Generate probabilities for these markets only:

- 1X2: home win, draw, away win.
- BTTS: yes/no.
- Total goals: over/under 1.5.
- Total goals: over/under 2.5.
- Total goals: over/under 3.5.

Store the full probability distribution for each market, not just the selected outcome. Each market is evaluated independently; do not infer BTTS from Over 2.5 or assume all markets share the same accuracy.

## 4. Model architecture: three complementary candidates

### Model A — Dixon-Coles adjusted Poisson score model
- Estimates home and away goal intensities using attack strength, defence strength, competition scoring baseline, home advantage, opponent quality, and recency decay.
- Uses low-score dependence correction (Dixon-Coles) rather than assuming all score cells are independent.
- Produces a scoreline probability matrix.
- Derives 1X2, BTTS, and goal totals 1.5/2.5/3.5 from the same normalized matrix.
- Applies hierarchical shrinkage for teams with limited observations.

### Model B — Elo strength model
- Maintains time-ordered team strength ratings with home advantage and competition-aware initialization.
- Produces an independent 1X2 probability distribution.
- Rating updates occur only after a match is verified as finished.
- Cross-competition ratings require explicit scale/strength calibration; do not compare raw ratings across disconnected leagues without evidence.

### Model C — Regularized feature model
- Uses only pre-match features available at forecast time: decayed goals for/against, home/away splits, Elo difference, competition baseline, rest days when reliable, and other verified fields.
- Uses regularized logistic/multinomial probability estimation for 1X2 and market-specific binary probability models for BTTS and goal lines.
- Missing features are represented explicitly; they are never silently imputed as facts.
- Complexity is constrained to the amount of historical data available. If the dataset is too small for a stable fit, this candidate is disabled rather than overfit.

### Ensemble and calibration
- Start with transparent, equal-weight/validated baseline combinations only where model outputs are comparable.
- Learn market-specific ensemble weights using chronological out-of-fold predictions, never random row splits.
- Calibrate each market separately (e.g. isotonic or Platt calibration only when validation volume supports it).
- Do not use provider prediction probabilities as model inputs or labels.
- Retain individual model outputs, ensemble output, calibration version, and feature snapshot for every prediction.
- Promote a new ensemble only when it improves predeclared out-of-sample metrics without materially degrading calibration or coverage.

The three models are candidates, not a claim that all are already implemented or proven. Begin with the robust score model and Elo; enable the feature model only after data-volume and walk-forward gates pass.

## 5. Learning after every settled match

### Before kickoff
Persist an immutable prediction record containing:
- fixture and scheduled kickoff;
- generated timestamp and strict feature-data cutoff;
- market probability vectors and selected outcomes;
- each component model's output;
- ensemble and calibration versions;
- feature snapshot/hash and historical data cutoff;
- model code revision and configuration;
- confidence/quality flags.

The prediction must be created before kickoff. Late or post-kickoff records are not eligible for prospective performance.

### After full-time confirmation
- Accept settlement only from a verified finished result with valid scores and resolved fixture identity.
- Settle all supported markets from the actual score.
- Record correct/incorrect/void status and the reason.
- Calculate accuracy, Brier score, log loss, calibration error, coverage, and sample size by market, competition, time period, and model version.
- Store the result provenance and the exact prediction version being settled.

### Online learning controls
- Update Elo after every accepted result using the pre-match rating state.
- Update decayed team attack/defence sufficient statistics after every accepted result.
- Update trainable feature-model parameters incrementally or on a bounded rolling schedule, but only using records whose results are already settled and whose kickoff precedes the update cutoff.
- Use shrinkage/regularization and bounded learning rates to prevent a single upset from swinging the model.
- A loss creates an auditable diagnostic event: forecast probabilities, actual outcome, calibration residual, data quality, and model components that disagreed.
- Do not blindly change weights because one prediction lost. One result is noisy; aggregate residuals and evaluate changes over rolling chronological windows.
- Use champion/challenger promotion. Candidate updates are shadow-tested against the current model and promoted only when predeclared out-of-sample gates pass.
- Never train on a match result before its kickoff-time prediction snapshot. Never let future data leak into earlier backtests.

## 6. Accuracy target and honest reporting

"80% accurate" is a target to investigate, not a guaranteed outcome. Report:
- market-specific hit rate with denominator and confidence interval;
- Brier score and log loss;
- calibration by probability band;
- prediction coverage and abstention rate;
- performance by competition and time period;
- walk-forward backtest results separately from prospective live results.

A high hit rate on low-risk selections can coexist with poor probability calibration or poor value. Do not optimize hit rate by hiding difficult fixtures, changing historical predictions, or publishing only winning selections. Show the number of eligible and skipped fixtures.

The 1X2 market has three outcomes and should not be expected to achieve the same hit rate as a binary total-goals market. The system must not promise 80% on every market.

## 7. Validation

- Use chronological rolling-origin/walk-forward validation.
- For each historical test fixture, train only on matches completed before that fixture's kickoff.
- Use a final untouched chronological holdout for model selection confirmation.
- Fit calibration and ensemble weights only on prior out-of-fold predictions.
- Compare each candidate with simple baselines (competition home/draw/away rates, league goal averages, and Elo).
- Report metrics by competition and market; do not pool unrelated leagues to hide weak performance.
- Record dataset snapshot, code revision, feature cutoff, and evaluation dates for reproducibility.

## 8. Three-day delivery constraint

The user wants the first usable version completed within three calendar days, with no paid services. Timebox scope to:
- Day 1: historical source acceptance, coverage discovery, backfill/import pipeline, and database persistence.
- Day 2: feature generation, Dixon-Coles score model, Elo model, supported market probabilities, and unit tests.
- Day 3: settlement/learning ledger, walk-forward evaluation, dashboard results, private access, and deployment checks.

This is an engineering target, not a guarantee that external account activation, historical source coverage, CI, or hosting access can be completed by a fixed deadline. If external access blocks a step, complete the independent components and log the blocker. Do not claim launch-ready accuracy without verified data and evaluation.

## 9. Initial release definition

PUNTER AI is ready for a controlled private launch only when:
- a historical archive has been imported and its coverage report is visible;
- source licenses/terms are recorded;
- fixture/team/competition identities and result conflicts are controlled;
- the supported markets produce valid normalized probabilities;
- walk-forward evaluation is reproducible and market-specific;
- forecasts are immutable and settlement is auditable;
- post-result model updates are time-safe;
- authentication protects the dashboard and APIs;
- tests/build/CI pass and secrets are configured securely.

No public or live release should be described as "80% accurate" without sufficient independent prospective evidence.


## 8. Neutrality, venue effects and daily publication policy

- No team, country, league, badge, reputation, bookmaker price, or home/away label receives a manual preference or popularity bonus.
- Elo starts from neutral 1500 ratings and uses a zero fixed home-advantage adjustment. Its default prediction and update functions must not assume a home edge.
- Initial Poisson priors are symmetric (1.30 goals for either venue). Venue-specific scoring rates may diverge only when supported by historical observations, with shrinkage and validation. This is an empirical venue effect, not a home-team preference. The same rule applies to away teams.
- Prediction decisions are made from probabilities and data-quality gates, not from team names or reputation. Store all three 1X2 probabilities and both sides of each total-goals/BTTS market.
- Daily slate timezone is Africa/Lagos. Include only fixtures whose local kickoff date equals the current local date and whose kickoff is still in the future. Never fill a short slate with tomorrow's or later fixtures.
- Target 21 eligible fixtures and hard maximum 25. If fewer than 21 genuine eligible fixtures exist, show the actual smaller count and explicitly report the shortfall; never fabricate matches or duplicate fixtures to reach the target.
- When more than 25 fixtures are available, select a balanced spread across competitions, then kickoff order within each competition. Selection must not depend on whether the home or away side is favoured by the model.
- The 21–25 target is a fixture-count target, not a guarantee that every fixture will have a publishable pick in every market. Each market remains subject to independent validation and confidence gates.
