# PUNTER AI — Production release checkpoint (2026-12-21)

## Deployment
- Production deployment: `dpl_72JD5oNmtvX4X76ARwMrE1NqcM5h`
- Status: `READY`
- Production domain alias confirmed by Vercel: `https://punter-ai.vercel.app`
- Deployment URL: `https://punter-e33h2hlkz-nexora-apparel.vercel.app`
- Source: `main`, commit `ec56ca9f70fb9075310c606d1785a5382b322fa8`
- Build completed successfully; Next.js production compilation, TypeScript, and static page generation completed.
- Build output includes the expected public pages and API routes, including `/fixtures`, `/predictions`, `/api/fixtures/today`, `/api/predictions/today`, and `/api/health`.

## What is now live
- Exact top-flight competition-key mappings for Oman, Tanzania, Portugal, Cyprus, and Jamaica.
- Verified team-name aliases: Ibri SCC, Montego Bay Utd, Olympiakos Nicosia, and Pafos.
- Regression tests and CI were successful at the deployed source commit (workflow run `50802966846`).

## Verification boundary
- Vercel confirms the deployment is READY and the Production alias is attached.
- Runtime log query for this deployment returned no records in the inspected 30-minute window. This is not equivalent to an HTTP smoke test.
- Direct HTTP endpoint checks could not be completed through the available inspection interface in this session. Therefore health, fixtures, and predictions endpoint responses for this exact release remain unverified.
- The read-only replay of 10 affected fixtures predicted 9 would pass the existing history gate. This remains a simulation, not a live forecast result.

## Next operational step
- Trigger the existing authenticated Production Data Refresh workflow:
  https://github.com/Nexora-Apparel/Punter_Bot/actions/workflows/production-refresh.yml
- The workflow reads the Production `CRON_SECRET` inside GitHub Actions and does not expose it. No secret should be copied into chat.
- The available GitHub connection can inspect workflow runs but does not expose the workflow-dispatch write action. A repository maintainer must use the workflow's **Run workflow** control once.
- After the run completes, inspect its JSON output and verify actual fixture qualification, forecasts, and per-market publication counts. Do not treat the simulated 9/10 as actual production coverage.
