-- AIVO nutrition schema.
--
-- Only what the user produced is stored here: the scans, the meals, the meal
-- plans and the food preferences. The curated food library and the curated
-- meal library are versioned static data in `packages/nutrition-content`, so
-- they need no seed migration and cannot drift between the clients.
--
-- Nutrition information is sensitive health data. It is never written to logs
-- and never leaves the API.

-- A food scan.
--
-- `image_hash` is the SHA-256 hash of the uploaded image. The unique index on
-- `(user_id, image_hash)` is what makes a repeated upload of the same photo
-- reuse the existing scan instead of running a second inference.
--
-- The image bytes themselves are never stored: only the hash and the analysis
-- result are kept.
CREATE TABLE IF NOT EXISTS "nutrition_scan" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "image_hash" text not null,
  "status" text not null default 'NEEDS_CONFIRMATION',
  "meal_type" text not null,
  "model" text not null,
  "confidence" text not null default 'NEEDS_REVIEW',
  "estimated_nutrition" text not null default '{}',
  "created_at" date not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "nutrition_scan_user_image_unique"
  ON "nutrition_scan" ("user_id", "image_hash");

CREATE INDEX IF NOT EXISTS "nutrition_scan_user_idx" ON "nutrition_scan" ("user_id");

-- The foods the AI identified in a scan.
CREATE TABLE IF NOT EXISTS "nutrition_scan_candidate" (
  "id" text not null primary key,
  "scan_id" text not null references "nutrition_scan" ("id") on delete cascade,
  "food_id" text,
  "name" text not null,
  "local_name" text,
  "amount_value" real not null,
  "amount_unit" text not null,
  "grams" real not null,
  "raw_confidence" real not null,
  "confidence" text not null,
  "nutrition" text not null default '{}',
  "nutrition_source" text not null,
  "position" integer not null default 0
);

CREATE INDEX IF NOT EXISTS "nutrition_scan_candidate_scan_idx"
  ON "nutrition_scan_candidate" ("scan_id");

-- A logged meal.
--
-- The nutrition of a meal is stored with the meal so that the diary never has
-- to be recomputed from the foods, but it is always derived from the foods
-- that are stored next to it.
CREATE TABLE IF NOT EXISTS "nutrition_meal" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "type" text not null,
  "consumed_at" date not null,
  "source" text not null,
  "scan_id" text references "nutrition_scan" ("id") on delete set null,
  "nutrition" text not null default '{}',
  "created_at" date not null,
  "updated_at" date not null
);

CREATE INDEX IF NOT EXISTS "nutrition_meal_user_date_idx"
  ON "nutrition_meal" ("user_id", "consumed_at");

-- The foods of a logged meal.
CREATE TABLE IF NOT EXISTS "nutrition_meal_food" (
  "id" text not null primary key,
  "meal_id" text not null references "nutrition_meal" ("id") on delete cascade,
  "name" text not null,
  "name_en" text,
  "amount_value" real not null,
  "amount_unit" text not null,
  "grams" real not null,
  "nutrition" text not null default '{}',
  "nutrition_source" text not null,
  "confidence" text,
  "position" integer not null default 0
);

CREATE INDEX IF NOT EXISTS "nutrition_meal_food_meal_idx"
  ON "nutrition_meal_food" ("meal_id");

-- A meal plan.
CREATE TABLE IF NOT EXISTS "nutrition_meal_plan" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "period" text not null,
  "budget_amount" real,
  "currency" text not null default 'VND',
  "request_hash" text not null,
  "created_at" date not null
);

-- The hash makes a repeated plan request idempotent: the same request returns
-- the plan that already exists instead of building a second one.
CREATE UNIQUE INDEX IF NOT EXISTS "nutrition_meal_plan_request_unique"
  ON "nutrition_meal_plan" ("user_id", "request_hash");

CREATE INDEX IF NOT EXISTS "nutrition_meal_plan_user_idx"
  ON "nutrition_meal_plan" ("user_id");

-- The meals of a plan.
CREATE TABLE IF NOT EXISTS "nutrition_meal_plan_meal" (
  "id" text not null primary key,
  "plan_id" text not null references "nutrition_meal_plan" ("id") on delete cascade,
  "day_index" integer not null,
  "meal_type" text not null,
  "curated_meal_id" text not null,
  "name" text not null,
  "name_en" text,
  "nutrition" text not null default '{}',
  "price_amount" real,
  "price_source" text,
  "price_observed_at" date,
  "prep_minutes" integer not null default 0,
  "completed" integer not null default 0,
  "completed_meal_id" text references "nutrition_meal" ("id") on delete set null,
  "position" integer not null default 0
);

CREATE INDEX IF NOT EXISTS "nutrition_meal_plan_meal_plan_idx"
  ON "nutrition_meal_plan_meal" ("plan_id");

-- The explicit food preferences of the user.
--
-- Only what the user explicitly said is stored here. AIVO never infers a
-- dietary or health condition from the behaviour of the user.
CREATE TABLE IF NOT EXISTS "nutrition_food_preference" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "kind" text not null,
  "value" text not null,
  "created_at" date not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "nutrition_food_preference_unique"
  ON "nutrition_food_preference" ("user_id", "kind", "value");

CREATE INDEX IF NOT EXISTS "nutrition_food_preference_user_idx"
  ON "nutrition_food_preference" ("user_id");
