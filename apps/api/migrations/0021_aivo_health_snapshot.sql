-- The materialized health state of a user.
--
-- Every event that changes the body or the diet writes one row here. The row
-- is the conclusion of the deterministic engine at that moment, so every
-- screen of the product reads the same numbers.
--
-- The row is a summary and never a source: the meals, the sessions and the
-- measurements stay the truth of what the user did. The snapshot is the truth
-- of what the app concluded, and it carries the moment of that conclusion.
CREATE TABLE IF NOT EXISTS "user_health_snapshot" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "date" text not null,
  "timezone" text not null,
  "nutrition_target" text not null default '{}',
  "body_state" text not null default '{}',
  "recovery" text,
  "load" text not null default '{}',
  "daily_steps" integer,
  "missing_inputs" text not null default '[]',
  "computed_at" text not null
);

-- The latest snapshot of a user is the state that is in force.
CREATE INDEX IF NOT EXISTS "user_health_snapshot_user_computed_idx"
  ON "user_health_snapshot" ("user_id", "computed_at" DESC);

-- The history of the day is read for the report and the weekly plan.
CREATE INDEX IF NOT EXISTS "user_health_snapshot_user_date_idx"
  ON "user_health_snapshot" ("user_id", "date");
