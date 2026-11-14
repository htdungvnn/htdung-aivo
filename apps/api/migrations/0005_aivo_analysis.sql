-- AIVO body measurements schema.
--
-- The weight of the user is sensitive wellness information. It is never
-- written to logs and never leaves the API.
--
-- The onboarding profile only carries the weight the user typed once, when
-- they filled in the questionnaire. The analytics need the history of the
-- weight, so the measurements live in their own table, owned by the body
-- feature.

-- One measurement of the body of the user.
--
-- `measured_at` is the moment of the measurement with its offset. The day the
-- measurement belongs to is derived from it with the timezone of the user, so
-- the day is never the day of the server.
CREATE TABLE IF NOT EXISTS "body_weight_measurement" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "weight_kg" real not null,
  "body_fat_percent" real,
  "waist_cm" real,
  "measured_at" text not null,
  "created_at" date not null
);

CREATE INDEX IF NOT EXISTS "body_weight_measurement_user_measured_idx"
  ON "body_weight_measurement" ("user_id", "measured_at");

-- The unique index on `(user_id, measured_at)` makes the upload idempotent:
-- the same measurement sent twice updates the existing row instead of
-- creating a second one.
CREATE UNIQUE INDEX IF NOT EXISTS "body_weight_measurement_user_measured_unique"
  ON "body_weight_measurement" ("user_id", "measured_at");
