# 5DollarFootballAPI — Provider Acceptance Record

**Status:** Adapter scaffolded; account activation and live API acceptance are pending.

## Selected $0 plan

Community Access is the target plan, not the paid Pro plan.

The provider's current public terms describe Community Access as:
- $0, no payment card required.
- Top five European leagues plus one selected country's top flight and, where priced, second division.
- Bet365 markets.
- Last 12 months of results and odds.
- 300 requests per hour, with a maximum of 20 per minute.
- Renewable every 12 months.
- No attribution requirement for private/internal use; attribution is required if data is shown in a public-facing product.
- Raw data must not be resold or redistributed as a competing feed.

Official references:
- [Community Access terms and activation](https://5dollarfootballapi.com/community)
- [Plan comparison](https://5dollarfootballapi.com/pricing)
- [API documentation](https://5dollarfootballapi.com/docs)
- [Measured data quality by competition](https://5dollarfootballapi.com/docs/data-quality)

## API contract used by the adapter

- Base URL: `https://api.5dollarfootballapi.com/v1`
- Authentication: `Authorization: Bearer <key>`
- Account plan and usage: `GET /status`
- Country catalogue: `GET /countries`
- Accessible competitions: `GET /leagues?include=seasons`
- Country-specific competitions: `GET /leagues?country=NG&include=seasons`
- Fixture window: `GET /fixtures?start_time=<unix>&end_time=<unix>&status=all`
- Historical league fixtures: `GET /leagues/{id}/fixtures?season=<season>`

Important constraints:
- `GET /fixtures` accepts windows no longer than 24 hours.
- League fixture history is available by season or time range; Community history is limited to the last 12 months.
- Pagination uses `page`, `per_page` and `pagination.has_more`.
- API timestamps are UTC.
- The response may include a `plan_league_scope` notice; an empty fixture window must not be interpreted as proof that the API is broken.
- The API identifies `finished` as the confirmed full-time state. `unknown` must never be auto-settled.
- Rate-limit headers and HTTP 429 / Retry-After must be respected.

## Nigeria coverage gate

Nigeria is the intended country pack, but it is not accepted as covered until all checks pass against the activated account.

1. `GET /status` reports Community Access.
2. `GET /leagues?country=NG&include=seasons` returns the expected Nigerian competitions.
3. The Nigerian Premier Football League and any included second division are present in the account's actual response.
4. Their current season values and historical seasons are returned.
5. Fixture and finished-result samples can be fetched and reconciled.
6. The response rate limits match the expected Community allowance.

**Current public evidence:** the provider's published Pro coverage catalogue explicitly lists Nigeria Premier Football League (league id shown on the public catalogue). Community Access separately states that a selected country pack includes that country's top flight and, where priced, the second division. This makes Nigeria a documented candidate country pack, but the account-specific `GET /leagues?country=NG&include=seasons` response remains the acceptance test. Do not assume access until the activated account returns the league.

## Adapter implementation

- `src/lib/providers/fiveDollar/client.ts` — Bearer authentication, JSON envelope validation, pagination, rate-limit headers, and 429 error metadata.
- `src/lib/providers/fiveDollar/mapper.ts` — source-to-canonical fixture/result mapping.
- `src/lib/providers/fiveDollar/provider.ts` — plan status, league catalogue, 24-hour fixture windows, and historical league fixtures.
- Tests cover mapping, finished-result requirements, authentication, and rate-limit errors.

## Commercial-use and model-training rights

The provider's December 2026 Terms of Service explicitly permit use of API data in commercial websites, apps, models and internal tools, including displaying scores/statistics to end users and caching API responses. On Community Access, a public-facing PUNTER AI product must show the linked attribution text `Football data by 5DollarFootballAPI`. Raw API data must not be resold or redistributed as a competing feed. These terms are the basis for selecting this provider over free feeds whose terms prohibit AI training or commercial use. Re-check the live terms before ingestion if they change.

Community Access currently documents 12 months of results/history, 300 requests/hour (maximum 20/minute), top-five leagues plus one country pack, and renewal every 12 months. This is sufficient in principle to backfill the missing October–December 2026 window as of 2026-12-16, but it is not a replacement for the older multi-year archive. The provider's current documentation says the standard Free plan has only three months of history.

## Activation and secret handling

A human must create/sign in to the provider account, activate Community Access, and select the country pack. The API key must be stored as a server-side environment secret named `FOOTBALL_API_KEY`. Never put it in source code, a public client bundle, GitHub commits, screenshots, or chat messages.

No key has been received or used. No live API request has been made by PUNTER AI. Until the acceptance checks pass, this provider remains **configured in code but unverified in production**.


## Automated read-only acceptance check

A manual GitHub Actions workflow is now available at `.github/workflows/provider-acceptance.yml`. It invokes `scripts/verify-five-dollar-provider.mjs` and performs read-only requests only:

1. Confirms the account reports Community Access.
2. Lists competitions actually exposed for country code `NG`.
3. Finds each returned league's current season.
4. Fetches that season's explicitly finished fixtures and validates score/date completeness.
5. Prints a compact coverage report; it does not upload API payloads as artifacts or write to Neon.

### One-time secret setup

1. Activate Community Access and select Nigeria as the country pack in the provider account.
2. In GitHub, open **Nexora-Apparel/Punter_Bot → Settings → Secrets and variables → Actions → New repository secret**.
3. Set the secret name to `FOOTBALL_API_KEY` and paste the provider key into GitHub's secret field. Do not paste it into ChatGPT, an issue, a commit, or a screenshot.
4. Open **Actions → PUNTER AI Provider Acceptance → Run workflow** on `foundation/application-skeleton`.
5. Inspect the JSON report and confirm Nigeria Premier Football League is present, its current season is returned, and verified finished scores extend into the required period.

The workflow does not expose or echo the key. Its output is metadata and aggregate counts only. It is deliberately separate from the regular CI workflow. This step validates provider access; it does not import data or authorize production publication.

**Workflow visibility note:** GitHub only exposes a manually dispatchable workflow after its workflow file exists on the repository's default branch. This workflow is currently on `foundation/application-skeleton`; merge PR #1 after required review/checks before expecting it to appear under Actions. The repository secret can be created beforehand. Do not merge solely to unlock provider testing; preserve the normal review and CI gate.
