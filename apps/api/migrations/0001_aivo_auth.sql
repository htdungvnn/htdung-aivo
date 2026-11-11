-- AIVO authentication schema.
--
-- Naming is intentionally distinct from the legacy better-auth style tables so
-- that the AIVO owned authentication model is unambiguous.
--
-- Secrets are never stored in plaintext:
--   * `auth_session.token_hash` stores a HMAC-SHA256 hash of the session token.
--   * `auth_otp_challenge.code_hash` stores a HMAC-SHA256 hash of the OTP code.

CREATE TABLE IF NOT EXISTS "auth_user" (
  "id" text not null primary key,
  "email" text,
  "display_name" text,
  "avatar_url" text,
  "created_at" date not null,
  "updated_at" date not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "auth_user_email_unique"
  ON "auth_user" ("email")
  WHERE "email" IS NOT NULL;

CREATE TABLE IF NOT EXISTS "auth_identity" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "provider" text not null,
  "provider_user_id" text not null,
  "email" text,
  "email_verified" integer not null default 0,
  "created_at" date not null,
  "updated_at" date not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "auth_identity_provider_unique"
  ON "auth_identity" ("provider", "provider_user_id");

CREATE INDEX IF NOT EXISTS "auth_identity_user_idx" ON "auth_identity" ("user_id");

CREATE TABLE IF NOT EXISTS "auth_session" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "token_hash" text not null unique,
  "expires_at" date not null,
  "revoked_at" date,
  "created_at" date not null,
  "updated_at" date not null
);

CREATE INDEX IF NOT EXISTS "auth_session_user_idx" ON "auth_session" ("user_id");

CREATE TABLE IF NOT EXISTS "auth_otp_challenge" (
  "id" text not null primary key,
  "email" text not null,
  "code_hash" text not null,
  "expires_at" date not null,
  "attempts" integer not null default 0,
  "consumed_at" date,
  "created_at" date not null
);

CREATE INDEX IF NOT EXISTS "auth_otp_challenge_email_idx" ON "auth_otp_challenge" ("email");

-- Single use login challenges used to hand a session to the Mobile deep link
-- without ever exposing a session token in a URL.
CREATE TABLE IF NOT EXISTS "auth_exchange_code" (
  "id" text not null primary key,
  "code_hash" text not null unique,
  "session_id" text not null references "auth_session" ("id") on delete cascade,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "redirect_uri" text not null,
  "expires_at" date not null,
  "consumed_at" date,
  "created_at" date not null
);

-- Short lived, single use OAuth `state` values bound to a login transaction.
CREATE TABLE IF NOT EXISTS "auth_oauth_state" (
  "id" text not null primary key,
  "state_hash" text not null unique,
  "provider" text not null,
  "client" text not null,
  "redirect_uri" text not null,
  "post_auth_redirect" text not null,
  "expires_at" date not null,
  "consumed_at" date,
  "created_at" date not null
);

-- Rate limit buckets. Keys are hashed so that raw emails / IPs are not stored.
CREATE TABLE IF NOT EXISTS "auth_rate_limit" (
  "key" text not null primary key,
  "count" integer not null,
  "last_request_at" integer not null
);
