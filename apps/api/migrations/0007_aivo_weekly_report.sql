-- AIVO weekly report schema.
--
-- A weekly report is the summary of one completed week of a user. It is
-- sensitive wellness data: it is never written to logs and never leaves the
-- API.
--
-- A week is identified by its local dates (`YYYY-MM-DD`) in the timezone of
-- the user, never by the dates of the server. The unique constraint on the
-- period makes the generation idempotent: a retry never creates a second
-- report and never sends a second email.

-- One weekly report of one user.
--
-- Every summary, every metric and every text of the report is stored as JSON.
-- The JSON is written by the deterministic engine of `packages/analytics` and
-- by the model, which may only rewrite the wording of the content.
CREATE TABLE IF NOT EXISTS "weekly_report" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "period_start" text not null,
  "period_end" text not null,
  "timezone" text not null,
  "status" text not null,
  "email_status" text not null default 'NOT_SCHEDULED',
  "is_first_report" integer not null default 0,
  "overview" text not null default '[]',
  "goal" text not null default '{}',
  "workout" text not null default '{}',
  "nutrition" text not null default '{}',
  "activity" text not null default '{}',
  "recovery" text not null default '{}',
  "missions" text not null default '{}',
  "body" text not null default '{}',
  "trends" text not null default '[]',
  "content" text not null default '{}',
  "score" text not null default '{}',
  "generated_at" text,
  "ai_generated_at" text,
  "emailed_at" text,
  "created_at" text not null,
  "updated_at" text not null
);

-- One report per user and per period.
--
-- This constraint is what makes the generation idempotent.
CREATE UNIQUE INDEX IF NOT EXISTS "weekly_report_user_period_idx"
  ON "weekly_report" ("user_id", "period_start", "period_end");

-- The reports of a user, newest first.
CREATE INDEX IF NOT EXISTS "weekly_report_user_period_end_idx"
  ON "weekly_report" ("user_id", "period_end" DESC);

-- The preferences of the weekly report of a user.
--
-- The preferences are independent from the account and the security emails:
-- the user can unsubscribe from the weekly report without losing an
-- important email.
CREATE TABLE IF NOT EXISTS "weekly_report_preference" (
  "user_id" text not null primary key references "auth_user" ("id") on delete cascade,
  "enabled" integer not null default 1,
  "delivery_day" integer not null default 1,
  "delivery_hour" integer not null default 7,
  "timezone" text not null default 'Asia/Ho_Chi_Minh',
  "detail_level" text not null default 'SUMMARY',
  "email_enabled" integer not null default 1,
  "created_at" text not null,
  "updated_at" text not null
);
