-- AIVO coach schema.
--
-- The coach stores what the device measured and what the server calculated.
-- The camera frames, the landmarks and the video are never stored: the device
-- only uploads the metrics of the session.
--
-- A workout session is sensitive health information. It is never written to
-- logs and never leaves the API.

-- A workout session.
--
-- `session_id` is the identifier the device generated. The unique index on
-- `(user_id, session_id)` is what makes the upload idempotent: the same
-- session uploaded twice updates the existing row instead of creating a
-- second one.
CREATE TABLE IF NOT EXISTS "coach_workout_session" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "session_id" text not null,
  "started_at" date not null,
  "completed_at" date not null,
  "duration_seconds" integer not null default 0,
  "perceived_exertion" integer,
  "processing_mode" text not null default 'unknown',
  "device_platform" text not null default 'unknown',
  "summary" text not null default '{}',
  "created_at" date not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "coach_workout_session_user_session_unique"
  ON "coach_workout_session" ("user_id", "session_id");

CREATE INDEX IF NOT EXISTS "coach_workout_session_user_idx"
  ON "coach_workout_session" ("user_id", "completed_at");

-- The exercises of a session.
CREATE TABLE IF NOT EXISTS "coach_workout_exercise" (
  "id" text not null primary key,
  "session_id" text not null references "coach_workout_session" ("id") on delete cascade,
  "exercise_id" text not null,
  "sets" integer not null default 0,
  "target_reps" integer,
  "detected_reps" integer not null default 0,
  "valid_reps" integer not null default 0,
  "average_rep_duration_ms" real,
  "minimum_angle" real,
  "maximum_angle" real,
  "form_issues" text not null default '[]'
);

CREATE INDEX IF NOT EXISTS "coach_workout_exercise_session_idx"
  ON "coach_workout_exercise" ("session_id");

-- The body state after a session.
--
-- The state is calculated by the deterministic engine first. The AI only
-- explains it, so the row always carries the numbers the engine produced.
CREATE TABLE IF NOT EXISTS "coach_body_state" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "session_id" text not null references "coach_workout_session" ("id") on delete cascade,
  "state" text not null default '{}',
  "confidence" real not null default 0,
  "created_at" date not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "coach_body_state_session_unique"
  ON "coach_body_state" ("session_id");

CREATE INDEX IF NOT EXISTS "coach_body_state_user_idx"
  ON "coach_body_state" ("user_id", "created_at");

-- The recommendations of a session.
CREATE TABLE IF NOT EXISTS "coach_recommendation" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "session_id" text not null references "coach_workout_session" ("id") on delete cascade,
  "type" text not null,
  "title" text not null,
  "reason" text not null,
  "payload" text,
  "created_at" date not null
);

CREATE INDEX IF NOT EXISTS "coach_recommendation_user_idx"
  ON "coach_recommendation" ("user_id", "created_at");
