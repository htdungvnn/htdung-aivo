-- The photos of the scanned meals.
--
-- The photo of a meal is the input of the recalculation of its nutrition and
-- it is shown in the reports and in the dish history. The bytes live in R2,
-- not in D1: they are deleted after a month by the lifecycle rule of the
-- bucket, while the food names and the nutrition stay in D1 forever.
--
-- The key stays in D1 when the object is gone. It then says where the photo
-- used to be, so the clients show a placeholder instead of a broken image.

-- The key of the photo of a scan.
--
-- The photo is uploaded when the scan is analysed, before the meal exists:
-- the user confirms the scan in a second step, and the meal takes the key
-- of the photo of its scan. The object is never moved, so the key of a scan
-- stays the key of the meal it becomes.
ALTER TABLE "nutrition_scan" ADD COLUMN "image_key" text;

-- The key of the photo, the media type of the photo and the nutrition the AI
-- recalculated from it.
--
-- They are columns of the meal and not a table of their own, because a
-- report reads the meals of a period in one query and needs the photo and
-- the estimate of the same row.
--
-- "photo_key" is empty for a meal the user entered by hand: such a meal has
-- no photo, and the clients show a placeholder.
--
-- "ai_nutrition" holds the estimate the model produced from the photo. It
-- never replaces the curated nutrition, which stays the nutrition of the
-- meal. It is empty when the recalculation did not run or when its answer
-- was dropped as implausible.
--
-- The tables are not rebuilt: the meals are read by every report, and a
-- rebuild would drop the foods of the meals that reference them.
ALTER TABLE "nutrition_meal" ADD COLUMN "photo_key" text;

ALTER TABLE "nutrition_meal" ADD COLUMN "media_type" text;

ALTER TABLE "nutrition_meal" ADD COLUMN "ai_nutrition" text;
