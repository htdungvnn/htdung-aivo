-- The images of the curated meals.
--
-- The suggested dishes are easier to choose when the user can see them, so
-- every dish of the curated library can carry a picture.
--
-- The bytes live in R2, not in D1: the picture of a dish is an asset of the
-- product and not a measurement of the user. D1 keeps only the address of
-- the object, so the catalog of the dishes stays a small table of rows and
-- never holds a byte.
--
-- The table is seeded by hand, one row per dish of the library. A dish
-- without a row has no image, and the clients draw a placeholder instead of
-- a broken picture: the image is an addition to the library, never a
-- condition of it.
--
-- The address is a public address of the object in the bucket of the media.
-- It carries no secret and no identifier of the user: a dish of the library
-- is the same picture for every user, so the picture never sits behind the
-- session of the API.
CREATE TABLE IF NOT EXISTS "catalog_meal_image" (
  "meal_id" text not null primary key,
  -- The key of the object in the bucket. It is what the object is called
  -- inside R2, and it never changes when the public address does.
  "object_key" text not null,
  -- The public address of the picture. It is the address the clients load.
  "public_url" text not null,
  -- The media type of the picture, such as "image/webp".
  "media_type" text not null default 'image/webp',
  -- The size of the picture, when it is known.
  "width" integer,
  "height" integer,
  -- The day the picture was added to the catalog.
  "created_at" date not null
);

CREATE INDEX IF NOT EXISTS "catalog_meal_image_created_idx"
  ON "catalog_meal_image" ("created_at");
