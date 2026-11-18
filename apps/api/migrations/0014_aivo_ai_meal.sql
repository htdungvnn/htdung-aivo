-- AIVO dishes written by a model.
--
-- When a user swaps the dish of a meal slot and every dish of the curated
-- library and of this table was already offered, a model writes one new dish.
-- The dish is stored once and shared by every user, so the next user who runs
-- out of dishes reads it here instead of paying for a model call.
--
-- The row holds no user: only the slot, the name and the nutrition of one
-- portion, in plain columns.
CREATE TABLE IF NOT EXISTS "nutrition_ai_meal" (
  "id" text not null primary key,
  -- The name without diacritics, in lower case.
  "name_key" text not null,
  -- BREAKFAST, LUNCH or DINNER.
  "meal_type" text not null,
  "name" text not null,
  "calories" real not null,
  "protein" real not null,
  "carbohydrates" real not null,
  "fat" real not null,
  "fiber" real not null default 0,
  "prompt_version" text not null,
  "created_at" text not null
);

-- One dish per name and slot; the dishes of a slot are read by the slot.
CREATE UNIQUE INDEX IF NOT EXISTS "nutrition_ai_meal_slot_name_unique"
  ON "nutrition_ai_meal" ("meal_type", "name_key");
