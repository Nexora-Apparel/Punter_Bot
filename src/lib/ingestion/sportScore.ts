import { and, eq } from "drizzle-orm";
import { getDatabase } from "@/lib/db";
import {
  competitions, competitionAliases, fixtureSourceLinks, fixtures, ingestionRuns,
  learningEvents, matchResults, predictionOutcomes, predictions as predictionRows, resultConflicts, sourceRecords, sources, teamAliases, teams
} from "@/lib/db/schema";
import { mapSportScoreResult } from "@/lib/providers/sportScore/mapper";
import { competitionModelKey } from "./competition-model-key";
import type { ProviderFixture, ProviderPage } from "@/lib/providers/contracts";
import type { SportScoreMatch } from "@/lib/providers/sportScore/client";

const SOURCE_CODE = "sportscore_public";
const COUNTRY_CODES: Record<string, string> = { nigeria: "NG" };

function normalizeTeamName(value: string): string {
  const normalized = value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(sports club|football club|fc|sc|3sc|afc)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
  const aliases: Record<string, string> = {
    "enugu rangers international": "rangers international",
    "enugu rangers": "rangers international",
    "wikki tourist": "wikki tourists"
  };
  return aliases[normalized] ?? normalized;
}

function statusRank(status: string): number {
  return status === "finished" ? 3 : status === "live" ? 2 : status === "scheduled" ? 1 : 0;
}

function mergeStatus(current: string, incoming: string): string {
  return statusRank(incoming) >= statusRank(current) ? incoming : current;
}

function payloadFor(raw: SportScoreMatch): Record<string, unknown> {
  return {
    provider: "SportScore",
    home: raw.home, away: raw.away, home_slug: raw.home_slug, away_slug: raw.away_slug,
    competition: raw.competition, competition_slug: raw.competition_slug,
    country: raw.country ?? null, country_slug: raw.country_slug ?? null,
    home_score: raw.home_score ?? null, away_score: raw.away_score ?? null,
    status: raw.status, status_text: raw.status_text ?? null, time: raw.time, url: raw.url ?? null
  };
}

export type SportScoreIngestionSummary = {
  runId: string;
  fetched: number;
  accepted: number;
  rejected: number;
  resultsInserted: number;
  settledPredictions: number;
  resultConflicts: number;
  complete: boolean;
  warnings: string[];
  issues: string[];
};

export async function ingestSportScorePage(page: ProviderPage<ProviderFixture>): Promise<SportScoreIngestionSummary> {
  const db = getDatabase();
  const [run] = await db.insert(ingestionRuns).values({
    sourceCode: SOURCE_CODE,
    status: "running",
    recordsFetched: page.records.length
  }).returning({ id: ingestionRuns.id });

  let accepted = 0;
  let rejected = 0;
  let resultsInserted = 0;
  let settledPredictions = 0;
  let conflicts = 0;
  const issues: string[] = [];

  try {
    await db.transaction(async (tx) => {
      await tx.insert(sources).values({
        code: SOURCE_CODE,
        displayName: "SportScore Public REST",
        termsUrl: "https://sportscore.com/developers/",
        attributionText: "Powered by SportScore",
        enabled: true
      }).onConflictDoUpdate({
        target: sources.code,
        set: { displayName: "SportScore Public REST", termsUrl: "https://sportscore.com/developers/", attributionText: "Powered by SportScore", enabled: true }
      });

      async function getCompetition(fixture: ProviderFixture, raw: SportScoreMatch): Promise<{ id: number; canonicalName: string }> {
        const canonicalName = competitionModelKey(fixture.competitionExternalId, raw.country_slug);
        const countryCode = raw.country_slug ? COUNTRY_CODES[raw.country_slug.toLowerCase()] ?? null : null;
        const [alias] = await tx.select({
          competitionId: competitionAliases.competitionId
        }).from(competitionAliases).where(and(
          eq(competitionAliases.sourceCode, SOURCE_CODE),
          eq(competitionAliases.externalCompetitionId, fixture.competitionExternalId)
        )).limit(1);

        if (alias) {
          const [existing] = await tx.select({
            id: competitions.id, canonicalName: competitions.canonicalName
          }).from(competitions).where(eq(competitions.id, alias.competitionId)).limit(1);
          if (existing?.canonicalName === canonicalName) return existing;
        }

        let [competition] = await tx.select({
          id: competitions.id, canonicalName: competitions.canonicalName
        }).from(competitions).where(eq(competitions.canonicalName, canonicalName)).limit(1);
        if (!competition) {
          const [created] = await tx.insert(competitions).values({
            canonicalName, countryCode
          }).onConflictDoNothing().returning({
            id: competitions.id, canonicalName: competitions.canonicalName
          });
          competition = created ?? (await tx.select({
            id: competitions.id, canonicalName: competitions.canonicalName
          }).from(competitions).where(eq(competitions.canonicalName, canonicalName)).limit(1))[0];
        }
        if (!competition) throw new Error("Unable to resolve competition " + fixture.competitionExternalId + ".");

        if (alias) {
          if (alias.competitionId !== competition.id) {
            // A corrected historical key must also move existing canonical
            // fixtures; otherwise later result learning would keep using the
            // obsolete competition identity.
            await tx.update(fixtures).set({ competitionId: competition.id })
              .where(eq(fixtures.competitionId, alias.competitionId));
          }
          await tx.update(competitionAliases).set({
            sourceName: fixture.competitionName,
            competitionId: competition.id
          }).where(and(
            eq(competitionAliases.sourceCode, SOURCE_CODE),
            eq(competitionAliases.externalCompetitionId, fixture.competitionExternalId)
          ));
        } else {
          await tx.insert(competitionAliases).values({
            sourceCode: SOURCE_CODE,
            externalCompetitionId: fixture.competitionExternalId,
            sourceName: fixture.competitionName,
            competitionId: competition.id
          }).onConflictDoNothing();
        }
        return competition;
      }

      async function getTeam(name: string, externalId: string, countrySlug?: string): Promise<number> {
        const [alias] = await tx.select({ teamId: teamAliases.teamId })
          .from(teamAliases).where(and(
            eq(teamAliases.sourceCode, SOURCE_CODE),
            eq(teamAliases.externalTeamId, externalId)
          )).limit(1);
        if (alias) return alias.teamId;

        const normalized = normalizeTeamName(name);
        const countryKey = countrySlug?.toLowerCase() || "unknown";
        const canonicalName = countryKey + "::" + normalized;
        const countryCode = COUNTRY_CODES[countryKey] ?? null;
        let [team] = await tx.select({ id: teams.id }).from(teams)
          .where(eq(teams.canonicalName, canonicalName)).limit(1);
        if (!team) {
          const [created] = await tx.insert(teams).values({
            canonicalName, countryCode
          }).onConflictDoNothing().returning({ id: teams.id });
          team = created ?? (await tx.select({ id: teams.id }).from(teams)
            .where(eq(teams.canonicalName, canonicalName)).limit(1))[0];
        }
        if (!team) throw new Error("Unable to resolve team " + name + ".");
        await tx.insert(teamAliases).values({
          sourceCode: SOURCE_CODE, externalTeamId: externalId, sourceName: name, teamId: team.id
        }).onConflictDoNothing();
        return team.id;
      }

      for (const fixture of page.records) {
        const raw = fixture.raw as SportScoreMatch;
        try {
          const competition = await getCompetition(fixture, raw);
          const homeTeamId = await getTeam(fixture.homeTeamName, fixture.homeTeamExternalId, raw.country_slug);
          const awayTeamId = await getTeam(fixture.awayTeamName, fixture.awayTeamExternalId, raw.country_slug);
          const payload = payloadFor(raw);
          const [sourceRecord] = await tx.insert(sourceRecords).values({
            sourceCode: SOURCE_CODE,
            entityType: "fixture",
            externalId: fixture.externalId,
            payload
          }).onConflictDoUpdate({
            target: [sourceRecords.sourceCode, sourceRecords.entityType, sourceRecords.externalId],
            set: { payload, retrievedAt: new Date() }
          }).returning({ id: sourceRecords.id });
          if (!sourceRecord) throw new Error("Unable to persist source provenance.");

          const [existingLink] = await tx.select({
            fixtureId: fixtureSourceLinks.fixtureId
          }).from(fixtureSourceLinks).where(eq(fixtureSourceLinks.sourceRecordId, sourceRecord.id)).limit(1);

          let fixtureId: string;
          if (existingLink) {
            fixtureId = existingLink.fixtureId;
            const [current] = await tx.select({ status: fixtures.status }).from(fixtures)
              .where(eq(fixtures.id, fixtureId)).limit(1);
            await tx.update(fixtures).set({
              competitionId: competition.id, season: fixture.season, homeTeamId, awayTeamId,
              kickoffAt: new Date(fixture.kickoffAt),
              status: mergeStatus(current?.status ?? "unknown", fixture.status)
            }).where(eq(fixtures.id, fixtureId));
          } else {
            const identity = and(
              eq(fixtures.competitionId, competition.id),
              eq(fixtures.season, fixture.season),
              eq(fixtures.homeTeamId, homeTeamId),
              eq(fixtures.awayTeamId, awayTeamId),
              eq(fixtures.kickoffAt, new Date(fixture.kickoffAt))
            );
            const [existingFixture] = await tx.select({ id: fixtures.id }).from(fixtures).where(identity).limit(1);
            if (existingFixture) {
              fixtureId = existingFixture.id;
              await tx.update(fixtures).set({ status: fixture.status }).where(eq(fixtures.id, fixtureId));
            } else {
              const [created] = await tx.insert(fixtures).values({
                competitionId: competition.id, season: fixture.season,
                homeTeamId, awayTeamId, kickoffAt: new Date(fixture.kickoffAt), status: fixture.status
              }).returning({ id: fixtures.id });
              if (!created) throw new Error("Unable to create canonical fixture.");
              fixtureId = created.id;
            }
            await tx.insert(fixtureSourceLinks).values({
              fixtureId, sourceRecordId: sourceRecord.id, externalFixtureId: fixture.externalId
            }).onConflictDoNothing();
          }

          if (fixture.status === "finished") {
            const result = mapSportScoreResult(raw);
            const [existingResult] = await tx.select({
              fixtureId: matchResults.fixtureId, homeGoals: matchResults.homeGoals,
              awayGoals: matchResults.awayGoals, sourceRecordId: matchResults.sourceRecordId
            }).from(matchResults).where(eq(matchResults.fixtureId, fixtureId)).limit(1);
            let resultIsConsistent = false;
            if (!existingResult) {
              await tx.insert(matchResults).values({
                fixtureId, homeGoals: result.homeGoals, awayGoals: result.awayGoals,
                confirmedAt: new Date(result.confirmedAt ?? new Date().toISOString()),
                sourceRecordId: sourceRecord.id
              });
              resultsInserted += 1;
              resultIsConsistent = true;
            } else if (existingResult.homeGoals === result.homeGoals && existingResult.awayGoals === result.awayGoals) {
              resultIsConsistent = true;
            } else {
              const [conflict] = await tx.insert(resultConflicts).values({
                fixtureId,
                existingSourceRecordId: existingResult.sourceRecordId,
                candidateSourceRecordId: sourceRecord.id,
                existingHomeGoals: existingResult.homeGoals,
                existingAwayGoals: existingResult.awayGoals,
                candidateHomeGoals: result.homeGoals,
                candidateAwayGoals: result.awayGoals
              }).onConflictDoNothing().returning({ id: resultConflicts.id });
              if (conflict) conflicts += 1;
            }

            if (resultIsConsistent) {
              const pending = await tx.select({
                predictionId: predictionRows.id,
                modelVersionId: predictionRows.modelVersionId,
                market: predictionRows.market,
                inputSnapshot: predictionRows.inputSnapshot,
                publishedAt: predictionRows.publishedAt
              }).from(predictionRows).innerJoin(
                predictionOutcomes, eq(predictionRows.id, predictionOutcomes.predictionId)
              ).where(and(
                eq(predictionRows.fixtureId, fixtureId),
                eq(predictionOutcomes.settlementStatus, "pending")
              ));
              const settledByModel = new Map<number, Array<Record<string, unknown>>>();
              for (const prediction of pending) {
                const snapshot = prediction.inputSnapshot as Record<string, unknown> | null;
                const selection = typeof snapshot?.selection === "string" ? snapshot.selection : "";
                let outcome: string | null = null;
                const totalGoals = result.homeGoals + result.awayGoals;
                if (prediction.market === "1x2") {
                  outcome = result.homeGoals > result.awayGoals ? "home" : result.homeGoals < result.awayGoals ? "away" : "draw";
                } else if (prediction.market === "btts") {
                  outcome = result.homeGoals > 0 && result.awayGoals > 0 ? "yes" : "no";
                } else if (prediction.market.startsWith("over_under_")) {
                  const line = Number(prediction.market.slice("over_under_".length)) / 10;
                  if (Number.isFinite(line)) outcome = totalGoals > line ? "over" : "under";
                }
                if (!outcome || !selection) continue;
                await tx.update(predictionOutcomes).set({
                  settlementStatus: "settled",
                  outcome,
                  settledAt: new Date(),
                  settlementSourceRecordId: sourceRecord.id
                }).where(eq(predictionOutcomes.predictionId, prediction.predictionId));
                const modelMarkets = settledByModel.get(prediction.modelVersionId) ?? [];
                modelMarkets.push({
                  predictionId: prediction.predictionId,
                  market: prediction.market,
                  selection,
                  actualOutcome: outcome,
                  correct: selection === outcome,
                  published: prediction.publishedAt !== null
                });
                settledByModel.set(prediction.modelVersionId, modelMarkets);
                settledPredictions += 1;
              }
              for (const [modelVersionId, markets] of settledByModel) {
                await tx.insert(learningEvents).values({
                  fixtureId,
                  modelVersionId,
                  eventType: "fixture_settlement",
                  payload: {
                    sourceCode: SOURCE_CODE,
                    homeGoals: result.homeGoals,
                    awayGoals: result.awayGoals,
                    markets
                  }
                }).onConflictDoNothing();
              }
            }
          }
          accepted += 1;
        } catch (error) {
          rejected += 1;
          issues.push(error instanceof Error ? error.message : "Unclassified SportScore ingestion error.");
        }
      }
    });

    const complete = page.complete !== false && rejected === 0;
    const warnings = page.warnings ?? [];
    await db.update(ingestionRuns).set({
      status: complete ? "completed" : "partial",
      finishedAt: new Date(),
      recordsAccepted: accepted,
      recordsRejected: rejected,
      errorSummary: JSON.stringify({ warnings, issues: issues.slice(0, 25), resultConflicts: conflicts, settledPredictions })
    }).where(eq(ingestionRuns.id, run.id));

    return {
      runId: run.id, fetched: page.records.length, accepted, rejected, resultsInserted,
      settledPredictions, resultConflicts: conflicts, complete, warnings, issues: issues.slice(0, 25)
    };
  } catch (error) {
    await db.update(ingestionRuns).set({
      status: "failed", finishedAt: new Date(),
      recordsAccepted: accepted, recordsRejected: Math.max(rejected, page.records.length - accepted),
      errorSummary: JSON.stringify({ message: error instanceof Error ? error.message : "Ingestion transaction failed." })
    }).where(eq(ingestionRuns.id, run.id));
    throw error;
  }
}
