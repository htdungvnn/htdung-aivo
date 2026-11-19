-- AIVO schedule: the "explanation" column.
--
-- The first version of 0008 created "schedule_item" without the
-- "explanation" column. The column was added to 0008 afterwards, so a
-- database that applied the first version never got it, and every read of
-- the schedule failed with "no such column: explanation" (GET
-- /schedule/today and /schedule/week answered 500).
--
-- SQLite has no "ADD COLUMN IF NOT EXISTS", so the table is rebuilt: the
-- migration works whether the column exists or not. The explanation is the
-- optional wording of the model; it is not copied, and the schedule writes
-- it again (or keeps its deterministic reason) on the next generation.

CREATE TABLE "schedule_item_rebuilt" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "date" text not null,
  "type" text not null,
  "title_key" text,
  "title" text not null,
  "description" text,
  "start_time" text not null,
  "end_time" text not null,
  "duration_minutes" integer not null,
  "priority" text not null,
  "status" text not null,
  "source" text not null,
  "related_entity_id" text,
  "is_locked" integer not null default 0,
  "reason" text,
  "explanation" text,
  "metadata" text,
  "created_at" date not null,
  "updated_at" date not null
);

INSERT INTO "schedule_item_rebuilt"
  ("id", "user_id", "date", "type", "title_key", "title", "description",
   "start_time", "end_time", "duration_minutes", "priority", "status",
   "source", "related_entity_id", "is_locked", "reason", "metadata",
   "created_at", "updated_at")
SELECT "id", "user_id", "date", "type", "title_key", "title", "description",
       "start_time", "end_time", "duration_minutes", "priority", "status",
       "source", "related_entity_id", "is_locked", "reason", "metadata",
       "created_at", "updated_at"
FROM "schedule_item";

DROP TABLE "schedule_item";

ALTER TABLE "schedule_item_rebuilt" RENAME TO "schedule_item";

CREATE INDEX IF NOT EXISTS "schedule_item_user_date_idx"
  ON "schedule_item" ("user_id", "date");
