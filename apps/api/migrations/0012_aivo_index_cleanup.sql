-- AIVO index cleanup.
--
-- The migration only adds and drops indexes. It never touches a row, so it
-- is safe to apply and safe to roll back by recreating a dropped index.
--
-- Every write pays for every index of its table, so an index that another
-- index already covers only costs storage and write time.

-- `nutrition_scan_user_image_unique (user_id, image_hash)` already serves
-- every lookup by `user_id`: the single-column index is its prefix.
DROP INDEX IF EXISTS "nutrition_scan_user_idx";

-- `nutrition_meal_plan_request_unique (user_id, request_hash)` already
-- serves every lookup by `user_id`.
DROP INDEX IF EXISTS "nutrition_meal_plan_user_idx";

-- `nutrition_food_preference_unique (user_id, kind, value)` already serves
-- every lookup by `user_id`.
DROP INDEX IF EXISTS "nutrition_food_preference_user_idx";

-- `body_weight_measurement_user_measured_unique` has the same columns in
-- the same order as this index.
DROP INDEX IF EXISTS "body_weight_measurement_user_measured_idx";

-- The recommendations of a session are read by `user_id` and `session_id`.
-- The only index was `(user_id, created_at)`, so the read scanned every
-- recommendation of the user.
CREATE INDEX IF NOT EXISTS "coach_recommendation_user_session_idx"
  ON "coach_recommendation" ("user_id", "session_id");
