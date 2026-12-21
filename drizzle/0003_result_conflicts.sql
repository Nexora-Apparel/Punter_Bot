CREATE TABLE IF NOT EXISTS "result_conflicts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "fixture_id" uuid NOT NULL REFERENCES "fixtures"("id"),
  "existing_source_record_id" uuid REFERENCES "source_records"("id"),
  "candidate_source_record_id" uuid NOT NULL REFERENCES "source_records"("id"),
  "existing_home_goals" integer NOT NULL CHECK ("existing_home_goals" >= 0),
  "existing_away_goals" integer NOT NULL CHECK ("existing_away_goals" >= 0),
  "candidate_home_goals" integer NOT NULL CHECK ("candidate_home_goals" >= 0),
  "candidate_away_goals" integer NOT NULL CHECK ("candidate_away_goals" >= 0),
  "detected_at" timestamptz NOT NULL DEFAULT now(),
  "resolution_status" varchar(24) NOT NULL DEFAULT 'open',
  "resolved_at" timestamptz,
  "resolution_note" text
);
CREATE UNIQUE INDEX IF NOT EXISTS "result_conflicts_candidate_uq"
  ON "result_conflicts" ("fixture_id", "candidate_source_record_id", "candidate_home_goals", "candidate_away_goals");
CREATE INDEX IF NOT EXISTS "result_conflicts_status_detected_idx"
  ON "result_conflicts" ("resolution_status", "detected_at");
