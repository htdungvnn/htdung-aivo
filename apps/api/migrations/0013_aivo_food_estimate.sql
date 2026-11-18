-- AIVO food estimates.
--
-- The nutrition of a food the curated library does not know, estimated once
-- and shared by every user. The scan reads this table before it asks a model,
-- so a dish is only ever estimated once.
--
-- The row holds no user and no photo: only the normalized name, the name and
-- the nutrition of 100 grams, in plain columns so a row stays small and can be
-- reviewed or corrected by hand.
CREATE TABLE IF NOT EXISTS "nutrition_food_estimate" (
  -- The name without diacritics, in lower case. One estimate per name.
  "name_key" text not null primary key,
  "name" text not null,
  "calories" real not null,
  "protein" real not null,
  "carbohydrates" real not null,
  "fat" real not null,
  "fiber" real not null,
  "typical_serving_grams" real not null,
  -- Always `AI_ESTIMATED`: a reviewed food moves to the curated library.
  "source" text not null default 'AI_ESTIMATED',
  "prompt_version" text not null,
  "created_at" text not null
);
