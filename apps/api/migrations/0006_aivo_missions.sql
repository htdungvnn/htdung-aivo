-- AIVO daily missions and streak schema.
--
-- The missions, the progress of a day and the streak of a user are the
-- authoritative state of the daily loop. They are sensitive wellness data:
-- they are never written to logs and never leave the API.
--
-- A day is identified by its local date (`YYYY-MM-DD`) in the timezone of
-- the user, never by the date of the server.

-- One mission of one day.
--
-- The identifier is derived from the user, the day and the kind of the
-- mission, so the generation of a day is idempotent: the same day always
-- produces the same missions.
CREATE TABLE IF NOT EXISTS "daily_mission" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "date" text not null,
  "kind" text not null,
  "type" text not null,
  "target" real not null,
  "current_value" real not null default 0,
  "unit" text not null,
  "difficulty" text not null,
  "xp_reward" integer not null,
  "status" text not null,
  "source" text not null,
  "manual" integer not null default 0,
  "created_at" date not null,
  "completed_at" text
);

CREATE INDEX IF NOT EXISTS "daily_mission_user_date_idx"
  ON "daily_mission" ("user_id", "date");

-- The progress of a day towards the daily goal.
--
-- The progress is stored, so the history of the streak can be rebuilt and
-- the calendar can show what the user achieved on a day.
CREATE TABLE IF NOT EXISTS "daily_progress" (
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "date" text not null,
  "earned_xp" integer not null default 0,
  "required_xp" integer not null default 0,
  "total_available_xp" integer not null default 0,
  "goal_completed" integer not null default 0,
  "perfect_day" integer not null default 0,
  "protected" integer not null default 0,
  "completed_mission_count" integer not null default 0,
  "total_mission_count" integer not null default 0,
  "created_at" date not null,
  "updated_at" date not null,
  primary key ("user_id", "date")
);

-- The streak of a user.
--
-- The state is stored, so the streak of a user survives the settlement of
-- a day and never depends on a scheduled job.
CREATE TABLE IF NOT EXISTS "user_streak" (
  "user_id" text not null primary key references "auth_user" ("id") on delete cascade,
  "current_streak" integer not null default 0,
  "longest_streak" integer not null default 0,
  "last_successful_date" text,
  "streak_freeze_count" integer not null default 0,
  "total_successful_days" integer not null default 0,
  "total_perfect_days" integer not null default 0,
  "lifetime_xp" integer not null default 0,
  "last_evaluated_date" text,
  "created_at" date not null,
  "updated_at" date not null
);