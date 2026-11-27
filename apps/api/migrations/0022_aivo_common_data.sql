-- The common data of AIVO.
--
-- The migration creates the schema of the common data. The rows are written
-- by the seed of AIVO, under `packages/seed/sql`, so a change of the schema
-- and a change of the data never travel together.

--
-- The observed price of a food of the curated library.
--
-- The library itself stays in `packages/nutrition-content`: it is versioned
-- with the code and the Web app builds the public calorie pages from it at
-- build time. This table holds only what was *observed*, so a price review
-- is a row, not a release.
--
-- The unique index on `(food_id, observed_at)` makes a repeated observation
-- of the same day idempotent.
CREATE TABLE IF NOT EXISTS "nutrition_price_observation" (
  "id" text not null primary key,
  "food_id" text not null,
  "price_vnd" integer not null,
  "observed_at" date not null,
  "source" text not null default 'CURATED_ESTIMATE',
  "created_at" date not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "nutrition_price_observation_food_date_unique"
  ON "nutrition_price_observation" ("food_id", "observed_at");

CREATE INDEX IF NOT EXISTS "nutrition_price_observation_food_idx"
  ON "nutrition_price_observation" ("food_id", "observed_at");

--
-- A program template.
--
-- A template is the shape of a week: how many days, what each day trains
-- and in which order. It is data, not code: the product edits it without a
-- release.
--
-- The version is the version of the template. The API refuses a template
-- whose version is older than the one of the code, so a template can never
-- drift silently.
CREATE TABLE IF NOT EXISTS "catalog_program_template" (
  "id" text not null primary key,
  "focus" text not null,
  "days_per_week" integer not null,
  "days" text not null,
  "version" text not null,
  "created_at" date not null
);

CREATE INDEX IF NOT EXISTS "catalog_program_template_focus_idx"
  ON "catalog_program_template" ("focus", "days_per_week");
