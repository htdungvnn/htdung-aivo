-- AIVO AI usage schema.
--
-- Every inference the Worker runs is recorded here, so the cost of AIVO can
-- be measured instead of guessed.
--
-- The rows hold no content: only the identifiers of the feature and of the
-- task, the model that answered, the number of the tokens and the cost.
-- The prompt and the answer never reach this table, because they carry the
-- health and the nutrition data of the users.

-- One inference of the Worker.
--
-- The row is written after the inference, whether it succeeded or not, so a
-- failure is as visible as a success.
CREATE TABLE IF NOT EXISTS "ai_usage" (
  "id" text not null primary key,
  -- The owner of the request. It is null for a request that is not attached
  -- to a user, such as a scheduled report.
  "user_id" text references "auth_user" ("id") on delete cascade,
  -- The feature and the task of the request.
  "feature" text not null,
  "task" text not null,
  -- The logical tier and the model that answered.
  "model_tier" text not null,
  "model" text not null,
  -- The number of the attempts of the request, and whether one of them used
  -- a fallback model.
  "attempts" integer not null default 1,
  "fallback_used" integer not null default 0,
  -- The number of the tokens of the input and of the answer.
  "input_tokens" integer not null default 0,
  "output_tokens" integer not null default 0,
  -- The estimated cost of the request, in US dollars.
  "estimated_cost" real not null default 0,
  -- The actual cost of the request, in US dollars, when the provider
  -- reported it.
  "actual_cost" real,
  -- The duration of the request, in milliseconds.
  "latency_ms" integer not null default 0,
  -- Whether the request succeeded.
  "success" integer not null default 0,
  -- The reason of the failure, when the request failed.
  "failure_reason" text,
  -- The version of the prompt, so the quality of a prompt can be measured.
  "prompt_version" text,
  "created_at" text not null
);

-- The usage of a feature over the time.
--
-- The dashboard reads the usage of a day with this index.
CREATE INDEX IF NOT EXISTS "ai_usage_feature_created_idx"
  ON "ai_usage" ("feature", "created_at" DESC);

-- The usage of a user over the time.
CREATE INDEX IF NOT EXISTS "ai_usage_user_created_idx"
  ON "ai_usage" ("user_id", "created_at" DESC);