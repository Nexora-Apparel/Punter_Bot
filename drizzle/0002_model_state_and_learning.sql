CREATE TABLE IF NOT EXISTS "model_state_snapshots" (
  "id" serial PRIMARY KEY,
  "model_version_id" integer NOT NULL REFERENCES "model_versions"("id"),
  "competition_id" integer NOT NULL REFERENCES "competitions"("id"),
  "trained_through" timestamptz NOT NULL,
  "state" jsonb NOT NULL,
  "source_coverage" jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "model_state_snapshot_version_competition_uq"
  ON "model_state_snapshots" ("model_version_id", "competition_id");
CREATE INDEX IF NOT EXISTS "model_state_snapshot_competition_created_idx"
  ON "model_state_snapshots" ("competition_id", "created_at");

CREATE TABLE IF NOT EXISTS "learning_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "fixture_id" uuid NOT NULL REFERENCES "fixtures"("id"),
  "model_version_id" integer NOT NULL REFERENCES "model_versions"("id"),
  "event_type" varchar(40) NOT NULL,
  "payload" jsonb NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "learning_event_fixture_version_type_uq"
  ON "learning_events" ("fixture_id", "model_version_id", "event_type");
CREATE INDEX IF NOT EXISTS "learning_event_created_idx" ON "learning_events" ("created_at");
