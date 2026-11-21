-- The copy of the recommendations of the coach.
--
-- A recommendation used to store its title and its reason as raw prose, in
-- one language only. The API never returns a sentence any more: it returns
-- the key of the sentence and the numbers it is based on, and the client
-- writes the words in the language of the reader.
--
-- "copy" holds the two descriptors as JSON:
--
--   {"title": {"key": "engineCopy.coach.recovery.title"},
--    "reason": {"key": "engineCopy.coach.recovery.reason"}}
--
-- The "title" and the "reason" columns stay: they carry the legacy rows and
-- they keep the rows of an older release readable. A row without a copy is
-- normalised on the read, exactly like a weekly report of an older release.
ALTER TABLE "coach_recommendation" ADD COLUMN "copy" text;

