# AI Model Routing — Implementation

> Status: Implemented (Phase 1)
> The specification lives in
> [`docs/features/ai-routing/README.md`](README.md). The plan lives in
> [`docs/plans/2026-11-15-ai-routing.md`](../../plans/2026-11-15-ai-routing.md).

## What was built

The AI of AIVO goes through one router. A feature describes what it needs, the
router resolves the cheapest model that satisfies the description, runs it,
validates the answer, escalates to a stronger model when the answer is
unusable and records what the inference cost.

No feature names a model any more.

## The pieces

### The shared routing package (`packages/ai`)

The pure logic of the routing, with no clock, no database and no network:

| File                | What it holds                                                    |
| ------------------- | ---------------------------------------------------------------- |
| `src/types.ts`      | The contracts: the tiers, the capabilities, the request.          |
| `src/registry.ts`   | The registry of the models.                                        |
| `src/cost.ts`       | The estimation of the tokens and of the cost.                     |
| `src/policy.ts`     | The policies of the features, the budgets and the ladder.        |
| `src/router.ts`     | The selection of the candidates, cheapest first.                  |

The package is the only place that knows what a tier is. The API owns the
execution, the fallback chain and the usage logging.

### The model configuration (`apps/api/src/features/ai/`)

| File                  | What it holds                                                |
| --------------------- | ------------------------------------------------------------ |
| `ai-models.config.ts` | The identifiers and the prices of the models.                |
| `ai.config.ts`        | The resolution of the configuration from the Worker bindings. |
| `ai.router.ts`        | The router: the execution, the fallback and the usage.       |
| `ai-gate.ts`          | The gate: whether a model may be called at all.              |
| `ai-control.routes.ts`| The internal endpoints that switch the AI on and off.        |

The identifiers and the prices live in `ai-models.config.ts` and nowhere else.
The bindings can override them without a change of the source code:

```text
AI_MODEL_CHEAP_TEXT_1=@cf/some/other-model
```

### The usage persistence

The migration `apps/api/migrations/0009_aivo_ai_usage.sql` creates the table
`ai_usage`. The repository
`apps/api/src/db/repositories/ai-usage.repository.ts` writes to it.

The table holds the metadata of an inference and never its content: no
prompt, no answer, no measurement. The health and the nutrition data of the
users never reach it.

### The features go through the router

Four features used to call a model directly. They now ask the router for a
task:

| Feature       | Task                              | Tier            |
| ------------- | --------------------------------- | --------------- |
| Nutrition     | `NUTRITION.FOOD_IMAGE_RECOGNITION` | `VISION`        |
| Coach         | `COACH.SIMPLE_ANSWER`             | `CHEAP_TEXT`    |
| Schedule      | `SCHEDULE.EXPLANATION`            | `CHEAP_TEXT`    |
| Weekly report | `REPORT.WEEKLY_SUMMARY`           | `CHEAP_TEXT`    |

The configuration of these features lost their model identifiers: a feature
never knew a model, and now it does not even know where to look for one.

## The flow of a request

```text
Feature
  ↓
Task
  ↓
Policy of the feature        packages/ai/src/policy.ts
  ↓
Tier of the complexity
  ↓
Candidates                   packages/ai/src/router.ts
  ↓
Budget of the task           a multiple of the cheapest candidate
  ↓
Cheapest candidate that fits
  ↓
Call
  ↓
Valid JSON ?
  ├─ yes → Validate → Usable ? → Answer
  └─ no  → Retry the format once → Next candidate
  ↓
Usage recorded in D1
```

## The rules the router follows

### The chain is finite

A request never runs more than `AI_MAX_ATTEMPTS` model calls, and never more
than the number of attempts of the policy of its feature. The ladder of the
escalation is finite too:

```text
CHEAP_TEXT → BALANCED_TEXT → STRONG_REASONING
```

The specialized tiers never climb: a vision request never runs on a text
model.

### The budget is relative

The budget of a task is a multiple of the cost of the cheapest candidate of
the request, so a change of the prices of the providers never invalidates it.

| Budget     | Multiple |
| ---------- | -------- |
| `VERY_LOW` | 4        |
| `LOW`      | 6        |
| `MEDIUM`   | 30       |
| `HIGH`     | 120      |

A model above the budget never runs, whatever the policy of the feature says.

The smallest budget still reaches the next tier of the ladder: the cheapest
balanced model costs about three and a half times the cheapest cheap model,
so a budget below four would make the escalation of the specification
unreachable for the tasks with the smallest budget.

### An invalid answer is no answer

The output of a model is never an application contract. It is parsed against
the schema of the task, and an answer that does not fit is treated as no
answer: the router escalates.

A feature can add a business condition with `accept`, for example a
confidence threshold. An answer that satisfies the schema but not the
condition is also unusable. A feature can accept a degraded answer with
`acceptDegraded`: the router keeps it, but only after the ladder is
exhausted.

### A failure never breaks the feature

The router never throws. A failure is a result, and the feature keeps its
deterministic fallback:

- The nutrition scan asks the user to check the food.
- The schedule keeps the wording of the deterministic engine.
- The coach keeps the explanation of the deterministic engine.
- The weekly report keeps the wording of the deterministic engine.

### The usage never breaks the inference

The write of the usage row is wrapped: a failed write never fails the answer
the user asked for. The usage is an observation, not a contract.

### The prompt layer keeps every prompt small (2026-11-18)

`packages/ai/src/prompt.ts` applies §40 of the specification ("Backend
Aggregation → Relevant Context Selection → Compact JSON → AI") in one place.
Every provider builds its prompt with it:

- `compactFacts` / `encodeFacts` remove what carries no information (`null`,
  an empty string, an empty list or object), keep `0` and `false`, round the
  numbers to one decimal and write JSON without whitespace.
- `buildCompactPrompt` writes one system line: the role, the shared rules
  (only the given facts, no invented number or time, no medical advice, no
  supplement, no shaming), the rules of the task and the language. The rules
  used to be a paragraph repeated in every provider.
- `clampText` and `fitHistory` keep a conversation inside its budget: the
  most recent turns win, every turn is clamped, the oldest are dropped.
- `AI_PROMPT_BUDGETS` gives every `FEATURE.TASK` of a policy an input budget
  and an output cap. The router sends the cap as `max_tokens`, and it is the
  output estimate of the cost, so a model never writes more than the feature
  shows. `prompt-budget.test.ts` asserts every provider against its budget.

The retry of a format now sends its reminder. `buildInput` used to read the
messages of the request instead of the messages of the attempt, so the retry
paid for the same prompt twice without the reminder.

Every provider records a `promptVersion` (`schedule-day-v1`,
`coach-summary-v2`, `coach-chat-v2`, `weekly-report-v2`, `food-vision-v2`),
so `ai_usage` can compare the tokens of two versions.

Estimated input tokens (characters ÷ 4), same inputs, before → after:

| Prompt                         | Before                | After        |
| ------------------------------ | --------------------- | ------------ |
| Schedule notes of a day        | 6 calls × 202 = 1,212 | 1 call × 125 |
| Coach summary                  | 186                   | 118          |
| Coach chat (10 turns)          | 680                   | 390          |
| Coach chat (20 long turns)     | 7,390                 | ≤ 800        |
| Weekly report                  | 269                   | 159          |
| Answer cap (`max_tokens`)      | none                  | 160–600      |

### The context of a prompt is read in bounded windows (2026-11-18)

The facts of a prompt come from D1, and the reads were the larger cost: some
of them read the whole history of a user to keep one day.

| Context        | Before                                                                 | After                                                                 |
| -------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Coach chat     | every meal ever; the **oldest** weight as "the weight"; 12 history rows; the context read before the quota check | `listMealsBetween` for today; `findLatestMeasurement`; 7 rows (6 turns + the question); the quota first, so a refused request reads nothing |
| Schedule notes | every session ever, twice; the day read twice before planning          | sessions of the last 2 days; the duplicate read removed; independent reads in parallel |
| Weekly report  | every meal and every measurement ever; one exercise read per session; 9 reads in sequence | a 2-week window (`momentWindow`), the latest and the oldest weight as one row each, one read for every exercise (`listExercisesForSessions`), all reads in parallel |

Two defects found on the way:

- The chat sent the first weight the user ever recorded as the current weight.
  `listMeasurements(…, 1)` sorts oldest first.
- The weekly report sent `previousCompletedSessions` with the sessions of the
  same week, and the sessions read used a local date as an upper bound
  (`completed_at <= "2026-11-15"`), which dropped the sessions of the last day.

The quota of a chat answer is given back when the model answers nothing, the
same rule as the schedule notes and the weekly report.

`migrations/0012_aivo_index_cleanup.sql` drops four indexes that another index
already covers (`nutrition_scan_user_idx`, `nutrition_meal_plan_user_idx`,
`nutrition_food_preference_user_idx`, `body_weight_measurement_user_measured_idx`)
and adds `coach_recommendation (user_id, session_id)`. It never touches a row.

### The gate stops every call to a model (2026-11-18)

`ai-gate.ts` decides whether a model may be called at all. The router asks
the gate before it chooses a candidate, so a closed gate costs nothing: it
writes no usage row and calls no model.

The gate closes for two reasons:

| Reason         | Meaning                                                            |
| -------------- | ------------------------------------------------------------------ |
| `MANUAL`       | An operator turned the AI off through the internal endpoint.        |
| `DAILY_BUDGET` | The cost recorded since the start of the UTC day reached the limit. |

The state of the switch lives in D1 (`ai_control`, one row), so a deployment
never resets it. The migration `0015_aivo_ai_control.sql` also adds the index
`ai_usage_created_idx`, so the sum of the day reads a range instead of the
whole table.

`AI_DAILY_BUDGET_USD` defaults to `0.11` US dollar a day, the free allowance
of Workers AI. `0` removes the limit; a missing or invalid value falls back
to the default, so a typo never removes the guard.

A gate that cannot read its state lets the models run: the switch protects a
budget, and an outage of D1 must not also take the AI down. The failure is
logged as `ai_gate_unreadable`.

The decision is cached for 30 seconds at the level of the module, because a
Worker builds a router per request. A change made through the endpoint is
visible at once in its own isolate and after one window everywhere else.

The internal endpoints are protected by the `AI_ADMIN_TOKEN` secret, sent as a
bearer token. A missing or wrong token gets the same `404` as an unknown
path, so the endpoints never reveal that they exist. Without the secret they
stay off.

```text
GET  /internal/ai/status
POST /internal/ai/disable   { "reason": "FREE_QUOTA_EXCEEDED" }
POST /internal/ai/enable
```

They are absent from the OpenAPI document and carry no CORS header: an
operator calls them from a terminal, never from a browser.

### One prompt contract for every model (2026-11-28)

`buildCompactPrompt` of `@aivo/ai` is the only place that builds a system
message. The vision provider used to carry its own prompt line, so the food
scanner did not read the rules every other model reads.

The rules of the platform are now two short lines, kept apart so the order
matters: the facts are the only truth, and the safety rule. They are ordered
from the strongest to the weakest, because a small model reads the beginning
of a prompt more reliably than the end.

```text
Use only given facts; never invent or change numbers or times. Missing = unknown.
No medical advice or supplements; no shaming.
```

The two lines cost 30 estimated tokens. The budget of a prompt of `@aivo/ai`
asserts that the system message stays under 60 tokens, so a rule that grows
past the budget fails a test instead of a bill.

The rules are also the reason the facts of a prompt are compacted: a fact that
is `null` says nothing to a model, so it is removed instead of being paid
for.

### The reads of a context are bounded everywhere (2026-11-28)

Every service that reads the context of a feature now reads a window instead
of the whole history of the user. The shared window is `momentWindow` of
`@aivo/analytics`, which covers a range of local days with one day of margin
on each side.

| Service             | Before                                                | After                                          |
| ------------------- | ----------------------------------------------------- | ---------------------------------------------- |
| Dashboard           | every measurement and every meal ever                 | the window of the period and of the one before |
| Analysis            | every measurement and every meal ever                 | the window of the period and of the one before |
| Missions            | every meal, every session and every measurement ever  | the day, in three parallel reads               |
| Coach chat          | every meal ever                                       | the meals of today                              |
| Diary               | every meal ever, three times                          | the window of the day or of the range          |
| Health snapshot     | every session ever                                    | the last session, as one row                    |
| Weekly report       | every snapshot of the period                          | the last snapshot of the period, as one row     |
| Coach recommendation| every session ever, sorted in memory                  | the last session, as one row                    |

Two reads that answered "the oldest one" became one row each:
`findOldestSession` and `findOldestMeasurement`.

The exercises of the sessions of a period are read in one query
(`listExercisesForSessions`) and grouped by `groupExercisesBySession`, so a
period of thirty sessions costs one query instead of thirty.

### A defect found while bounding the reads (2026-11-28)

`resolveGoalStartWeight` of the analysis took the **last** row of the
measurements of the user to mean the **oldest** one, because the list is
sorted ascending. It sent the newest weight of the user as the weight their
goal started from.

The weight of the start of a goal is now read on its own, with
`findOldestMeasurement`, and the function no longer takes a list it cannot
read correctly.

## The models

The prices are the estimated prices of a million tokens, and they change over
time. They are refreshed from the catalog of Cloudflare, never hardcoded in a
feature.

| Tier              | Model                             | Input    | Output   |
| ----------------- | --------------------------------- | -------- | -------- |
| `CHEAP_TEXT`      | `@cf/ibm-granite/granite-4.0-h-micro` | $0.017 | $0.112   |
| `CHEAP_TEXT`      | `@cf/qwen/qwen3-30b-a3b-fp8`       | $0.051   | $0.335   |
| `BALANCED_TEXT`   | `@cf/zai-org/glm-4.7-flash`        | $0.060   | $0.400   |
| `BALANCED_TEXT`   | `@cf/google/gemma-4-26b-a4b-it`   | $0.100   | $0.300   |
| `STRONG_REASONING`| `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | $0.293 | $2.253 |
| `VISION`          | `@cf/meta/llama-3.2-11b-vision-instruct` | $0.049 | $0.676 |
| `VISION`          | `@cf/meta/llama-4-scout-17b-16e-instruct` | $0.270 | $0.850 |
| `EMBEDDING`       | `@cf/baai/bge-m3`                 | $0.012   | —        |
| `SAFETY`          | `@cf/meta/llama-guard-3-8b`       | $0.484   | $0.030   |

The deprecated Llama 3.2 1B and 3B are not used: Cloudflare deprecates them
on the 20th of November 2026.

## The AI Gateway

The router routes every inference through an AI Gateway when
`AI_GATEWAY_ID` is set:

```text
AIVO → AI Gateway → Workers AI
```

The gateway adds the logging, the caching and the rate limiting of the
requests. `default` lets Cloudflare create the gateway of the account on the
first request.

A deployment without a gateway still works: the router calls Workers AI
directly.

## The configuration

| Binding               | Effect                                                            |
| --------------------- | ----------------------------------------------------------------- |
| `AI_GATEWAY_ID`       | Routes every inference through an AI Gateway. Optional.            |
| `AI_MAX_ATTEMPTS`     | Caps the number of model calls of one request. Defaults to `3`.    |
| `AI_TIMEOUT_MS`       | Abandons a model call after this wait. Defaults to `8000`.         |
| `AI_DEADLINE_MS`      | Stops the ladder of a request after this duration. Defaults to `20000`. |
| `AI_MODEL_<TIER>_<N>` | Overrides the model of the position `N` of the tier. Manual override. |
| `AI_DAILY_BUDGET_USD` | The automatic daily limit of the spending. Defaults to `0.11`.     |
| `AI_ADMIN_TOKEN`      | The secret of the internal switch of the AI. Optional.             |

The complete reference lives in [`docs/infra/environment/README.md`](../../infra/environment/README.md).

## The diagnosis of a failure

Every model call that fails writes one `ai_attempt_failed` line to the Worker
log, with the feature, the task, the model, the reason and the first 200
characters of the error of the binding. An empty answer also logs the keys of
the response, never its content. The line never holds a message of the
conversation, an image or an answer.

| Reason              | Meaning                                                     |
| ------------------- | ----------------------------------------------------------- |
| `PROVIDER_ERROR`    | The binding threw: unknown model, quota, refused input.     |
| `EMPTY_RESPONSE`    | The model answered, but no text could be read.              |
| `TIMEOUT`           | The call exceeded `AI_TIMEOUT_MS`, or the request its deadline. |
| `INVALID_JSON`      | The text was not JSON.                                      |
| `VALIDATION_FAILED` | The JSON did not match the schema or the business rule.     |
| `MODEL_UNAVAILABLE` | The router itself failed before a model answered.           |
| `AI_DISABLED`       | The gate is closed: no model was called at all.             |

The router reads the three shapes of an answer of Workers AI: the classic
`response` (a string, or an object when a JSON schema is set), the chat
completion `choices[0].message.content` of the OpenAI compatible models such
as Qwen 3, GLM and Gemma, and the `result` wrapper of the REST API. A
`<think>` block of a reasoning model is dropped before the JSON is parsed.

Before this fix every answer of a chat completion model was read as empty and
recorded as `MODEL_UNAVAILABLE`, and the error of the binding was swallowed.
Every provider now sends the owner of its request, so `ai_usage.user_id` is
filled; the owner is never part of a prompt.

## What is not built yet

Phase 1 does not include:

- the automatic refresh of the prices;
- the benchmarks of the models;
- the cost per successful request;
- the automatic replacement of a model that became expensive;
- the budget of a user;
- the dashboard of the cost;
- the advanced caching;
- the adaptive routing.

The foundation is in place: the registry holds the prices, the usage table
holds the measurements, and the router is the only path to a model. The next
phases only have to read what is already recorded.

## The verification

```bash
pnpm --filter @aivo/ai test
pnpm --filter api test
pnpm --filter api check-types
pnpm --filter api lint
```
