-- AIVO schedule schema.
--
-- The schedule is the orchestration layer of AIVO: it decides what the user
-- does, when they do it and why. The schedule is sensitive wellness data:
-- it is never written to logs and never leaves the API.
--
-- A day is identified by its local date (`YYYY-MM-DD`) in the timezone of
-- the user, never by the date of the server.

-- One activity of one day.
--
-- The identifier is derived from the user, the day and the kind of the
-- activity, so the generation of a day is idempotent: the same day always
-- produces the same activities.
CREATE TABLE IF NOT EXISTS "schedule_item" (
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
  -- The wording the model produced for the place of the activity. It is an
  -- explanation of the reason, never the reason itself: the deterministic
  -- reason stays in place whatever the model answers.
  "explanation" text,
  "metadata" text,
  "created_at" date not null,
  "updated_at" date not null
);

CREATE INDEX IF NOT EXISTS "schedule_item_user_date_idx"
  ON "schedule_item" ("user_id", "date");

-- The availability and the preferences of the schedule of a user.
--
-- The preferences are stored as a JSON document, because they are read and
-- written as a whole: the engine never reads a single field of them.
CREATE TABLE IF NOT EXISTS "schedule_preference" (
  "user_id" text not null primary key references "auth_user" ("id") on delete cascade,
  "availability" text not null,
  "preferred_workout_time" text not null,
  "workout_duration_minutes" integer not null,
  "workouts_per_week" integer not null,
  "preferred_rest_day" integer,
  "wake_up_time" text not null,
  "sleep_time" text not null,
  "meal_times" text not null,
  "timezone" text not null,
  "created_at" date not null,
  "updated_at" date not null
);
