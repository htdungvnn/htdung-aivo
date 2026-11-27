-- AIVO AI control schema.
--
-- The switch that stops every call to a model, for example when the usage of
-- the day went past the free allowance of Workers AI. The switch lives in D1
-- so a deployment never resets it.

-- The state of the switch. The table holds exactly one row.
--
-- The row itself is written by the seed of AIVO, under `packages/seed/sql`,
-- so the schema and the data never travel together.
CREATE TABLE IF NOT EXISTS "ai_control" (
  "id" integer not null primary key check ("id" = 1),
  -- 1 when the models may be called, 0 when every call is refused.
  "enabled" integer not null default 1,
  -- Why the switch was last changed, for example FREE_QUOTA_EXCEEDED.
  "reason" text,
  "updated_at" text not null
);

-- The spending of a day.
--
-- The automatic budget sums the cost of the rows of the current day, so the
-- sum reads a range of this index instead of the whole table.
CREATE INDEX IF NOT EXISTS "ai_usage_created_idx"
  ON "ai_usage" ("created_at");
