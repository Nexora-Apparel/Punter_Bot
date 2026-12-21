# PUNTER AI — Production release checkpoint (2026-12-21)

## Deployment
- Production deployment: `dpl_72JD5oNmtvX4X76ARwMrE1NqcM5h`
- Status: `READY`; Production alias: `https://punter-ai.vercel.app`
- Deployment URL: `https://punter-e33h2hlkz-nexora-apparel.vercel.app`
- Source: `main`, commit `ec56ca9f70fb9075310c606d1785a5382b322fa8`
- Build completed successfully, including production compilation, TypeScript, and static page generation.
- This release includes exact top-flight competition mappings for Oman, Tanzania, Portugal, Cyprus, and Jamaica, plus four verified team aliases.

## Authenticated Production refresh
- Workflow run: [50811458980](https://github.com/Nexora-Apparel/Punter_Bot/actions/runs/50811458980)
- Job: [156810435729](https://github.com/Nexora-Apparel/Punter_Bot/actions/runs/50811458980/job/156810435729)
- Status: completed successfully; production cron returned `status=completed`, no `predictionError`.
- Cron local date: `2026-12-21`; ingestion run ID: `8f01783a-dcf1-4a21-a1db-7e4e45a45100`.
- Ingestion: 402 fetched/accepted, 0 rejected, 7 results inserted, 0 conflicts, `complete=true`.
- Provider warnings: finished-result history for Dec 19 and Dec 20 may be truncated. Upcoming fixture ingestion was complete.
- Online learning: 243 results available; 5 applied; 17 already applied; 221 skipped for missing validated model state. Baseline remains trained through `2026-10-12`.
- Active model: `venue-split-decayed-poisson-plus-elo-neutral-v3-btts-platt-rf5488522ea91`.

## Actual forecast coverage from this refresh
- Source-eligible fixtures: 66.
- Unsupported by validated model state/history: 50.
- Selected/model-qualified fixtures: 15.
- 21-fixture target: **not met**; the slate was not padded.
- Forecast records reported by cron: 30.
- Published markets: 11 across 9 fixtures.
- No prediction-generation error was reported.
- BTTS entries in the returned fixture detail remain `calibration_required`; other market publication gates are independent.
- The earlier 9/10 replay was a read-only simulation. It is not the actual production result and must not be presented as such.

## Verification limits and next work
- Vercel deployment readiness and the authenticated cron response are verified.
- Direct HTTP smoke tests of the exact deployment's rendered pages were not completed in this inspection session.
- Fifty of 66 source-eligible fixtures remain unsupported. Continue auditing validated competition states/team histories; do not weaken minimum-history or market-calibration gates.
- Historical seed baseline still ends 2026-10-12. Online updates are not a full baseline retrain.
- Investigate finished-history truncation warnings without blocking complete upcoming fixture ingestion.


## Coverage alias release note

- Team-name aliases for AS Armee, AS Douanes Nouakchott, ASC SNIM, FC Tevragh Zeina, Ham Kam, and Kongsvinger are merged in `c13a1e8ed86c193d23aca2f577fcf8ad35667281`.
- Read-only replay confirmed six current-day senior fixtures meet existing competition/team history gates; no thresholds were relaxed and no fixtures were padded.
- These aliases are not live in Production until Vercel deployment succeeds. Vercel's latest automatic deployment status is rate-limited for 24 hours. Existing production build remains the last READY deployment.
- The refreshed historical seed was not promoted: its dataset size, cutoff, and holdout metrics exactly match the production seed.


## Additional senior-slate coverage audit

- PR #6 merged (`eba3f31164660736fd8f35c93c3e2cd966040edd`); CI passed (run 50829819305).
- Strict Qatar Stars Cup and existing Bahrain Kings Cup same-country history fallbacks, verified Bahrain/Romania team aliases, and Senegal Ligue 1 competition-key mapping are in main.
- Reserve sides ending in B or II are excluded from the senior slate.
- Read-only replay: 31 eligible senior fixtures, 20 supported by validated team history, 11 unsupported. The 20 count is a coverage simulation only, not live forecasts or published picks.
- Production remains on the last READY deployment until Vercel's 24-hour deployment rate limit clears. Do not report these merged changes as live yet.
