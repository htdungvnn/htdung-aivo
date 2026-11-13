-- AIVO onboarding schema.
--
-- The onboarding answers are sensitive wellness information, so they are kept
-- in a single row per user and are never written to logs or analytics.
--
-- `onboarding_profile.data` stores the normalized profile as JSON. The
-- measurements inside it are always metric (centimeters, kilograms), no
-- matter which unit system the user picked in the client.

CREATE TABLE IF NOT EXISTS "onboarding_profile" (
  "user_id" text not null primary key references "auth_user" ("id") on delete cascade,
  "status" text not null default 'NOT_STARTED',
  "current_step" text not null default 'WELCOME',
  "data" text not null default '{}',
  "dismissed" integer not null default 0,
  "created_at" date not null,
  "updated_at" date not null,
  "completed_at" date
);

CREATE INDEX IF NOT EXISTS "onboarding_profile_status_idx"
  ON "onboarding_profile" ("status");

-- The initial plan generated from the onboarding profile.
--
-- The unique index on `user_id` guarantees that a user can only ever own one
-- initial plan, which is what makes the completion endpoint idempotent.
CREATE TABLE IF NOT EXISTS "initial_plan" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "data" text not null,
  "created_at" date not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "initial_plan_user_unique"
  ON "initial_plan" ("user_id");
