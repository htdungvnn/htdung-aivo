-- The guide of the exercises.
--
-- The migration creates the schema of the guides. The rows are written by the
-- seed of AIVO, under `packages/seed/sql`, so a change of the schema and a
-- change of the data never travel together.
--
-- The guide of an exercise tells the user where the phone goes and how the
-- movement looks. It is an asset of the product, not a measurement of the
-- user: the same guide is shown to every user, so the row holds no owner.
--
-- The picture of the anatomy lives in R2, not in D1: the bytes of a picture
-- are large and they never change once they are uploaded. D1 keeps the
-- address of the object and the text of the guide, so a client can read the
-- whole guide in one query.
--
-- The text of the guide is copy, so it is stored the way every other
-- sentence of the product is stored: as a key of the dictionary and the
-- numbers it is based on. The API never returns a sentence; it returns the
-- key and the client writes the words in the language of the reader.
CREATE TABLE IF NOT EXISTS "catalog_exercise_guide" (
  "exercise_id" text not null primary key,
  -- The key of the object of the picture in the bucket of the exercises.
  -- It is what the object is called inside R2, and it never changes when
  -- the public address does.
  "anatomy_key" text,
  -- The public address of the picture of the anatomy. It is the address the
  -- clients load.
  "anatomy_url" text,
  -- The media type of the picture, such as "image/webp".
  "anatomy_media_type" text,
  -- The size of the picture, when it is known.
  "anatomy_width" integer,
  "anatomy_height" integer,
  -- The phases of the movement, as the JSON of the phases.
  --
  -- Every phase carries the key of its title and the key of its body, plus
  -- the numbers the sentences are based on:
  --
  --   [{"id":"start","title":{"key":"..."},"body":{"key":"...","vars":{}}}]
  --
  -- The order of the array is the order of the movement.
  "phases" text not null default '[]',
  -- The setup of the camera, as the JSON of the summary.
  --
  -- The summary carries the key of the name of the angle and the key of the
  -- explanation, exactly like the phases:
  --
  --   {"angle":{"key":"..."},"body":{"key":"..."}}
  --
  -- It is null when the exercise has no camera setup to show.
  "camera" text,
  -- The day the guide was added to the catalogue.
  "created_at" date not null
);

CREATE INDEX IF NOT EXISTS "catalog_exercise_guide_created_idx"
  ON "catalog_exercise_guide" ("created_at");
