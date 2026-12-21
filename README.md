# PUNTER AI

Private, personal-use football analytics and prediction platform.

## Project rules

- Strict $0 operating budget: no paid subscriptions, paid API plans, or paid data services.
- **No API key or provider registration is required.** The active live-data adapter uses SportScore's anonymous daily fixtures endpoint.
- OpenFootball/football.db CC0 is the historical-data foundation; other sources are admitted only after licence, coverage and quality checks.
- Keep a permanent PostgreSQL archive under PUNTER AI's control.
- Keep provider adapters separate from the prediction engine.
- Generate independent forecasts from underlying match data; never copy provider probabilities.
- Do not publish forecasts when data-quality, team-history or market-calibration gates fail.
- Keep this repository separate from all VELTRIX projects.

## Initial product scope

- Private, mobile-first web dashboard with owner-only authentication.
- Keyless fixture and result ingestion with source provenance.
- Team/competition identity normalization and duplicate/conflict quarantine.
- Historical model state, daily forecasts, immutable prediction records and settlement.
- Transparent market-specific performance reporting.
- CSV import as a fallback and recovery path.

## Initial markets

- 1X2
- Both Teams To Score (BTTS)
- Over/Under 1.5 goals
- Over/Under 2.5 goals
- Over/Under 3.5 goals

A market remains unpublished until its own validation and coverage gates pass.

## Development

Requirements: Node.js 22 and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `DATABASE_URL`, Neon Auth values and cron secrets only in local environment configuration or encrypted deployment variables. Never commit real credentials. Apply versioned SQL migrations with `npm run db:migrate`. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.

## Documentation

- [Progress log](docs/PROGRESS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Keyless provider audit](docs/KEYLESS_PROVIDER_AUDIT.md)
- [Retired API-key provider note](docs/PROVIDER_ACCEPTANCE.md)

## Current status

The monolithic Next.js application, Neon Auth owner gate, keyless SportScore adapter, idempotent ingestion service, result-conflict table, daily cron route and daily forecast generator are implemented on the working branch. The NPFL sample passed official and CC0 historical cross-checks.

No live match data has been imported into Neon yet. Preview deployment and database-branch mapping must pass before the first write test. The owner email allowlist remains unset, so the dashboard stays locked. Production deployment and cron execution remain gated.

Prediction accuracy is not guaranteed. The current historical baseline's overall 1X2 accuracy is approximately 50.9%; selective high-confidence performance must not be misrepresented as overall accuracy.
