# Review: the exercises, the common data and the formulas of AIVO

> Review date: 2026-11-20
> Scope: the exercise catalogue, the seed data of the common information, the
> formulas of the deterministic engine and the monetization surface that
> depends on them.
> Nature: a review. It is a snapshot of a moment and it is never updated
> afterwards. The decisions it proposes live in
> [`docs/plans/2026-11-20-exercise-seed-and-engine-formulas.md`](../plans/2026-11-20-exercise-seed-and-engine-formulas.md).

---

## 1. What was asked

Three requests, in one sentence each:

1. **Review and design more exercises** for the AI Coach.
2. **Seed data migration** for the common information of the product.
3. **Optimize and design more formulas** for the deterministic engine.

And one goal behind them: **give the user more choices, keep the user engaged
and make the user pay for the product.**

The three requests are not three separate pieces of work. They are one loop:

```text
more exercises  →  more variety in the plan  →  a user with more options
more formulas   →  a plan that adapts          →  a user who sees progress
more choices    →  a reason to pay               →  a user who stays
```

This review therefore looks at the three of them together, and at the fourth
thing they all depend on: the data the product reads.

---

## 2. The state of the product, as it stands

### 2.1 The exercises

Fourteen exercises are supported. They are declared as the `ExerciseId` union
in `packages/types/src/coach.ts`, described by the catalogue of
`packages/coach-content/src/catalogue.ts`, and tracked by the profiles of
`packages/coach-content/src/exercises.ts`.

| Family     | Exercises                                                                  |
| ---------- | -------------------------------------------------------------------------- |
| Lower body | `SQUAT`, `LUNGE`, `GLUTE_BRIDGE`, `HIP_HINGE`, `WALL_SIT`, `CALF_RAISE`    |
| Upper body | `PUSH_UP`, `KNEE_PUSH_UP`, `SHOULDER_PRESS`, `LATERAL_RAISE`, `BICEP_CURL` |
| Core       | `PLANK`, `SIT_UP`, `SUPERMAN`                                              |

The catalogue is a good design. It carries the difficulty, the equipment, the
muscle groups with their contribution, the families, and the dictionary keys
of the name and the description, so the mobile picker, the plan engine and
the recovery engine can never disagree about an exercise. The plan of
2026-11-19 did this work well, and the two recalibrations it caused
(`plank-v2`, `push-up-v2`) are recorded honestly in
`docs/features/coach-ai/implementation.md`.

**The gap.** A home user in Vietnam with a mat, a wall and two bottles of
water has 14 movements. A PPL split or an upper/lower split cannot be built
from them: there is no pull movement that is not a dumbbell curl, no hinge
that loads the spine, and no single-leg exercise worth the name. The
catalogue covers the _sides_ of the body well and the _patterns_ of movement
badly.

### 2.2 The formulas

`packages/analytics` holds 16 modules: 7,485 lines of source and 11,432
lines with the tests. Everything is a pure function, every number has a
documented formula, and every missing input stays missing instead of becoming
a guess. This is the strongest part of the codebase and it deserves to be
protected.

The gaps are not in the quality of the formulas but in their _coverage_:

| Area      | What exists                                                                   | What is missing                                                                      |
| --------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Energy    | Mifflin-St Jeor in `apps/api/src/features/onboarding/plan.service.ts`         | The target never adapts to what the user actually weighs                             |
| Strength  | `calculateTrainingVolume` exists but is **never called outside its own test** | e1RM, training max, RIR, RPE, progressive overload, deload                           |
| Load      | `calculateSessionLoad` = minutes × RPE                                        | Acute:chronic workload ratio, monotony, strain                                       |
| Programs  | `WEEKLY_SPLITS` in the plan service, `sessionFocusOf` in the plan engine      | A real template engine: no PPL, no upper/lower, no per-day exercise selection        |
| Nutrition | Adherence, calorie balance, macro series                                      | TDEE recalibration, weekly budget optimizer with the real prices, meal-variety score |

### 2.3 The common data

The curated data lives in the packages, not in the database:

| Data                   | Where                                             | Size                  |
| ---------------------- | ------------------------------------------------- | --------------------- |
| Foods                  | `packages/nutrition-content/src/foods.ts`         | 81 foods              |
| Meals                  | `packages/nutrition-content/src/meals.ts`         | 24 meals              |
| Exercises              | `packages/coach-content/src/catalogue.ts`         | 14                    |
| Plans and entitlements | `apps/api/src/features/billing/billing.config.ts` | 3 plans × 12 features |

`apps/api/migrations/0003_aivo_nutrition.sql` says it explicitly:

> The curated food library and the curated meal library are versioned static
> data in `packages/nutrition-content`, so they need no seed migration and
> cannot drift between the clients.

**This is the right decision today** and it should not be overturned lightly.
Static data in a package has three properties a D1 table does not have: it is
typed, it is versioned with the code, and it is available at build time to
the Web app (the sitemap and the 81 public calorie pages are generated from
`FOOD_PAGES` at build time, with no database involved).

**But it has one real limitation**, and it is exactly the limitation the
request names. Static data cannot be _extended without a deploy_. A food
price in Ho Chi Minh City moves; a new dish appears; a dish disappears when a
restaurant closes. Today the answer is "edit the package and redeploy".

The right fix is not "move the food library into D1". The right fix is to
split the data by its **write cadence**:

```text
Static and versioned (packages)   →  the structure, the recipes, the templates
Writable and shared (D1)          →  the prices, the observations, the versions
```

### 2.4 The monetization

This is where the request lands, and it deserves a blunt statement.

The catalog of the plans is well built. Three plans, twelve features, the
entitlements live in one file, the clients never guess, the guard is the
single place a paid feature is checked. `packages/billing-content` turns the
entitlements into rows a client can render.

**But four of the twelve features are never metered anywhere.** The guard is
called for six features:

| Feature               | Guarded?                                                   | Where                                                                      |
| --------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------- |
| `AI_COACH`            | yes                                                        | `apps/api/src/features/coach/chat.service.ts`                              |
| `NUTRITION_SCAN`      | yes                                                        | `apps/api/src/features/nutrition/scan/food-scan.service.ts`                |
| `MEAL_RECOMMENDATION` | yes                                                        | `apps/api/src/features/nutrition/recommendation/recommendation.service.ts` |
| `MEAL_PLAN`           | yes                                                        | `apps/api/src/features/nutrition/planning/meal-plan.service.ts`            |
| `MEAL_REPLACEMENT`    | yes                                                        | `apps/api/src/features/schedule/schedule-meals.ts`, `meal-plan.service.ts` |
| `AI_SCHEDULE`         | yes                                                        | `apps/api/src/features/schedule/schedule.service.ts`                       |
| `ADVANCED_ANALYTICS`  | **no**                                                     | nowhere                                                                    |
| `AI_WEEKLY_REPORT`    | **no**                                                     | nowhere                                                                    |
| `HEALTH_AI`           | **no** (never paywalled, by design)                        | —                                                                          |
| `AI_EXPLANATION`      | **no**                                                     | nowhere                                                                    |
| `HISTORY_DAYS`        | **no** (read through `billing.historyDays`, not the guard) | `apps/api/src/features/billing/billing.service.ts`                         |

`ADVANCED_ANALYTICS` and `AI_WEEKLY_REPORT` are **disabled on the Free plan
and enabled on the paid plans, and nothing checks them.**

The two failures are different in kind, and both are real:

- **`AI_WEEKLY_REPORT` guards a route that exists.** `GET /weekly-reports`,
  `GET /weekly-reports/latest` and `GET /weekly-reports/:id` are served to
  every authenticated caller, whatever the plan. A Free user receives the
  full weekly report today.
- **`ADVANCED_ANALYTICS` guards a route that does not exist.** The analysis
  feature serves seven routes — `/overview`, `/body`, `/nutrition`,
  `/workouts`, `/movement`, `/recovery` and `/insights` — and none of them
  is guarded, because there is no "advanced" analysis yet. The entitlement
  is a promise the product has not kept.

This matters for the whole request, because the new formulas are exactly
what those two features are supposed to sell.

---

## 3. Findings

Eleven findings. Each one names the evidence and the consequence.

### F1 — Two paid features are never checked

**Evidence.** `ADVANCED_ANALYTICS` and `AI_WEEKLY_REPORT` are `enabled: false`
for `FREE` in `apps/api/src/features/billing/billing.config.ts`, but no call
site of `guard.require` or `guard.reserve` names either of them.

**Consequence.** The Free plan of the specification is not enforced. The
weekly report is free for everyone today, and the advanced analytics are
free for everyone because they do not exist yet — the entitlement sells a
feature that was never built.

**Fix.** Guard the weekly report with `AI_WEEKLY_REPORT`, and either build
the advanced analysis behind `ADVANCED_ANALYTICS` or remove the entitlement
from the matrix. The review of the product §26 freezes the feature list of
V1, so a promise that is never kept is worse than no promise: it is a price
the user pays for nothing.

### F2 — The nutrition target only follows the body when the user edits it

**Evidence.** `apps/api/src/features/nutrition/target.service.ts` reads the
target from the stored `initial_plan` and returns it unchanged.
`apps/api/src/features/profile/profile.service.ts` does recompute it — but
only when the user **edits their age, sex, height or weight by hand**, via
`PUT /profile/body`. The measurements of the weight, the ones the app takes
itself, never reach the formula: `body_weight_measurement` is read by the
body feature and by the analysis, and never by the target.

**Consequence.** A user who loses 5 kg and never opens the profile screen
keeps the calories of their weight 5 kg ago. The adherence of
`packages/analytics/src/nutrition.ts` is measured against a target the body
no longer needs, and the number the user sees — "1,840 kcal" — is quietly
wrong for months.

The gap is precisely the one that matters: **the target does not follow the
measurements.** A user weighs themselves because the app asks them to; the
app then ignores what it collected. This is the biggest source of the "the
app does not understand me" feeling, and it is also the easiest to sell: a
body that adapts is a body that keeps its plan.

### F3 — The plan engine has no program

**Evidence.** `packages/analytics/src/workout-plan.ts` chooses the exercises
of a session from a flat catalogue ordered by a hardcoded preference, and
`sessionFocusOf` rotates `LOWER_BODY`, `UPPER_BODY`, `FULL_BODY` by the index
of the training day. `apps/api/src/features/onboarding/plan.service.ts` holds
a `WEEKLY_SPLITS` record of seven arrays of strings.

**Consequence.** Every week of every user is the same rotation. There is no
PPL, no upper/lower, no way to express "I want to push on Monday". The
exercises are chosen by _muscle family_ and by a hardcoded catalogue order,
not by _movement pattern_: `candidatesFor` in
`packages/analytics/src/workout-plan.ts` filters on `avoidFamilies` and
ranks on `matchesFocus`, and the catalogue order breaks every tie. So a
lower body session that avoided the quadriceps would still pick a lunge
before a glute bridge, because both are `LOWER_BODY` and the lunge comes
first in the catalogue. The user asked for more choices; the engine cannot
express a choice yet.

### F4 — `calculateTrainingVolume` is dead code

**Evidence.** `packages/analytics/src/workout.ts` exports
`calculateTrainingVolume(sets, reps, loadKg)`. The only reference in the
repository is `packages/analytics/src/workout.test.ts`.

**Consequence.** The one formula that would carry a strength progression is
written, tested and never used. It is also the formula that does not fit the
product: `loadKg` is never known, because the coach tracks _bodyweight_
movements with a camera.

### F5 — The recovery engine reads only the last session

**Evidence.** `recentSessionLoad` in `packages/analytics/src/recovery.ts`
returns `sessions[sessions.length - 1].load` — the load of the last session
and nothing else. The acute:chronic ratio, the monotony and the Foster
strain — the three numbers of the training-load literature that actually
predict an injury — are nowhere in the repository. The engine does compute a
local variable named `strain` in `recoveryStateForMuscle`, but it is a
per-muscle load×recency product for a single group, not the weekly strain.

**Consequence.** The readiness of the user is decided by the session of
yesterday. A user who trained hard three days in a row is told they are
"ready", because the last session was light.

### F6 — The common data cannot change without a deploy

**Evidence.** The 81 foods carry `priceVnd` and `priceObservedAt` inside
`packages/nutrition-content/src/foods.ts`. The prices are read at build time
by the Web app and at runtime by the API. There is no table that holds a
price, and no table that holds a version of the library.

**Consequence.** A price review is a code review and a deploy. The
`priceObservedAt` field says "the day the estimate was reviewed", but there
is no mechanism to review it without shipping a release.

### F7 — `EXERCISE_CANDIDATES` duplicates the catalogue

**Evidence.** `apps/api/src/features/coach/recommendation.service.ts` holds a
list of six candidates with a Vietnamese name, an English name, the families
and the intensity. The catalogue holds the same information for fourteen
exercises, and the implementation note records the duplication as a known
deviation.

**Consequence.** The recommendation service can recommend an exercise the
catalogue does not know, and it names the exercises itself, so a rename in the
dictionary does not reach the recommendation.

### F8 — Two spellings of the muscle family

**Evidence.** `MuscleFamily` is declared twice: in
`packages/coach-content/src/catalogue.ts` and in
`packages/analytics/src/workout-plan.ts`. The two are structurally identical
but not nominally identical.

**Consequence.** `packages/analytics` depends on `@aivo/coach-content` already,
so the duplication buys nothing and forces a cast at the boundary. It is the
same shape of problem as `calculateTrainingVolume`: two copies of one truth.

### F9 — The weekly report is a paid feature with no price

**Evidence.** `AI_WEEKLY_REPORT` is `enabled: false` on Free, `limit: null`
on Plus and Pro, and it is in the copy of the dictionary but not in
`PRICING_FEATURES` of `packages/billing-content/src/index.ts`.

**Consequence.** The weekly report is the artifact the user is most likely to
open on a Monday and the one most likely to be screenshotted and shared. It
is the natural anchor of a retention loop, and it is currently invisible in
the pricing page.

### F10 — The body state is never written

**Evidence.** `BodyStateService.calculate` in
`apps/api/src/features/coach/body-state.service.ts` is the only writer of
the table `coach_body_state`. It is called from
`apps/api/src/features/coach/coach.services.test.ts` and from nowhere else.
The route `GET /coach/body-state` only ever calls `getLatest`, which reads
the table. The route `POST /coach/workout-sessions` stores the session and
returns; it never calculates a state.

**Consequence.** The table is empty in production, so:

- `GET /coach/body-state` always answers `null`.
- `RecommendationService.getLatest` reads a body state that was never
  calculated, and falls back to a neutral one. The recommendations of the
  coach have no readiness, no fatigue and no muscle load to reason about.
- The chat context (`chat.context.ts`) reads the same empty table, so the
  coach has no state to talk about.

The whole body-state feature is present, tested and inert. It is the
clearest proof that a number which is **computed at the moment it is read**
is a number nobody bothers to compute.

### F11 — The health state is computed in three different places

**Evidence.** The state of the user is recomputed by each reader, from the
raw rows, with a different code each time:

| The reader        | Where                                  | What it computes                                    |
| ----------------- | -------------------------------------- | --------------------------------------------------- |
| The schedule      | `schedule.service.ts`, `recoveryState` | The minutes trained today, against three thresholds |
| The weekly report | `weekly-report.service.ts`             | The whole period, from the meals and the sessions   |
| The analysis      | `analysis.service.ts`                  | The nutrition and the body of the period            |

**Consequence.** Two screens can show two numbers for the same day, because
two readers answer the same question with two pieces of code. And there is
no **history of the conclusion**: the report can say what the user ate and
whether they hit a target, but it cannot say that the target moved, when it
moved, or why — because the target was never recorded as a fact of the day.

The owner asked for exactly this on 2026-11-20: recompute everything with
the engine right after each workout and each meal, and write the result into
D1, so the report, the weekly plan and the history all read the same
materialized state.

---

## 4. What is right and must be protected

A review that only lists defects is a list of defects. These are the decisions
of AIVO that the next piece of work must not undo.

| Decision                                                | Why it is right                                                                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| The curated data lives in a package, not in D1          | It is typed, versioned and available at build time to the 81 public calorie pages and the sitemap, with no database |
| Every number is a pure function in `packages/analytics` | A model never produces a number; the API and the device can never disagree                                          |
| A missing input stays missing                           | `calculateBmi` returns `null` without a height rather than guessing; the whole product is honest about its data     |
| The guard is the single place a paid feature is checked | A client can never decide that a feature is available                                                               |
| The safety features are never paywalled                 | `HEALTH_AI` is on every plan; the safety of the user comes before the revenue                                       |
| The recovery carries its missing inputs                 | The user is never shown a confident number built on data that is not there                                          |
| The catalogue is one source of truth for an exercise    | The plan, the recovery and the picker read the same metadata                                                        |

---

## 5. The design, in one page

The detail lives in the plan. This is the shape of it.

```text
┌─ MORE CHOICES ───────────────────────────────────────────────┐
│                                                              │
│  exercise catalogue      +  pattern dimension                │
│  14 exercises today      →  PUSH / PULL / SQUAT / HINGE /    │
│                            BRIDGE / CARRY / ROTATION / CORE  │
│                            8 patterns × 14 = 112 slots       │
│                                                              │
│  program engine          +  template per goal & days/week    │
│  one hardcoded rotation  →  FULL_BODY / UPPER_LOWER / PPL /  │
│                            CONDITIONING / MOBILITY            │
│                            selected by goal + equipment +     │
│                            days + recovery                    │
│                                                              │
│  strength formulas       +  e1RM, training max, RIR,         │
│  one dead function       →  progressive overload, deload      │
│                                                              │
└──────────────────────────────────────────────────────────────┘

┌─ KEEP THE USER ──────────────────────────────────────────────┐
│                                                              │
│  materialized state       the engine runs at every event     │
│  every reader recomputes  →  one snapshot in D1, read by     │
│  the state on its own       the report, the plan and history  │
│                                                              │
│  TDEE recalibration       the target follows the weight       │
│  the target ignores the   trend of 14 days, not the plan      │
│  measurements                                          │
│                                                              │
│  ACWR + monotony          the load of a week, not of yesterday│
│  one session decides      injury risk and readiness           │
│                                                              │
│  variety score            the plan repeats itself             │
│  the optimizer penalises  →  a number the user can see        │
│  repetition silently                                                │
│                                                              │
└──────────────────────────────────────────────────────────────┘

┌─ MAKE THEM PAY ──────────────────────────────────────────────┐
│                                                              │
│  AI_WEEKLY_REPORT    →  the anchor of the paid plan          │
│  MEAL_PLAN           →  the budget optimizer (paid)         │
│  PROGRAM_TEMPLATES   →  new: the PPL / upper-lower plans    │
│  ADVANCED_ANALYTICS  →  new: the formulas of this review    │
│                         (built in piece 6, guarded there)   │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 6. The seed data: what goes in D1 and what stays in a package

This is the decision the request names, so it gets its own section.

**The rule.** Data goes into D1 when it has a **write cadence** that is
faster than a deploy. Data stays in a package when it is part of the code.

| Data                                                              | Destination | Reason                                                                              |
| ----------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------- |
| The structure of the food library (id, name, category, per-100 g) | package     | Versioned with the code; the build-time pages need it                               |
| The **price** of a food, and the day it was observed              | **D1**      | A price changes weekly; it does not deserve a release                               |
| The structure of the meal library (recipe, steps)                 | package     | It is content, it is versioned                                                      |
| The **price** of a meal                                           | **D1**      | Same reason                                                                         |
| The template of a program (the days, the slots)                   | **D1**      | It is data, it will be edited by the product, it will be extended without a release |
| The exercise catalogue (the metadata, the profile)                | package     | It is code: the tracker reads it, the fixtures depend on it, the build needs it     |
| The `priceObservedAt` of the library                              | **D1**      | It is the marker of the last review                                                 |

**The shape.** Two tables, both written by a migration and both read through a
repository:

```text
nutrition_price_observation
  id            text primary key
  food_id       text not null        -- the id of the package library
  price_vnd     integer not null     -- the observed price
  observed_at   date not null        -- the day of the observation
  source        text not null        -- CURATED_ESTIMATE | MERCHANT_CURRENT | USER_ENTERED

catalog_program_template
  id            text primary key
  goal          text not null        -- LOSE_FAT | BUILD_MUSCLE | ...
  days_per_week integer not null
  focus         text not null        -- FULL_BODY | UPPER_LOWER | PPL | CONDITIONING | MOBILITY
  days          text not null        -- the JSON of the days
  version       text not null        -- the version of the template
```

The key is the **first table is a delta, not a copy**. The food library stays
in the package; the table holds only what was _observed_, and the API reads
the price of a food as "the latest observation, or the value of the package
when there is none". A seed migration inserts the observations of today, so
the table is never empty and the fallback is never the common path.

**Why not put the food library itself in D1.** Three reasons, in order of
weight:

1. The Web app builds 81 public pages and a sitemap from `FOOD_PAGES` at
   build time. A D1 table would mean a database read at build time, which
   breaks the static export and adds a build-time dependency on a remote
   service.
2. The typed shape of a food — `per100g`, `typicalServingGrams`, `pieceGrams`
   — is what makes the nutrition arithmetic safe. A table would make it a
   bag of nullable columns.
3. The library is _reviewed content_. It deserves a code review.

**Why the price is different.** A price is an _observation_. It has a date, a
source and a confidence, and it is allowed to be wrong. It is the exact
opposite of a recipe.

---

## 7. The formulas, and where each one lands

Every formula below is a pure function in `packages/analytics`. None of them
reads a clock, a database or a network.

### 7.1 The energy engine

```text
BMR   = 10·weight + 6.25·height − 5·age + (5 | −161)
TDEE  = BMR × activityFactor
```

`BMR` and `TDEE` already exist inside `plan.service.ts`, but they are
_private to the onboarding_, so the API cannot recompute the target when the
body changes. The change is to move the formula into
`packages/analytics/src/energy.ts` and to have the onboarding and the
profile service both read it.

**The new part is the recalibration**, and it is the part that makes the user
stay:

```text
expectedChangePerWeek = (target − TDEE) × 7 / 7700     -- kg/week, signed
actualChangePerWeek   = (weight of the last day − weight 7 days ago)
adaptation            = actual − expected                -- kg/week
```

- `adaptation < −0.15` — the user loses faster than the target asks:
  the target is too low, it is raised by 5 %.
- `adaptation > +0.15` — the user does not lose: the target is lowered by
  5 %.
- otherwise the target is kept.

The 5 % step is deliberate. A target that jumps to the "right" value in one
day breaks the trend the user is watching; a target that moves by 5 % a week
reads as the app following the body.

**Guard.** The recalibration needs at least 7 days of measurements and a
weight change of at least 0.3 kg. Below that the weight is water, and the
target is kept. The engine must never move a target because the user
weighed 400 g less after dinner.

**What moves and what follows.** The recalibration touches the **calories**
only. The macros are recomputed from the new calories, so they keep their
ratio and their anchor to the weight: the protein stays a quantity of the
body, and the fat and the carbohydrate stay shares of the diet. The plan of
2026-11-20 settles this in §5.3.

**The floor.** The recalibrated calories never go below the calorie floor of
the safety policy. The floor is applied after the adjustment, exactly as the
onboarding applies it.

**The trigger.** The recalibration happens **on every event** — a meal, a
workout, a measurement — and the recalibrated value is written into the
**materialized snapshot**, so every reader sees the same number. The Worker
has no scheduler today — `wrangler.jsonc` declares no cron and `index.ts`
exports no `scheduled` handler — so a daily job would mean new
infrastructure for a benefit that is not yet visible. The event is the
better trigger anyway: the recalibration needs the measurements of the body
and the meals of the day, and both are known the moment the user acts.

**The materialized snapshot.** The snapshot is a row of D1 that carries the
target, the state of the body, the recovery and the load of the week, and it
is written at the moment of every event. It is the substrate that F10 and
F11 describe: the body state that is never written becomes a state that is
written, and the three readers that answer the same question in three ways
become three readers of one row.

### 7.2 The strength engine

```text
e1RM (Epley)    = weight × (1 + reps / 30)
e1RM (Brzycki)  = weight × 36 / (37 − reps)
trainingMax     = e1RM × 0.90                        -- 90 % of the e1RM
workingWeight   = trainingMax × (1 − RIR × 0.0333)   -- RIR 0..3
```

`RIR` (reps in reserve) and `RPE` (rate of perceived exertion) are related:
`RPE = 10 − RIR`. The engine keeps both, because a user thinks in "I could
have done 2 more" and a coach thinks in "that was a 9 out of 10".

**The problem, and the honest answer.** AIVO's coach tracks _bodyweight_
movements with a camera. It does not know the weight on the bar, so it cannot
compute an e1RM of a barbell squat. This is not a reason to skip the
formulas; it is a reason to define them over the _load the product can
observe_:

```text
reps × tempo × range of motion  →  the "effective rep difficulty"
```

- `effectiveReps = validReps × tempoFactor × rangeFactor`
- `tempoFactor` = 3 for a slow tempo (3-1-1), 1 for a normal one
- `rangeFactor` = 1.5 when the range of motion is full, 1 when it is partial

The product already measures the tempo (`RepTempo` in
`packages/types/src/coach.ts`) and the range of motion
(`averageRangeOfMotion`). The engine can compute the difficulty of a set of
bodyweight repetitions today, with the data the device already sends.

**Where this becomes the product.** The progression of the _next week_:

```text
if the last week reached the target difficulty in every set  →  add 1 rep
if it reached the target in most sets                      →  keep the reps
if it did not reach it                                    →  remove 10 % of the reps
```

and a **deload** every fourth week, at 60 % of the volume. A program that
progresses measurably is a program a user pays for.

### 7.3 The load engine

```text
acute  = the load of the last 7 days
chronic = the average load of the last 28 days
ACWR   = acute / chronic
```

| ACWR      | State          |
| --------- | -------------- |
| < 0.8     | Detraining     |
| 0.8 – 1.3 | The sweet spot |
| 1.3 – 1.5 | Caution        |
| > 1.5     | High risk      |

Two more numbers come free from the same data:

- **Monotony** = the mean load of the week ÷ the standard deviation of the
  daily load. A week that never changes is the monotony that precedes a
  breakdown.
- **Strain** = the weekly load × (1 + monotony).

Both are in the literature (Foster, Saw, and the training-load literature
they build on), and neither needs a database.

**Why this is a retention feature and not a safety feature.** A user who
sees "your load rose 40 % this week" understands something. A user who sees a
score that nobody explains understands nothing. The number must be shown with
the plain-language consequence: "you trained 3 days in a row, take a rest
day tomorrow".

### 7.4 The program engine

The engine chooses a template, then fills the days.

```text
inputs:  goal, daysPerWeek, availableEquipment, trainingExperience, recovery
outputs: a template + the days of the template
```

| Template       | Days | For                                         |
| -------------- | ---- | ------------------------------------------- |
| `FULL_BODY`    | 2–3  | A beginner, 2 or 3 days, bodyweight only    |
| `UPPER_LOWER`  | 4    | 4 days, mixed equipment                     |
| `PPL`          | 6    | 6 days, `BUILD_MUSCLE`, experienced         |
| `CONDITIONING` | 3    | `IMPROVE_FITNESS`, cardio                   |
| `MOBILITY`     | 2–3  | `BUILD_HEALTHIER_HABITS`, `MAINTAIN_HEALTH` |

The **movement pattern** is the new dimension of the catalogue:

```text
PUSH | PULL | SQUAT | HINGE | BRIDGE | CARRY | ROTATION | CORE
```

Fourteen exercises cover four of the eight patterns well and the other four
not at all. The next catalogue adds the missing patterns, and the pattern
becomes the first dimension of the selection, before the family. Two
sessions in a row never stack the same pattern on the same muscle.

**This is what turns "more choices" into a real choice.** Today the user
cannot express "I want to push on Monday". After the program engine, the
schedule says "Push", "Pull", "Legs", and the user knows what the week is
about.

### 7.5 The nutrition engine

Two new formulas and one fix.

**The fix — the budget.** `apps/api/src/features/nutrition/planning/meal-plan.optimizer.ts`
already optimises against a budget, but it uses the price of the package.
Once the price is an observation in D1 (§6), the optimizer reads the
_current_ price. A user who sets a weekly budget of 500,000 VND gets a plan
that costs 500,000 VND _today_, not the price of the last release.

**The new — TDEE recalibration.** §7.1, applied to the nutrition target of the
API, so the target service stops returning a frozen number (F2).

**The new — the variety score.** A plan that repeats the same three dishes
for a week is not a plan. The optimizer already penalises a repeated dish
(`repetition = usage × 12` in `pickBest`), but the penalty is invisible.

```text
varietyScore = the number of distinct dishes ÷ the number of meals of the week
```

A score below 0.5 is a plan that needs work. It is a number the user can
see, and it is the visible face of the optimizer.

---

## 8. What the exercises add

The request asks for a review of the exercises, and the answer is a design
rather than a list. The plan carries the full list; this section carries the
reasoning.

**The rule.** An exercise joins the catalogue when it satisfies **all** of:

1. It can be done in a Vietnamese home with a mat, a wall and two bottles of
   water, or with nothing at all.
2. A phone camera on a tripod can judge it, from a single angle.
3. It fills a **movement pattern** the catalogue does not have yet.
4. Its trackable measurement is a joint angle or a body line, not a velocity
   and not a distance.

**Rule 4 is the one that kills the Phase 2 list.** The plan of 2026-11-19
proposed `JUMPING_JACK`, `HIGH_KNEES`, `MOUNTAIN_CLIMBER` and
`PLANK_SHOULDER_TAP`, and it named the reasons they are hard: a fast cadence
defeats the smoothing, a cardio family does not exist, and the shoulder
measurement takes the larger of the two arms, so a supporting arm is
indistinguishable from a lifted one.

The design answers those three points instead of ignoring them:

- **The cadence flag.** `ExerciseProfile` gains a `cadence: "SLOW" | "FAST"`.
  A fast profile lightens the smoothing and turns the tempo feedback off,
  because the tempo _is_ the exercise. This is the mechanism the plan of
  2026-11-19 already named.
- **The `CARDIO` family.** `MuscleFamily` gains `CARDIO`. It is a fourth
  family, so the recovery tracks it separately: cardio does not fatigue the
  quadriceps the way a squat does. It also gives the program engine a fifth
  column.
- **The per-side measurement.** `PLANK_SHOULDER_TAP` needs the _lifted_ arm,
  not the larger one. The features already compute `leftShoulderAngle` and
  `rightShoulderAngle` separately, so the measurement is "the angle of the
  arm that is further from the torso", which is a function of the two, not a
  new landmark.

**The concrete list.** Eight new exercises, one per missing pattern:

| Exercise                  | Pattern  | Measurement | Camera      | Phase |
| ------------------------- | -------- | ----------- | ----------- | ----- |
| `TRICEP_DIP`              | PUSH     | elbow       | `LEFT_SIDE` | 2     |
| `INVERTED_ROW`            | PULL     | elbow       | `FRONT`     | 2     |
| `ROMANIAN_DEADLIFT`       | HINGE    | hip         | `LEFT_SIDE` | 2     |
| `SINGLE_LEG_GLUTE_BRIDGE` | BRIDGE   | hip         | `LEFT_SIDE` | 2     |
| `FARMER_CARRY`            | CARRY    | trunk       | `LEFT_SIDE` | 2     |
| `TORSO_TWIST`             | ROTATION | trunk       | `FRONT`     | 2     |
| `JUMPING_JACK`            | CARDIO   | shoulder    | `FRONT`     | 2     |
| `HIGH_KNEES`              | CARDIO   | knee        | `LEFT_SIDE` | 2     |

**A note on `TRICEP_DIP` and `ROMANIAN_DEADLIFT`.** The plan of 2026-11-19
removed both: a dip needs a chair, a deadlift is a loaded lift, and §46 of
the specification excludes the loaded lifts. This design keeps them out of
the _tracker_ and puts them in the _program_:

- `TRICEP_DIP` needs a chair. A Vietnamese home has one. The objection was
  the equipment, and the answer is to declare the chair as the equipment of
  the exercise — the catalogue already carries `optionalEquipment`.
- `ROMANIAN_DEADLIFT` is loaded. The **unloaded** hinge is already in the
  catalogue as `HIP_HINGE`, and it fills the HINGE pattern. The loaded
  version belongs to a gym user and to a future set of _program_ templates,
  not to the camera tracker.

So the eight are the eight _camera-trackable_ patterns, and the gym
movements enter the product through a different door: the **program
templates**, which are data and do not need a camera.

That is the key architectural point of this review: **not every exercise has
to be trackable by the camera.** The catalogue has two audiences — the
tracker and the plan — and it confuses them today. The tracker needs a
joint angle; the plan needs a movement pattern and an equipment requirement.
An exercise the camera cannot judge can still be in a program, as long as it
is not offered as a tracked session.

---

## 9. The monetization, restated

The request asks for one thing: keep the user and make them pay. Here is the
honest version of that.

**What a user actually pays for** is not a number of AI questions. It is:

1. _A plan that adapts._ The target follows the body (F2). The program
   progresses (F3). The load warns before an injury (F5).
2. _A plan that is worth showing._ The weekly report with the progression,
   the variety and the load.
3. _Time saved._ The meal plan against the real prices, the meal swap, the
   scan.

**What must be true for the revenue to arrive.**

| #   | Condition                                                       | Why                                                                                                                             |
| --- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1   | The Free plan must be genuinely limited                         | F1: the weekly report is not checked, so the Free plan is not a plan                                                            |
| 2   | The paid features must be **visible in the pricing page**       | `AI_WEEKLY_REPORT` is not in `PRICING_FEATURES` (F9)                                                                            |
| 3   | The paywall must be **contextual**                              | `docs/reviews/v1-product-review/03-contextual-paywalls.md` §21 asks for the prompt at the moment the user understands the value |
| 4   | The formulas must be **visible**                                | A formula the user never sees is a formula that cannot be sold                                                                  |
| 5   | The safety features stay free                                   | `HEALTH_AI` on every plan; this is a rule, not a choice                                                                         |
| 6   | An entitlement must never promise a feature that does not exist | F1: `ADVANCED_ANALYTICS` sells nothing today; the two land in the same release                                                  |

**The features this review adds to the matrix:**

| Feature                | Free       | Plus          | Pro                              | What it unlocks                                |
| ---------------------- | ---------- | ------------- | -------------------------------- | ---------------------------------------------- |
| `PROGRAM_TEMPLATES`    | 1 template | all templates | all templates + the adaptive one | The PPL / upper-lower programs                 |
| `STRENGTH_PROGRESSION` | off        | on            | on                               | The e1RM, the progressive overload, the deload |
| `LOAD_ANALYTICS`       | off        | on            | on                               | The ACWR, the monotony, the strain             |

**The rule that keeps this honest.** A formula the user never sees cannot be
sold. Every new entitlement is bound to a number the client renders, and
every new number is bound to a plain sentence. If the new formulas stay
inside the API, the new entitlements sell nothing.

---

## 10. The order of the work

Six pieces. Each one is independently useful, and each one makes the next
one more valuable.

| #   | Piece                                                    | Why it comes here                                                                                            |
| --- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | **Fix the paywall leaks** (F1)                           | Free of charge to build, and every later piece sells against the Free plan                                   |
| 2   | **The materialized health state** (F10, F11)             | The substrate: the state is written at the event and read by every screen, so the numbers can never disagree |
| 3   | **The energy engine** (§7.1)                             | The target follows the body: the first visible improvement, and the first thing the Free user does not get   |
| 4   | **The seed migration** (§6)                              | The prices and the program templates become data, and the data becomes editable without a release            |
| 5   | **The program engine + the movement pattern** (§7.4, §8) | The choices the request asks for                                                                             |
| 6   | **The strength and load engines** (§7.2, §7.3)           | The progression and the warning: the strongest retention surface, and the strongest paid surface             |

**The dependency.** Piece 2 needs nothing, and everything else needs it:
the recalibrated target of Piece 3 has nowhere to go without it, and the
weekly plan of Piece 5 reads the recovery state of the snapshot. Piece 5
needs the movement pattern in the catalogue and the templates in D1.
Piece 6 needs the sessions to carry the tempo and the range of motion, which
they already do. Piece 1 needs nothing.

**What is deliberately not in the list.** The weekly report redesign, the
onboarding rewrite, the notification system, the second set of public
calorie pages. They are separate pieces of work with their own
specifications, and the rule of the repository is that one branch is one
task.

---

## 11. The risks

| Risk                                                  | Severity | Mitigation                                                                                                               |
| ----------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| A recipe or a template in D1 drifts from the package  | high     | The D1 rows carry a `version`; the API refuses a row whose version is older than the package version                     |
| The target moves because of water, not because of fat | high     | The recalibration needs 7 days and a 0.3 kg change; below that the target is kept                                        |
| The ACWR scares a user away                           | medium   | The number is shown with the consequence, never alone; a first week of training has no ACWR at all                       |
| The catalogue grows and the tracker becomes slow      | medium   | The rules of the tracker are per profile; the fixture suite covers every exercise, so a new one is a test, not a rewrite |
| The Free plan loses too many features                 | medium   | The Free plan keeps the tracking, the basic analysis and the basic report; only the _depth_ is paid                      |
| A price in D1 is wrong and the budget is wrong        | low      | The observation carries its source and its date; a wrong price is corrected by a new observation, not by a deploy        |

---

## 12. The learning

**P0 — must understand**

- **The difference between a formula and a decision.** The engine computes;
  it never chooses. `calculateBmi` returns `null` without a height; it does
  not return a plausible number. Every new formula follows that rule.
- **The paywall is a server decision.** The client renders a `BILLING_*`
  code. It never decides whether a feature is available. A feature that is
  not guarded is a feature that is free (F1).
- **Why the curated data stays in a package.** The 81 public calorie pages
  and the sitemap are generated at build time. Moving the library into D1
  would put a database read in the build of a static export.
- **The write cadence.** The rule that decides the data: a value that
  changes faster than a deploy becomes an observation in D1; everything else
  stays a versioned constant in a package.
- **Materialized state versus read-time computation.** A state that every
  reader recomputes is a state that nobody computes (F10, F11). The
  snapshot makes the conclusion of the engine a fact of the day, so two
  screens cannot disagree, and so the report can show how the target moved.

**P1 — should understand**

- **The recovery is a coaching estimate, not a medical assessment.** It
  carries the inputs it could not use, and it must keep doing so.
- **The ACWR and its limits.** It is a population heuristic with a wide
  error band. It is a prompt to rest, never a diagnosis.
- **A camera measures an angle, not a load.** The strength engine works on
  the _effective difficulty_ of a repetition — the reps, the tempo and the
  range of motion — because that is what the device can observe.
- **The idempotent upload.** The unique index on
  `(user_id, session_id)` is what makes a repeated upload of the same
  session update the row instead of creating a second one.
- **The write of the event and the write of the snapshot are not atomic.**
  A missing meal is worse than a stale snapshot, so the two writes are not
  batched together and the next event repairs the gap.

---

## 13. The files this review names

| Path                                                              | What it holds                                                                                   |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `packages/coach-content/src/catalogue.ts`                         | The metadata of the exercises and, after the change, the movement pattern                       |
| `packages/coach-content/src/exercises.ts`                         | The tracking profiles, and after the change the `cadence` flag                                  |
| `packages/coach-content/src/features.ts`                          | The features of the pose, and after the change the per-side measurements the new exercises need |
| `packages/analytics/src/workout-plan.ts`                          | The session plan, and after the change the program templates                                    |
| `packages/analytics/src/workout.ts`                               | The workout analytics, and after the change the load analytics                                  |
| `packages/analytics/src/recovery.ts`                              | The recovery, and after the change the ACWR                                                     |
| `packages/analytics/src/energy.ts`                                | **New.** The energy model and the recalibration                                                 |
| `packages/analytics/src/strength.ts`                              | **New.** The effective difficulty, the progression and the deload                               |
| `packages/analytics/src/load-analytics.ts`                        | **New.** The ACWR, the monotony and the strain                                                  |
| `packages/analytics/src/program.ts`                               | **New.** The template selection and the days of a program                                       |
| `packages/analytics/src/snapshot.ts`                              | **New.** The pure function that builds the materialized state                                   |
| `packages/types/src/health.ts`                                    | **New.** The snapshot and its trigger                                                           |
| `apps/api/src/features/health/health-snapshot.service.ts`         | **New.** The service that gathers, computes and writes the state                                |
| `apps/api/src/db/repositories/health.repository.ts`               | **New.** The repository of the snapshots                                                        |
| `apps/api/src/features/coach/body-state.service.ts`               | The body state, and after the change it is deleted: the snapshot holds the state                |
| `packages/nutrition-content/src/foods.ts`                         | The food library, and after the change the prices become observations                           |
| `apps/api/src/features/billing/billing.config.ts`                 | The plan catalogue, and after the change the new entitlements                                   |
| `apps/api/src/features/nutrition/target.service.ts`               | The nutrition target, and after the change it recalibrates                                      |
| `apps/api/src/features/nutrition/planning/meal-plan.optimizer.ts` | The optimizer, and after the change it reads the observed prices                                |
| `apps/api/src/features/coach/recommendation.service.ts`           | The recommendation candidates, and after the change it reads the catalogue                      |
| `apps/api/src/db/repositories/nutrition.repository.ts`            | The repositories, and after the change the price observations                                   |
| `apps/mobile/src/features/billing/paywall-coverage.test.ts`       | The list of the guarded features, and after the change the two missing ones                     |
| `packages/billing-content/src/index.ts`                           | The pricing features, and after the change the weekly report and the new features               |
| `docs/features/coach-ai/implementation.md`                        | The implementation note of the coach, updated with the change                                   |
| `docs/features/nutrition/implementation.md`                       | The implementation note of the nutrition, updated with the change                               |
| `docs/plans/2026-11-20-exercise-seed-and-engine-formulas.md`      | The plan of the work                                                                            |
