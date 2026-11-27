-- AIVO index optimisation.
--
-- The migration only adds and drops indexes. It never touches a row, so it
-- is safe to apply and safe to roll back by recreating a dropped index.
--
-- Every index costs storage and slows every write of its table, so an index
-- is only created when it answers a query the product actually runs, and a
-- redundant index is dropped.

-- The OTP challenges of an email are read as the latest unconsumed one.
--
-- The only index was `(email)`, so the read found the rows of the email and
-- then sorted them. The index below answers the read in one step, and it
-- serves the write of the attempts too.
CREATE INDEX IF NOT EXISTS "auth_otp_challenge_email_created_idx"
  ON "auth_otp_challenge" ("email", "created_at" DESC);

-- The index of the snapshots of the health state is `(user_id, date)`.
--
-- The weekly report reads the last snapshot of a period, and it read the
-- whole history of the period to find it. The read is now bounded to one
-- row, and the index `(user_id, computed_at DESC)` of the table already
-- answers it in one step: it finds the rows of the user and returns them
-- already ordered by the moment of the computation.
--
-- The index `(user_id, date)` is therefore no longer the answer to a query
-- the product runs, and it is dropped: every index costs storage and slows
-- every write of the table.
DROP INDEX IF EXISTS "user_health_snapshot_user_date_idx";
