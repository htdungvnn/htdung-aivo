-- The referral program of AIVO.
--
-- A user invites a friend with a code. When the friend redeems the code
-- after their trial started, the friend gets extra days of the trial and
-- the inviter gets a day of access.

-- The invite code of a user. A code is created once and never changes, so a
-- link that was shared keeps working.
CREATE TABLE IF NOT EXISTS "referral_code" (
  "user_id" text not null primary key references "auth_user" ("id") on delete cascade,
  "code" text not null,
  "created_at" text not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "referral_code_code_idx"
  ON "referral_code" ("code");

-- One redemption per invited user: the primary key is the invitee, so a code
-- is never redeemed twice by the same person.
--
-- The days are stored with the redemption, so a later change of the rules
-- never rewrites what a user received. `inviter_days` is 0 when the inviter
-- had already reached the limit of rewards.
CREATE TABLE IF NOT EXISTS "referral" (
  "invitee_user_id" text not null primary key references "auth_user" ("id") on delete cascade,
  "id" text not null,
  "inviter_user_id" text not null references "auth_user" ("id") on delete cascade,
  "code" text not null,
  "invitee_days" integer not null,
  "inviter_days" integer not null,
  "created_at" text not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "referral_id_idx" ON "referral" ("id");

CREATE INDEX IF NOT EXISTS "referral_inviter_idx"
  ON "referral" ("inviter_user_id");
