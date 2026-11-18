-- AIVO subscription schema.
--
-- The subscription is the only authority of a paid access: the API resolves
-- the entitlements of a user from this table on every guarded request, so a
-- client can never widen its own access.
--
-- The historical data of a user is never touched by this schema: an expired
-- trial or a downgrade never deletes a workout, a meal, a measurement or a
-- report.

-- The subscription of a user.
--
-- One row per user: the unique constraint is what makes "one active
-- subscription per user" an invariant of the database and not only of the
-- service.
CREATE TABLE IF NOT EXISTS "subscription" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "plan" text not null default 'FREE',
  "status" text not null default 'FREE',
  "billing_interval" text,
  "trial_started_at" text,
  "trial_ends_at" text,
  "current_period_started_at" text,
  "current_period_ends_at" text,
  "cancel_at_period_end" integer not null default 0,
  -- The version of the price the subscriber agreed on.
  --
  -- A price change never rewrites the price of an existing subscriber.
  "price_version" text,
  "provider" text,
  "provider_customer_id" text,
  "provider_subscription_id" text,
  "created_at" text not null,
  "updated_at" text not null
);

-- One subscription per user.
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_user_idx"
  ON "subscription" ("user_id");

-- The events of the subscription.
--
-- The events are the history of the subscription: they make a repeated
-- webhook safe, because an event that was already recorded is never applied
-- twice.
CREATE TABLE IF NOT EXISTS "subscription_event" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "type" text not null,
  -- The provider that emitted the event.
  --
  -- Added on 2026-11-19: the first version of this migration indexed the
  -- column without creating it. A database created before that date gets
  -- the column from `0016_aivo_billing_payments.sql`.
  "provider" text,
  -- The identifier of the event at the provider.
  --
  -- It makes the processing of a webhook idempotent.
  "provider_event_id" text,
  "plan" text,
  "status" text,
  "payload" text not null default '{}',
  "created_at" text not null
);

-- One event of a provider at most once.
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_event_provider_idx"
  ON "subscription_event" ("provider", "provider_event_id");

-- The events of a user, most recent first.
CREATE INDEX IF NOT EXISTS "subscription_event_user_idx"
  ON "subscription_event" ("user_id", "created_at" DESC);

-- The usage of the features of a user.
--
-- The row is the counter of a feature in a window. The counter is incremented
-- atomically, so two concurrent requests never exceed the limit of the plan.
--
-- The window is identified by its start, so a quota of a week and a quota of
-- a month never share a counter.
CREATE TABLE IF NOT EXISTS "feature_usage" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "feature" text not null,
  "window" text not null,
  "window_start" text not null,
  "window_end" text not null,
  -- The number of operations the user consumed.
  "used" integer not null default 0,
  -- The number of operations that were reserved but not committed yet.
  "reserved" integer not null default 0,
  "created_at" text not null,
  "updated_at" text not null
);

-- One counter per user, per feature and per window.
CREATE UNIQUE INDEX IF NOT EXISTS "feature_usage_window_idx"
  ON "feature_usage" ("user_id", "feature", "window_start");

-- The counters of a user, for the usage screen.
CREATE INDEX IF NOT EXISTS "feature_usage_user_idx"
  ON "feature_usage" ("user_id", "window_start");
