-- AIVO payments and trial binding.
--
-- 1. The events of a subscription get the "provider" column that the first
--    version of 0010 indexed without creating. The table is rebuilt instead
--    of altered, so the migration works whether the column exists (a
--    database created after the fix of 0010) or not (an older database).
-- 2. The orders of the payment gateway.
-- 3. The claims of the trial, so a trial is granted once per account, per
--    email and per phone number.

CREATE TABLE "subscription_event_rebuilt" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "type" text not null,
  "provider" text,
  "provider_event_id" text,
  "plan" text,
  "status" text,
  "payload" text not null default '{}',
  "created_at" text not null
);

INSERT INTO "subscription_event_rebuilt"
  ("id", "user_id", "type", "provider_event_id", "plan", "status", "payload",
   "created_at")
SELECT "id", "user_id", "type", "provider_event_id", "plan", "status",
       "payload", "created_at"
FROM "subscription_event";

DROP TABLE "subscription_event";

ALTER TABLE "subscription_event_rebuilt" RENAME TO "subscription_event";

-- One event of a provider at most once. The events of AIVO itself carry no
-- provider identifier, and SQLite never considers two NULL values equal.
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_event_provider_idx"
  ON "subscription_event" ("provider", "provider_event_id");

CREATE INDEX IF NOT EXISTS "subscription_event_user_idx"
  ON "subscription_event" ("user_id", "created_at" DESC);

-- The orders of the payment gateway.
--
-- An order is created when the checkout starts and is paid when the gateway
-- confirms the payment. The amount and the price version are copied from the
-- plan catalogue at the checkout, so a price change never changes an order
-- that is already open.
CREATE TABLE IF NOT EXISTS "billing_order" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  -- The number the gateway knows the order by.
  "invoice_number" text not null,
  "provider" text not null,
  "plan" text not null,
  "billing_interval" text not null,
  "amount_vnd" integer not null,
  "price_version" text not null,
  "channel" text not null,
  -- PENDING, PAID or FAILED.
  "status" text not null default 'PENDING',
  "provider_transaction_id" text,
  "paid_at" text,
  "created_at" text not null,
  "updated_at" text not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "billing_order_invoice_idx"
  ON "billing_order" ("invoice_number");

CREATE INDEX IF NOT EXISTS "billing_order_user_idx"
  ON "billing_order" ("user_id", "created_at" DESC);

-- The claims of the trial.
--
-- The key is a HMAC of the kind and of the normalized value (the account,
-- an OAuth identity, an email or a phone number): the raw email or phone is
-- never stored here. The primary key makes a claim unique, so a second
-- account that shares an email or a phone with a first one never gets a
-- second trial.
--
-- "user_id" deliberately references nothing: a deleted account keeps its
-- claims, so deleting and recreating an account never grants a new trial.
CREATE TABLE IF NOT EXISTS "trial_claim" (
  "claim_key" text not null primary key,
  "kind" text not null,
  "user_id" text not null,
  "created_at" text not null
);
