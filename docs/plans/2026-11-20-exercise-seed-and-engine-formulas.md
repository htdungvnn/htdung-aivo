# Plan: more exercises, common seed data and more formulas

**Date:** 2026-11-20
**Status:** Proposal. Nothing is implemented yet.
**Review:** [`docs/reviews/2026-11-20-exercise-seed-and-engine-formulas.md`](../reviews/2026-11-20-exercise-seed-and-engine-formulas.md)
**Spec:** [`docs/features/coach-ai/README.md`](../features/coach-ai/README.md), [`docs/features/nutrition/README.md`](../features/nutrition/README.md), [`docs/features/subscription/README.md`](../features/subscription/README.md)

---

## 1. The goal

Give the user more choices, keep the user engaged and make the user pay.

Three pieces of work, in one loop:

```text
more exercises  →  more variety in the plan  →  a user with more options
more formulas   →  a plan that adapts          →  a user who sees progress
more choices    →  a reason to pay               →  a user who stays
```

The plan is split into **six independent pieces**. Each one is a branch, a
Pull Request and a release. The order matters: the first piece is free of
charge and every later piece sells against the Free plan it repairs.

| #   | Piece                                          | Branch                        | Depends on |
| --- | ---------------------------------------------- | ----------------------------- | ---------- |
| 1   | Repair the paywall leaks                       | `feature/billing-guard-leaks` | nothing    |
| 2   | The materialized health state                  | `feature/health-snapshot`     | nothing    |
| 3   | The energy engine and the recalibrating target | `feature/energy-engine`       | 2          |
| 4   | The seed migration: prices and templates       | `feature/seed-common-data`    | nothing    |

    40|| 5   | The program engine and the movement pattern    | `feature/program-engine`       | 4          |

| 6 | The strength engine and the load analytics | `feature/strength-load-engine` | 5 |

---

## 2. The rules of the work

The rules of the repository, restated for this plan:

1. **Every number is a pure function** in `packages/analytics`. No clock, no
   database, no network, no model. A model may explain a number; it never
   produces one.
2. **A missing input stays missing.** A formula returns `null` when it lacks
   an input. It never guesses.
3. **The curated structure stays in a package.** Only the _observations_
   (the prices) and the _editable data_ (the program templates) go into D1.
4. **The server owns the paid features.** The client renders a `BILLING_*`
   code; it never decides that a feature is available.
5. **The safety features stay free.** `HEALTH_AI` is on every plan.
6. **The Vietnamese copy is data.** The prose of the code is English; the
   words of the interface live in the dictionary of `@aivo/i18n`.
7. **One branch, one task.** Nothing from a neighbouring piece leaks in.

---

## 3. Piece 1 — Repair the paywall leaks

**Why first.** Two features are disabled on the Free plan and checked
nowhere. Until this is fixed, every piece below sells against a Free plan
that is not enforced.

### 3.1 The two gaps

| Feature              | Enabled on Free | Guarded today | What exists                                                                          |
| -------------------- | --------------- | ------------- | ------------------------------------------------------------------------------------ |
| `AI_WEEKLY_REPORT`   | no              | no            | The routes exist: `GET /weekly-reports`, `/latest`, `/:id`                           |
| `ADVANCED_ANALYTICS` | no              | no            | **Nothing.** The analysis feature serves seven routes and none of them is "advanced" |

The guard is the single place a paid feature is checked
(`apps/api/src/features/billing/billing.guard.ts`). It is called for six
features today.

The two gaps are different in kind, and the plan treats them differently:

- `AI_WEEKLY_REPORT` is a **guard to add**. The feature exists and is free.
- `ADVANCED_ANALYTICS` is a **promise that was never kept**. The review of
  the product §26 freezes the feature list of V1. Either the feature is
  built behind the entitlement — which is what Piece 6 does, with the load
  analytics and the progression — or the entitlement leaves the matrix. A
  price the user pays for a feature that does not exist is worse than no
  price at all.

**The decision.** The plan builds the advanced analysis behind
`ADVANCED_ANALYTICS` in Piece 6, and the two are landed in the same release,
so the matrix never promises what the code does not do. Until then, the
entitlement stays disabled on Free and unguarded, which is harmless: it
grants nothing.

### 3.2 The steps

| Step | File                                                               | Change                                                                                                              |
| ---- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| 1    | `apps/api/src/features/weekly-report/weekly-report.routes.ts`      | Resolve `AI_WEEKLY_REPORT` before the report is built, and answer the basic report when the plan does not carry it  |
| 2    | `apps/api/src/features/weekly-report/weekly-report.service.ts`     | The report carries a `depth`: `BASIC` on Free, `FULL` on the paid plans                                             |
| 3    | `apps/api/src/features/weekly-report/weekly-report.routes.test.ts` | The Free user receives the basic report; the Plus user receives the full one                                        |
| 4    | `apps/mobile/src/features/billing/paywall-coverage.test.ts`        | The weekly report screen joins the `GUARDED` list, so a screen that forgets to read the paywall code fails the test |
| 5    | `packages/billing-content/src/index.ts`                            | Add `AI_WEEKLY_REPORT` to `PRICING_FEATURES`, so the weekly report is named in the pricing page                     |
| 6    | `packages/types/src/weekly-report.ts`                              | `WeeklyReportDepth` gains `BASIC`, beside the existing `FULL`                                                       |

**The screens that show the report.** The mobile client shows it in
`apps/mobile/src/features/weekly-report/screens/weekly-report-screen.tsx` and
in `weekly-report-list-screen.tsx`, and the Web client in the progress
section. The `GUARDED` list of
`apps/mobile/src/features/billing/paywall-coverage.test.ts` names the
screens that read a paywall code; the weekly report screens join it only
when the report can be refused. With the basic report on the Free plan,
there is nothing to refuse, so the screens read a _depth_ rather than a
paywall. The test therefore asserts that the screens read the depth, not
that they read a paywall code.

**A naming note.** `WeeklyReportDetailLevel` already exists, and it is the
depth of the **email** (`FULL`, `SUMMARY`, `MINIMAL`) — the preference of
`PUT /reports/preferences`. The depth of the **report itself** is a
different thing, and it is named `WeeklyReportDepth` so the two never
collide.

**The fallback that matters — the decision of the owner.** The Free plan
**keeps** a weekly report. The Free user receives the **basic** report (the
streak, the number of sessions, the calories) and the paid user receives the
**full** one (the progression, the load, the variety). The route resolves the
level of the report from the entitlements and never refuses the request
outright — the refusal belongs to the features that are entirely paid.

**Why the wall is on the depth and not on the report.** A user who never
opens the weekly report cannot know that it is worth paying for. A user who
opens it every week and sees the streak, the sessions and the calories
understands the value of the progression, the load and the variety — and
those are exactly the numbers the paid plan adds. The wall is placed where
the user understands what is behind it.

**The risk.** The report route is read by the weekly report job as well as by
the client. The job must read the same level of the report, so the summary
the user is notified about matches the report the user opens.

---

## 4. Piece 2 — The materialized health state

**Why.** This is the request of the owner of 2026-11-20, and it changes the
architecture of the pieces above.

The rule today is: the target is a number **stored** in `initial_plan`, and
the health state is a number **read** from the raw rows. Three consequences
follow, and all three are visible in the product:

1. **The state is computed at the moment it is read.** The schedule reads
   the sessions of the last two days and decides the recovery state, every
   time the week is opened (`schedule.service.ts`, `recoveryState`). The
   weekly report reads the meals and the sessions and computes the whole
   period. The same question is answered in a different place every time, so
   two screens can show two numbers for the same day.
2. **The body state is never written.** `BodyStateService.calculate` is
   called from the tests only. No route calls it. The table
   `coach_body_state` is therefore **empty in production**, and
   `GET /coach/body-state` always answers `null`, and the recommendations
   read a state that was never calculated.
3. **There is no history of the target.** The report can say how many
   calories the user ate and whether they hit a target, but it cannot say
   that the target moved, when it moved, or why. The trend of the target is
   the most valuable thing the report could show, and the product cannot
   produce it.

The request is to **compute everything again right after each event** — each
workout, each meal — **with the engine**, and to **write the result into
D1**, so that the report, the weekly plan and the history all read the same
materialized state.

### 4.1 The rule

```text
an event happens (a meal, a workout, a measurement)
        ↓
the engine recomputes the whole state
        ↓
the state is written into D1
        ↓
the report, the weekly plan and the history read that state
```

**The state is written once, at the moment of the event, and every reader
reads the same row.** A number is never computed twice for two different
screens, so two screens can never disagree.

**The engine still computes.** The materialization does not move a formula
out of `packages/analytics`. The engine stays pure; the service gathers the
inputs, calls the engine, and writes the result. The engine never reads the
database and never writes it.

### 4.2 The state

One snapshot of the whole health state of the user, at a moment.

```ts
/** The materialized health state of a user, at a moment. */
export type HealthSnapshot = {
  /** The moment the state was computed. */
  computedAt: string;
  /** The nutrition target that was in force. */
  nutritionTarget: {
    calories: number;
    proteinGrams: number;
    fatGrams: number;
    carbohydrateGrams: number;
  } | null;
  /** The state of the body, after the last session. */
  bodyState: BodyState | null;
  /** The recovery state the schedule uses. */
  recovery: "GOOD" | "MODERATE" | "LOW" | null;
  /** The load of the week, when there is enough history for it. */
  load: LoadAnalytics | null;
  /** The daily steps goal of the plan. */
  dailySteps: number | null;
  /** The inputs the state could not use. */
  missingInputs: string[];
};
```

**The snapshot is a summary, not a source.** It never replaces the meals,
the sessions and the measurements: those stay the truth of what the user
did. The snapshot is the truth of **what the app concluded**, and it carries
the moment of that conclusion.

### 4.3 The table

Migration `0020_aivo_health_snapshot.sql`, in `apps/api/migrations`. The
number follows `0019_aivo_meal_photo.sql`, and it comes before the migration
of the seed data, because this piece is executed first.

```sql
-- The materialized health state of a user.
--
-- Every event that changes the body or the diet writes one row here. The row
-- is the conclusion of the deterministic engine at that moment, so every
-- screen of the product reads the same numbers.
--
-- The row is a summary and never a source: the meals, the sessions and the
-- measurements stay the truth of what the user did.
CREATE TABLE IF NOT EXISTS "user_health_snapshot" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "date" text not null,
  "timezone" text not null,
  "nutrition_target" text not null default '{}',
  "body_state" text not null default '{}',
  "recovery" text,
  "load" text not null default '{}',
  "daily_steps" integer,
  "missing_inputs" text not null default '[]',
  "computed_at" text not null
);

-- The latest snapshot of a user is the state that is in force.
CREATE INDEX IF NOT EXISTS "user_health_snapshot_user_computed_idx"
  ON "user_health_snapshot" ("user_id", "computed_at" DESC);

-- The history of the day is read for the report and the weekly plan.
CREATE INDEX IF NOT EXISTS "user_health_snapshot_user_date_idx"
  ON "user_health_snapshot" ("user_id", "date");
```

**Why the JSON columns.** The state is a summary of many numbers that are
read together and never queried one by one. The table follows the precedent
of `coach_body_state` and `initial_plan`, which both store a JSON document.
The two numbers that are filtered — `date` and `recovery` — are real columns.

**Why there is no unique index.** Two events of the same day write two rows.
The snapshot is a history, and a history keeps every moment. The _latest_
row of a day is the state of the end of that day, and the report reads it
that way.

### 4.4 The events

Three events write a snapshot. Each one is a moment where the body or the
diet changed.

| Event                 | The write happens in            | The trigger         |
| --------------------- | ------------------------------- | ------------------- |
| A meal is logged      | `MealService.save`              | `MEAL_LOGGED`       |
| A session is uploaded | `SessionService.upload`         | `WORKOUT_COMPLETED` |
| A weight is measured  | `BodyService.createMeasurement` | `BODY_MEASURED`     |

**The write is inside the same request.** The snapshot is written before the
response is sent, so the user who logs a meal and opens the diary sees the
same numbers. A background write would leave a window where the screen shows
the old target.

**The write never fails the event.** A meal is logged even when the snapshot
cannot be computed. The error is swallowed, the event succeeds, and the next
event tries again. A missing snapshot must never cost the user a meal.

### 4.5 The service

`apps/api/src/features/health/health-snapshot.service.ts`, new.

```ts
export class HealthSnapshotService {
  /**
   * Recompute the health state of a user and write it.
   *
   * @param trigger The event that caused the recomputation.
   * @returns The snapshot, or `null` when the state could not be computed.
   */
  async recompute(
    userId: string,
    trigger: HealthSnapshotTrigger,
  ): Promise<HealthSnapshot | null>;
}
```

**The inputs.** The service gathers them from the repositories that already
exist, and it never reads a whole table:

| Input            | The read                                                  |
| ---------------- | --------------------------------------------------------- |
| The profile      | `onboardingRepository.findProfile`                        |
| The plan         | `onboardingRepository.findInitialPlan`                    |
| The meals        | `nutritionRepository.listMealsBetween` — the last 28 days |
| The sessions     | `coachRepository.listSessions` — the last 28 days         |
| The measurements | `bodyRepository.listMeasurements` — the last 28 days      |

The window is **28 days**, because the ACWR of Piece 6 needs it and the
weight trend of Piece 3 needs 7 of them. The reads are bounded and indexed:
`nutrition_meal_user_date_idx`, `coach_workout_session_user_idx` and
`body_weight_measurement_user_measured_idx`.

**The order of the computation.** The service calls the engine in one
direction, and the direction matters:

```text
1. the weight trend        →  the recalibration of the target
2. the target              →  the daily balance of the nutrition
3. the sessions            →  the state of the body
4. the load of the week    →  the ACWR and the monotony
```

The target is computed **before** the balance, because the balance is
measured against the target. The state of the body is computed **after** the
target, because the recovery of the body reads the calories that are left.

**The timezone.** The snapshot carries the timezone of the user, so the
`date` of the snapshot is the local day. The report of a week reads the
snapshots by their local date, and the timezone of the report is the timezone
of the user.

### 4.6 The readers

The snapshot is written once, and every reader reads it. The readers change
in four places.

| Reader                             | Today                                   | After                                                        |
| ---------------------------------- | --------------------------------------- | ------------------------------------------------------------ |
| `NutritionTargetService.getTarget` | reads `initial_plan.nutrition`          | reads the **latest snapshot**, falls back to the plan        |
| `ScheduleService.recoveryState`    | reads the sessions of the last two days | reads the **recovery** of the latest snapshot                |
| `GET /coach/body-state`            | reads `coach_body_state` (always empty) | reads the **body state** of the latest snapshot              |
| `WeeklyReportService`              | computes the period from the raw rows   | reads the **snapshots of the period** for the target history |

**The fallback of the target.** A user who has a plan but never logged a
meal and never trained has no snapshot. The target service falls back to the
target of the plan, so the target is never missing. The fallback is the
baseline, and the first snapshot replaces it.

**The fallback of the recovery.** A user with no snapshot has no recovery
state. The schedule reads `"MODERATE"`, which is the same neutral value it
uses today when there is no session.

**The report reads the history.** This is the part that pays for the whole
piece. The weekly report can now show that the target moved during the week,
and why. The report reads the snapshots of the period and finds the days on
which the target changed:

```text
the target of Monday   = 1850 kcal
the target of Thursday = 1943 kcal   ← the target moved on Thursday
```

### 4.7 The body state finally exists

The body state service is **deleted** and replaced by the snapshot.

`BodyStateService.calculate` is called by the tests and by nothing else, so
the table `coach_body_state` has always been empty and
`GET /coach/body-state` has always answered `null`. The state is computed by
the snapshot now, and the route reads the snapshot.

**What happens to `coach_body_state`.** The table is left in place — a
migration never drops a table that may hold data — and the repository stops
reading it. The migration of the snapshot does not touch it. The dead table
is removed in a later migration, once the snapshot has been running and the
old data is known to be empty.

**The recommendations.** `RecommendationService.getLatest` reads the body
state of the snapshot, so the recommendations of the coach finally have a
state to reason about. This is a real behavior change: today the
recommendations fall back to a neutral body state.

### 4.8 The order of the pieces changes

The materialized state is the substrate of everything above, so it lands
**before** the pieces that produce new numbers.

```text
1. billing-guard-leaks      free, and every later piece sells against it
2. health-snapshot           the substrate: the state is written and read
3. energy-engine            the recalibration, into the snapshot
4. seed-common-data         the prices and the templates become editable
5. program-engine           the choices the request asks for; needs 4
6. strength-load-engine     the progression and the warning; needs 5
```

**Why 2 before 3.** The energy engine writes the recalibrated target into
the snapshot. Without the snapshot there is nowhere to write it, and the
target would go back into `initial_plan`, where it was frozen before.

**Why 2 before 5.** The weekly plan of Piece 5 reads the recovery state of
the snapshot. The plan is computed against a state that is written at the
moment of the event, not against a state that is guessed when the week is
opened.

### 4.9 The steps

| Step | File                                                           | Change                                                            |
| ---- | -------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1    | `packages/types/src/health.ts`                                 | `HealthSnapshot`, `HealthSnapshotTrigger`                         |
| 2    | `packages/analytics/src/snapshot.ts`                           | The pure function that builds the snapshot from its inputs        |
| 3    | `packages/analytics/src/snapshot.test.ts`                      | The tests of the snapshot                                         |
| 4    | `apps/api/migrations/0020_aivo_health_snapshot.sql`            | The table                                                         |
| 5    | `apps/api/src/db/types.ts`                                     | `HealthSnapshotRow`, `HealthRepository`                           |
| 6    | `apps/api/src/db/repositories/health.repository.ts`            | The D1 repository                                                 |
| 7    | `apps/api/src/features/health/health-snapshot.service.ts`      | The service that gathers, computes and writes                     |
| 8    | `apps/api/src/features/health/health-snapshot.service.test.ts` | The service: the fallback, the failure that never fails the event |
| 9    | `apps/api/src/features/nutrition/diary/meal.service.ts`        | A meal writes a snapshot                                          |
| 10   | `apps/api/src/features/coach/session.service.ts`               | A session writes a snapshot                                       |
| 11   | `apps/api/src/features/body/body.service.ts`                   | A measurement writes a snapshot                                   |
| 12   | `apps/api/src/features/nutrition/target.service.ts`            | The target reads the snapshot                                     |
| 13   | `apps/api/src/features/schedule/schedule.service.ts`           | The recovery reads the snapshot                                   |
| 14   | `apps/api/src/features/coach/body-state.service.ts`            | Deleted: the snapshot holds the state                             |
| 15   | `apps/api/src/features/coach/coach.routes.ts`                  | The route reads the snapshot                                      |
| 16   | `apps/api/src/features/coach/recommendation.service.ts`        | The recommendations read the snapshot                             |
| 17   | `apps/api/src/features/weekly-report/weekly-report.service.ts` | The report reads the snapshots of the period                      |
| 18   | `packages/types/src/index.ts`                                  | The exports                                                       |
| 19   | `packages/validation/src/responses.ts`                         | The response of the body state                                    |

### 4.10 The risks

**The cost of an event.** Every event now costs three to five bounded reads
and one write. A user who logs three meals and trains four times a week
pays about seven snapshots a week. The reads are indexed and the window is
bounded, so the cost is a constant, not a function of the history of the
user.

**The write of the event and the write of the snapshot are not atomic.** The
meal is written, then the snapshot is written. If the second write fails,
the meal is saved and the snapshot is one event behind. The next event
repairs it, and the fallback of the target covers the gap. **D1 batches are
not used here on purpose**: a batch that writes the meal and the snapshot
together would make the snapshot fail with the meal, and a missing meal is
worse than a stale snapshot.

**The size of the history.** A snapshot per event is about seven rows a
week. A user who stays a year has about 370 rows. The table grows slowly and
the report reads a range, never the whole table.

**The privacy.** The snapshot carries the weight, the target and the state of
the body. It is sensitive data and it lives in the same table as the rest of
the health data of the user, with the same deletion: the row is removed with
the user, through the `on delete cascade` of the foreign key.

---

## 5. Piece 3 — The energy engine

**Why.** The nutrition target is written once, at the end of the onboarding,
and it only moves when the user edits their body by hand. The measurements
the app takes itself — the weight the user weighs themselves because the app
asked them to — never reach the formula. A user who loses 5 kg keeps the
calories of their weight 5 kg ago, and the adherence of the app is measured
against a number the body no longer needs.

### 5.1 The file

`packages/analytics/src/energy.ts`, new.

```ts
/** The physiological inputs of the energy model. */
export type EnergyProfile = {
  weightKg: number | null;
  heightCm: number | null;
  age: number | null;
  physiologicalProfile: "FEMALE" | "MALE" | null;
  activityLevel: ActivityLevel | null;
};

/** The basal metabolic rate, in kcal. */
export function basalMetabolicRate(profile: EnergyProfile): number | null;

/** The total daily energy expenditure, in kcal. */
export function totalDailyEnergyExpenditure(
  profile: EnergyProfile,
): number | null;

/** The nutrition target of a goal, in kcal and in grams. */
export function nutritionTarget(
  profile: EnergyProfile,
  goal: Goal,
): {
  calories: number;
  proteinGrams: number;
  fatGrams: number;
  carbohydrateGrams: number;
} | null;

/**
 * The recalibration of a target, from the weight trend.
 *
 * Only the calories move. The macros are recomputed from the new calories,
 * so they keep their ratio and their anchor to the weight.
 */
export function recalibrateTarget(input: {
  targetCalories: number;
  tdeeCalories: number;
  weightChangePerWeekKg: number | null;
  weightKg: number;
  goal: Goal;
  /** The lowest number of calories the policy allows, `null` when unknown. */
  calorieFloor: number | null;
}): {
  calories: number;
  proteinGrams: number;
  fatGrams: number;
  carbohydrateGrams: number;
  adjustment: number;
  reason: "NONE" | "RAISED" | "LOWERED";
} | null;
```

### 5.2 The formula

```text
BMR   = 10·weight + 6.25·height − 5·age + (5 | −161)
TDEE  = BMR × activityFactor
target = TDEE × (1 + goalAdjustment)
```

The constants move from `apps/api/src/features/onboarding/plan.service.ts` to
the engine. The onboarding reads the engine, so the two can never disagree.

### 5.3 What the recalibration recalibrates

This is the question the owner asked, and it is not a detail: the engine
touches **two** numbers, and they behave differently.

**The number that moves: the calories.** Only `dailyCalories` is adjusted,
by ±5 %. The calories are the number the user feels, and the number the
adherence is measured against.

**The numbers that follow, they do not move: the macros.** The protein, the
fat and the carbohydrate are **recomputed from the new calories**, never
scaled independently. The reason is that a target of 2 000 kcal and a target
of 2 100 kcal are the same food, only with a little more of it. The macros
stay in their ratio, so the food advice of the app does not turn upside down
because the user lost a little weight.

**The rule of the split.** The engine returns the four numbers together, and
the split is a pure function of the calories:

```text
proteinGrams        = weightKg × proteinPerKg(goal)
fatGrams            = calories × 0.25 / 9
carbohydrateGrams   = (calories − proteinGrams × 4 − fatGrams × 9) / 4
```

The first line is the same rule the onboarding uses today
(`GOAL_PROTEIN_PER_KG`), the second and the third are the same rule
(`plan.service.ts`). The engine does not invent a second split; it moves the
formula to one place and the callers cannot disagree.

**Why the macros follow and the protein is anchored to the weight.** The
protein is a quantity of the body, not a share of the diet: it stays the
same when the calories move, and it moves when the weight moves. The fat and
the carbohydrate are shares of the calories, so they move with them.

### 5.4 The formula of the recalibration

```text
expectedChangePerWeek = (target − TDEE) × 7 / 7700     -- kg/week, signed
actualChangePerWeek   = weight of the last day − weight of 7 days ago
adaptation            = actual − expected
```

| Condition                         | Result                       |
| --------------------------------- | ---------------------------- |
| fewer than 7 days of measurements | the target is kept           |
| the weight moved less than 0.3 kg | the target is kept           |
| `adaptation < −0.15`              | the target is raised by 5 %  |
| `adaptation > +0.15`              | the target is lowered by 5 % |
| otherwise                         | the target is kept           |

**Why 5 %.** A target that jumps to the "right" value in one day breaks the
trend the user is watching. A target that moves by 5 % a week reads as the
app following the body.

**Why the 0.3 kg guard.** Below that the weight is water. The engine must
never move a target because the user weighed 400 g less after dinner.

**The 7700.** It is the energy of one kilogram of body fat. It is an
approximation of a population, like every other constant of the engine, and
the clients present the recalibration as an estimate.

**The sign of the expectation.** The expected change is **signed**: it is
negative when the target is below the maintenance, which is the case of
`LOSE_FAT`, and positive when the target is above it. A deficit is
therefore a negative number, and `adaptation = actual − expected` compares
two numbers of the same sign. The direction of the adjustment follows:
a user who loses faster than the negative expectation shows an adaptation
that is more negative than −0.15, and the target is raised.

**Why the sign matters.** The formula `(TDEE − target)` would give a
_positive_ expectation for a deficit, and the adaptation of a user who loses
exactly as planned would then be a large negative number, which would raise
the target of a user who is doing exactly what they were told. The sign is
not a detail of the notation: it decides whether the target moves in the
right direction.

**The floor.** The recalibrated calories never go below the calorie floor of
the safety policy. The floor today is `1200` for a woman, `1500` for a man,
and `1200` when the sex is unknown — see the plan of 2026-11-15
(`docs/plans/2026-11-15-onboarding-safety-phase-1.md`) and the safety
package it introduces. The floor is applied **after** the adjustment, exactly
as the onboarding applies it, so a recalibration can never push a user under
it.

**A dependency to be aware of.** The safety package is not on `main` yet: it
lands with the work of the safety phase. The engine takes the floor as an
**input** — a number the caller passes — so the analytics package does not
depend on the safety package, and the recalibration works before and after
the safety work lands. The caller that knows the floor passes it; a caller
that does not know it passes `null`, and the engine applies no floor.

**The direction of the adjustment.** A target that is too high makes the user
lose slower than they want; a target that is too low makes them lose faster
than the plan asks, which is the dangerous direction. The engine raises the
target when the adaptation is negative (the user loses faster than the
target asks) and lowers it when the adaptation is positive. The dangerous
direction is therefore the one that raises the target, which is also the one
the floor protects.

### 5.5 The trigger

**The decision of the owner: on every event.** The target is recalibrated
when the user does something — a meal, a workout, a measurement — not when
the target is read.

**Why this is the right call for the repository as it is today.** The Worker
has **no scheduler**: `apps/api/wrangler.jsonc` declares no `triggers.crons`,
`apps/api/src/index.ts` exports no `scheduled` handler, and no workflow of
`.github/workflows` runs on a schedule. A daily job would mean new
infrastructure — a cron trigger, a batch that walks every user with a plan,
and a way to observe a batch that failed. An event needs none of it: the
event is already a request.

**The event is the right moment.** The recalibration needs the measurements
of the body and the meals of the day. Both are known the moment the user
acts. A read may happen before the user has done anything, and a target
computed on an empty day is a target computed on yesterday.

**The cost.** The event costs the reads of the snapshot (§4.5): the meals,
the sessions and the measurements of the last 28 days. The window is bounded
and every read is indexed, so the cost is a constant and not a function of
the history of the user.

**The rule that keeps it honest.** The recalibration is **pure and
idempotent**: the same measurements and the same target always produce the
same result. The engine never writes anything, and the service writes the
result once, into the snapshot.

**What is stored.** The recalibrated target is written into the **snapshot**
of §4, the same row that carries the state of the body and the recovery. The
target of the plan (`initial_plan.nutrition`) stays what the onboarding
wrote: it is the **baseline**, not the current target. Every reader of the
current target reads the snapshot, and falls back to the baseline when there
is no snapshot yet.

**The rule of the boundary.** The nutrition specification §46 says the
adjustments happen at sensible boundaries. The boundary here is **the day**:
the engine refuses to move the target twice in the same day, and only when
the body has really moved. The snapshot of the day carries the target that
was in force, so the boundary is a fact of the row and not a convention.

### 5.6 The steps

| Step | File                                                      | Change                                                             |
| ---- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| 1    | `packages/analytics/src/energy.ts`                        | The new module, with the tests                                     |
| 2    | `packages/analytics/src/index.ts`                         | The exports                                                        |
| 3    | `apps/api/src/features/onboarding/plan.service.ts`        | The constants and the formula are replaced by a call to the engine |
| 4    | `apps/api/src/features/nutrition/target.service.ts`       | The target reads the snapshot, and falls back to the plan          |
| 5    | `apps/api/src/features/nutrition/target.service.test.ts`  | The fallback: the plan when there is no snapshot yet               |
| 6    | `apps/api/src/features/profile/profile.service.ts`        | The body edit keeps recomputing the target, through the engine     |
| 7    | `apps/api/src/features/health/health-snapshot.service.ts` | The recalibration is part of the snapshot of Piece 2               |

**The measurement source.** The recalibration reads the weight from
`body_weight_measurement`, the table of
`apps/api/migrations/0005_aivo_analysis.sql`, and not from the profile. The
profile carries the weight the user typed; the measurements carry the weight
the user recorded. The engine needs the second one, because the trend is the
whole point.

**The wiring.** The recalibration is **not** a separate service: it is one
step of the snapshot of Piece 2. The snapshot service gathers the
measurements, calls the engine and writes the result. The target service
only reads the result.

**The date of the last recalibration.** The snapshot of the day carries it,
so the engine knows whether the target was already recalibrated today. A
snapshot written before this change has no field, and the target is
recalculated on its first event.

**The safety of the recalibration.** The recalibrated target is written into
the snapshot, which is scoped to the user by its foreign key. The plan of
the user is never rewritten by the recalibration: only the profile service
rewrites the plan, and only when the user edits their body by hand.

**What is not recalibrated.** The weight the user _typed_ in the profile is
never changed by the recalibration. The profile is what the user declared;
the measurements are what the body did. Only the target follows the
measurements.

---

## 6. Piece 4 — The seed migration

**Why.** The curated data cannot change without a deploy. A price that moves
every week does not deserve a release, and a program template is data the
product will want to edit without shipping code.

### 6.1 The rule that decides the destination

| The data changes…    | It goes to…           |
| -------------------- | --------------------- |
| faster than a deploy | D1, as an observation |
| with the code        | the package           |

### 6.2 The tables

Migration `0021_aivo_common_data.sql`, in `apps/api/migrations`. The number
follows `0020_aivo_health_snapshot.sql`, which the materialized state of
Piece 2 took.

```sql
-- The observed price of a food of the curated library.
--
-- The library itself stays in `packages/nutrition-content`: it is versioned
-- with the code and the Web app builds the public calorie pages from it at
-- build time. This table holds only what was *observed*, so a price review
-- is a row, not a release.
--
-- The unique index on `(food_id, observed_at)` makes a repeated observation
-- of the same day idempotent.
CREATE TABLE IF NOT EXISTS "nutrition_price_observation" (
  "id" text not null primary key,
  "food_id" text not null,
  "price_vnd" integer not null,
  "observed_at" date not null,
  "source" text not null default 'CURATED_ESTIMATE',
  "created_at" date not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "nutrition_price_observation_food_date_unique"
  ON "nutrition_price_observation" ("food_id", "observed_at");

CREATE INDEX IF NOT EXISTS "nutrition_price_observation_food_idx"
  ON "nutrition_price_observation" ("food_id", "observed_at");
```

```sql
-- A program template.
--
-- A template is the shape of a week: how many days, what each day trains
-- and in which order. It is data, not code: the product edits it without a
-- release.
--
-- The version is the version of the template. The API refuses a template
-- whose version is older than the one of the code, so a template can never
-- drift silently.
CREATE TABLE IF NOT EXISTS "catalog_program_template" (
  "id" text not null primary key,
  "focus" text not null,
  "days_per_week" integer not null,
  "days" text not null,
  "version" text not null,
  "created_at" date not null
);

CREATE INDEX IF NOT EXISTS "catalog_program_template_focus_idx"
  ON "catalog_program_template" ("focus", "days_per_week");
```

### 6.3 The seed

The migration inserts:

| Table                         | Rows                                               | From                                                                                                                                                           |
| ----------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nutrition_price_observation` | one row per food and per meal that carries a price | the `priceVnd` of `packages/nutrition-content/src/foods.ts` and `meals.ts`, with `observed_at` = `CURATED_PRICE_OBSERVED_AT` and `source` = `CURATED_ESTIMATE` |
| `catalog_program_template`    | five templates                                     | the five templates of §7.4                                                                                                                                     |

**The generator.** The 81 foods and the 24 meals are too many to write by
hand, and a hand-written list would drift from the package. A script reads
the package and writes the `INSERT` statements:

```text
scripts/ci/ is for checks, not generators.
scripts/generate-seed-data.mjs is the generator.
```

The script is run by hand and its output is committed inside the migration.
The CI check `check-doc-migrations.mjs` is extended to assert that the
generator still produces the same rows, so the package and the seed never
drift.

### 6.4 The read path

The API reads the observation and falls back to the package:

```text
priceOf(food) = the latest observation of the food
                 ?? the price of the package
```

The rule lives in `packages/nutrition-content/src/calculate.ts` as a pure
function that takes the observations and the food:

```ts
export function effectivePrice(
  food: CuratedFood,
  observations: readonly PriceObservation[],
): { priceVnd: number; source: PriceSource; observedAt: string };
```

`PriceSource` already exists in `packages/types/src/nutrition.ts` and already
carries `CURATED_ESTIMATE`, `MERCHANT_CURRENT` and the other sources of the
specification §33. The function is pure, so it lives in the package and the
repository only reads the rows.

**The fallback is the common path today.** The seed migration inserts one
observation per food, so the table is never empty and the price of the
package is the value _behind_ the observation, not a competing source.

---

## 7. Piece 5 — The program engine and the movement pattern

**Why.** Every week of every user is the same hardcoded rotation. The user
cannot express "I want to push on Monday", because the engine selects the
exercises by muscle family and there is no template.

### 7.1 The movement pattern

The catalogue gains a dimension.

```ts
/** The movement pattern an exercise trains. */
export type MovementPattern =
  | "PUSH"
  | "PULL"
  | "SQUAT"
  | "HINGE"
  | "BRIDGE"
  | "CARRY"
  | "ROTATION"
  | "CARDIO"
  | "CORE";
```

`ExerciseMetadata` in `packages/coach-content/src/catalogue.ts` gains
`pattern: MovementPattern`. Every one of the fourteen existing exercises
gains one:

| Exercise         | Pattern |
| ---------------- | ------- |
| `SQUAT`          | SQUAT   |
| `LUNGE`          | SQUAT   |
| `GLUTE_BRIDGE`   | BRIDGE  |
| `HIP_HINGE`      | HINGE   |
| `WALL_SIT`       | SQUAT   |
| `CALF_RAISE`     | SQUAT   |
| `PUSH_UP`        | PUSH    |
| `KNEE_PUSH_UP`   | PUSH    |
| `SHOULDER_PRESS` | PUSH    |
| `LATERAL_RAISE`  | PUSH    |
| `BICEP_CURL`     | PULL    |
| `PLANK`          | CORE    |
| `SIT_UP`         | CORE    |
| `SUPERMAN`       | CORE    |

`PLANK`, `SIT_UP` and `SUPERMAN` are CORE. The rotation pattern is added
with the exercises that fill it.

**The rule that keeps the catalogue honest.** Two exercises of the same
pattern never train the same muscles in the same session. The catalogue test
asserts it.

### 7.2 The new exercises

Eight new exercises, one per missing pattern.

| Exercise                  | Pattern  | Measurement | Camera      | Equipment              |
| ------------------------- | -------- | ----------- | ----------- | ---------------------- |
| `TRICEP_DIP`              | PUSH     | elbow       | `LEFT_SIDE` | chair (optional)       |
| `INVERTED_ROW`            | PULL     | elbow       | `FRONT`     | table (optional)       |
| `SINGLE_LEG_GLUTE_BRIDGE` | BRIDGE   | hip         | `LEFT_SIDE` | mat (optional)         |
| `FARMER_CARRY`            | CARRY    | trunk       | `LEFT_SIDE` | two bottles (optional) |
| `TORSO_TWIST`             | ROTATION | trunk       | `FRONT`     | —                      |
| `JUMPING_JACK`            | CARDIO   | shoulder    | `FRONT`     | —                      |
| `HIGH_KNEES`              | CARDIO   | knee        | `LEFT_SIDE` | —                      |
| `PLANK_SHOULDER_TAP`      | CORE     | shoulder    | `LEFT_SIDE` | mat (optional)         |

`ROMANIAN_DEADLIFT` is **not** in the tracker. The unloaded hinge is already
`HIP_HINGE` and it fills the HINGE pattern. The loaded version belongs to
the _program templates_, which are data and need no camera.

### 7.3 The three answers the catalogue of 2026-11-19 asked for

The plan of 2026-11-19 named three obstacles for the fast exercises. Each
one has an answer.

**The cadence.** `ExerciseProfile` gains:

```ts
/** Whether the movement is slow or fast. */
cadence: "SLOW" | "FAST";
```

- `SLOW` (the default): the tempo feedback applies, the smoothing is heavy.
- `FAST`: the tempo feedback is off, because the tempo _is_ the exercise; the
  smoothing is lighter, because a fast movement needs a responsive tracker.

**The cardio family.** `MuscleFamily` gains `CARDIO`:

```ts
export type MuscleFamily = "LOWER_BODY" | "UPPER_BODY" | "CORE" | "CARDIO";
```

`MUSCLE_GROUP_FAMILY` maps the cardio exercises to the new family. The
recovery tracks it separately: cardio does not fatigue the quadriceps the way
a squat does.

**The per-side measurement.** `PLANK_SHOULDER_TAP` needs the _lifted_ arm.
The features already compute `leftShoulderAngle` and `rightShoulderAngle`
separately, so the new feature is a function of the two:

```ts
/** The angle of the arm that is further from the torso, in degrees. */
liftedArmAngle: number;
```

`leftShoulderAngle` and `rightShoulderAngle` are the angle shoulder–elbow–wrist
of each side. The arm that is further from the torso is the one whose angle
is _smaller_, because the arm is folded. The new feature is therefore
`Math.min(leftShoulderAngle, rightShoulderAngle)`.

**The `MuscleFamily` duplication (F8).** `packages/analytics/src/workout-plan.ts`
declares its own `MuscleFamily`. The analytics package already depends on
`@aivo/coach-content`, so the second declaration is deleted and the
catalogue's is imported. The cast at the boundary disappears.

### 7.4 The templates

Five templates, seeded in D1 (§6.2).

| Focus          | Days | For                                         |
| -------------- | ---- | ------------------------------------------- |
| `FULL_BODY`    | 2–3  | A beginner, bodyweight only                 |
| `UPPER_LOWER`  | 4    | 4 days, mixed equipment                     |
| `PPL`          | 6    | `BUILD_MUSCLE`, experienced                 |
| `CONDITIONING` | 3    | `IMPROVE_FITNESS`, cardio                   |
| `MOBILITY`     | 2–3  | `BUILD_HEALTHIER_HABITS`, `MAINTAIN_HEALTH` |

A template holds the days. A day holds the slots. A slot holds the pattern,
the exercise, the sets, the repetitions and the target difficulty:

```ts
export type ProgramSlot = {
  pattern: MovementPattern;
  exerciseId: ExerciseId;
  sets: number;
  reps: number | null;
  holdSeconds: number | null;
  /** The effective difficulty the slot aims at. */
  targetDifficulty: number;
};

export type ProgramDay = {
  label: string;
  slots: ProgramSlot[];
};

export type ProgramTemplate = {
  id: string;
  focus: ProgramFocus;
  daysPerWeek: number;
  days: ProgramDay[];
  version: string;
};
```

The type lives in `packages/types/src/coach.ts`, so the API and both clients
read the same shape. The template rows in D1 are parsed into it.

**The decision of the owner: the templates are read-only in this round.**
They are seeded by the migration and read by the API; the product does not
offer an editor yet. The table is still designed for it: the row carries a
`version`, so an editor can be added later without a migration, and a future
editor writes a new version rather than editing in place.

**Why the editor is not in this round.** An editor is a whole surface: a
form, a validation, a preview, a way to undo, and a way to publish a version.
It is worth building when the product knows which templates the users want to
change, and that is a question of usage, not of design. The seed is what
makes the question answerable: the usage of the five templates is measurable
from the first day.

**The version check.** The API refuses a template whose version is older than
the version of the code, so a template can never drift silently. The seed
carries the version of the day it was written.

### 7.5 The selection

`packages/analytics/src/program.ts`, new.

```ts
export function selectTemplate(input: {
  goal: Goal;
  daysPerWeek: number;
  availableEquipment: Equipment[];
  trainingExperience: TrainingExperience;
  recovery: SessionRecovery;
}): ProgramTemplate | null;

export function buildProgram(input: {
  template: ProgramTemplate;
  durationMinutes: number;
  recovery: SessionRecovery;
  avoidPatterns?: MovementPattern[];
}): ProgramDay[];
```

**The rules, in order.**

1. The template whose `daysPerWeek` matches, whose focus matches the goal
   and whose equipment the user owns.
2. A lower recovery shortens the session and drops the last slot of the day.
3. A slot whose exercise needs an equipment the user does not have is
   replaced by the next exercise of the same pattern that needs none.
4. Two slots of the same day never carry the same pattern.

**The fallback.** When no template matches, the engine falls back to
`FULL_BODY`, which needs nothing. A user is never left without a plan.

### 7.6 The steps

| Step | File                                                                | Change                                                                                                                  |
| ---- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 1    | `packages/types/src/coach.ts`                                       | `MovementPattern`, `ProgramSlot`, `ProgramDay`, `ProgramTemplate`                                                       |
| 2    | `packages/coach-content/src/catalogue.ts`                           | `pattern` on every exercise, the `CARDIO` family                                                                        |
| 3    | `packages/coach-content/src/catalogue.test.ts`                      | Every exercise has a pattern; two exercises of the same pattern never train the same muscles                            |
| 4    | `packages/types/src/coach.ts`                                       | The eight new members of `ExerciseId`                                                                                   |
| 5    | `packages/coach-content/src/features.ts`                            | `liftedArmAngle`                                                                                                        |
| 6    | `packages/coach-content/src/exercises.ts`                           | The `cadence` flag, the eight profiles                                                                                  |
| 7    | `packages/coach-content/src/tracker.ts`                             | The `FAST` branch: the smoothing and the tempo feedback                                                                 |
| 8    | `packages/coach-content/src/fixtures.ts`                            | A fixture per new exercise                                                                                              |
| 9    | `packages/coach-content/src/copy.ts`                                | The spoken messages of the new rules                                                                                    |
| 10   | `packages/coach-content/src/guide.ts`                               | The guide of the new exercises                                                                                          |
| 11   | `packages/analytics/src/program.ts`                                 | The template selection and the days                                                                                     |
| 12   | `packages/analytics/src/workout-plan.ts`                            | The duplicated `MuscleFamily` is deleted; the session plan reads the program                                            |
| 13   | `apps/api/src/db/repositories/schedule.repository.ts`               | The template rows are read                                                                                              |
| 14   | `apps/api/src/features/schedule/schedule.service.ts`                | The days of the schedule come from the program                                                                          |
| 15   | `packages/i18n/src/dictionaries/coach.ts`                           | The names, the descriptions, the guides, the difficulty and the equipment of the eight new exercises, in both languages |
| 16   | `apps/mobile/src/features/coach/screens/exercise-picker-screen.tsx` | The picker reads the catalogue, so it needs no change                                                                   |
| 17   | `packages/coach-content/src/exercises.test.ts`                      | Every new exercise counts one rep for its fixture and fires its rule for a faulty fixture                               |

### 7.7 The risk

Eight new exercises in the tracker is eight new calibration sets. The
thresholds are calibration values, not biomechanical standards, and they are
calibrated against the fixtures. **A profile whose fixture cannot be made to
behave is not shipped.** The eight profiles are calibrated in two rounds of
four, so a bad calibration is caught early.

---

## 8. Piece 6 — The strength engine and the load analytics

**Why.** This is the retention surface and the strongest paid surface. The
user sees the plan progress, and the user is warned before they break
something.

### 8.1 The strength engine

`packages/analytics/src/strength.ts`, new.

**The problem.** The coach tracks bodyweight movements with a camera. It does
not know the weight on the bar, so it cannot compute the e1RM of a barbell
squat. The formulas are therefore defined over the _load the product can
observe_.

```text
tempoFactor    = 3 when the tempo is slow (3-1-1), 1 when it is normal
rangeFactor    = 1.5 when the range of motion is full, 1 when it is partial
effectiveReps  = validReps × tempoFactor × rangeFactor
setDifficulty  = effectiveReps × sets
```

The tempo and the range of motion are already in the session:
`RepTempo` and `averageRangeOfMotion` in `packages/types/src/coach.ts`.

**The barbell case is kept, for the templates.** The engine also carries the
classic formulas, so a template that names a load can use them:

```text
e1RM (Epley)   = weight × (1 + reps / 30)
e1RM (Brzycki) = weight × 36 / (37 − reps)
trainingMax    = e1RM × 0.90
workingWeight  = trainingMax × (1 − RIR × 0.0333)
```

`RIR` and `RPE` are related: `RPE = 10 − RIR`. The engine keeps both,
because a user thinks in "I could have done 2 more" and a coach thinks in
"that was a 9 out of 10".

**The progression.** The engine proposes the next week:

```text
if every set reached the target difficulty  →  add 1 repetition
if most sets reached it                      →  keep the repetitions
if most sets missed it                       →  remove 10 % of the repetitions
```

**The deload.** Every fourth week, at 60 % of the volume.

```ts
export function nextWeekPrescription(input: {
  slots: ProgramSlot[];
  lastWeek: SlotOutcome[];
}): ProgramSlot[];

export function isDeloadWeek(weekIndex: number): boolean;
```

### 8.2 The load analytics

`packages/analytics/src/load-analytics.ts`, new.

```text
acute   = the load of the last 7 days
chronic = the average daily load of the last 28 days
ACWR    = acute / chronic
```

| ACWR      | State          |
| --------- | -------------- |
| < 0.8     | Detraining     |
| 0.8 – 1.3 | The sweet spot |
| 1.3 – 1.5 | Caution        |
| > 1.5     | High risk      |

Two more numbers come from the same data:

```text
monotony = the mean daily load ÷ the standard deviation of the daily load
strain   = the weekly load × (1 + monotony)
```

**The guard.** The ACWR needs 28 days of history. Below that there is no
ratio, and the engine returns `null` — the same rule the rest of the engine
follows.

**The reason it is a retention feature and not a safety feature.** A user who
sees "your load rose 40 % this week" understands something. A user who sees a
score nobody explains understands nothing. **The number is always shown with
its plain-language consequence**, and the consequence lives in the dictionary.

### 8.3 The steps

| Step | File                                                           | Change                                                                                   |
| ---- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1    | `packages/analytics/src/strength.ts`                           | The new module, with the tests                                                           |
| 2    | `packages/analytics/src/load-analytics.ts`                     | The new module, with the tests                                                           |
| 3    | `packages/analytics/src/index.ts`                              | The exports                                                                              |
| 4    | `packages/analytics/src/recovery.ts`                           | `recentSessionLoad` is joined by the acute load; the recovery reads the ACWR as a factor |
| 5    | `packages/analytics/src/workout.ts`                            | `calculateTrainingVolume` is either used by the strength engine or deleted               |
| 6    | `apps/api/src/features/coach/body-state.service.ts`            | The body state carries the ACWR and the monotony                                         |
| 7    | `packages/types/src/coach.ts`                                  | `BodyState` carries the load analytics                                                   |
| 8    | `apps/api/src/features/weekly-report/weekly-report.service.ts` | The report carries the progression and the load of the week                              |
| 9    | `packages/i18n/src/dictionaries/report.ts`                     | The sentences of the new numbers, in both languages                                      |
| 10   | `apps/web/src/features/progress/*`                             | The client renders the progression and the load                                          |

**F4, the dead function.** `calculateTrainingVolume(sets, reps, loadKg)` is
only meaningful for a loaded barbell. The strength engine carries its own
formula for the bodyweight case. The decision is to **delete**
`calculateTrainingVolume` and its test, unless the barbell templates of §8.1
ship in the same piece — in which case it is used by them. The rule of the
repository is that dead code is deleted after a refactoring.

### 8.4 The risk

The ACWR is a population heuristic with a wide error band. It is a prompt to
rest, never a diagnosis, and the copy must never present it as a medical
assessment. The review of the product already set the rule: the health
language of AIVO is the language of a coach, not of a doctor.

---

## 9. The monetization that comes with the formulas

Three new entitlements, bound to a number the client renders.

| Feature                | Free | Plus | Pro                    | The number it unlocks       |
| ---------------------- | ---- | ---- | ---------------------- | --------------------------- |
| `PROGRAM_TEMPLATES`    | 1    | all  | all + the adaptive one | The pattern of the day      |
| `STRENGTH_PROGRESSION` | off  | on   | on                     | The progression of the week |
| `LOAD_ANALYTICS`       | off  | on   | on                     | The ACWR and the monotony   |

**The rule.** A formula the user never sees cannot be sold. Every new
entitlement is bound to a number the client renders, and every new number is
bound to a plain sentence.

**The context.** The paywall is shown at the moment the user understands the
value, never as a generic "premium" screen: the review of the product §21
asks for the prompt at the point of understanding.

---

## 10. The tests

| Suite                                                              | What it proves                                                                                                                                                                      |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/analytics/src/energy.test.ts`                            | The BMR of a known profile; the recalibration refuses to move on a short window and on a small change; it raises and lowers by 5 %; the macros follow the calories; the floor holds |
| `packages/analytics/src/strength.test.ts`                          | The effective difficulty of a set; the progression adds, keeps and removes; the deload is every fourth week                                                                         |
| `packages/analytics/src/load-analytics.test.ts`                    | The ACWR needs 28 days; the monotony of a constant week is high; the strain of a week with one hard day is high                                                                     |
| `packages/analytics/src/program.test.ts`                           | The template selection for each goal and each number of days; a slot without its equipment is replaced; a day never stacks the same pattern                                         |
| `packages/analytics/src/snapshot.test.ts`                          | The snapshot of a user with no data; the snapshot of a user who trained; the target of the snapshot is the recalibrated one                                                         |
| `apps/api/src/features/health/health-snapshot.service.test.ts`     | A meal writes a snapshot; a failing snapshot never fails the meal; the latest snapshot is the one that is read                                                                      |
| `packages/coach-content/src/catalogue.test.ts`                     | Every exercise has a pattern; two exercises of the same pattern never train the same muscles; every family has a mapping                                                            |
| `packages/coach-content/src/exercises.test.ts`                     | Every new exercise counts one rep for its fixture and fires its rule for a faulty fixture                                                                                           |
| `packages/coach-content/src/features.test.ts`                      | The `liftedArmAngle`                                                                                                                                                                |
| `apps/api/src/features/weekly-report/weekly-report.routes.test.ts` | The Free user receives the basic report; the Plus user receives the full one                                                                                                        |
| `apps/mobile/src/features/billing/paywall-coverage.test.ts`        | Every metered screen reads the paywall code; the weekly report screens read the depth                                                                                               |

---

## 11. The documentation that moves with the code

| Document                                       | Change                                                                                 |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| `docs/features/coach-ai/implementation.md`     | The eight new exercises, the `cadence` flag, the `CARDIO` family, the movement pattern |
| `docs/features/nutrition/implementation.md`    | The recalibrating target, the observed prices                                          |
| `docs/features/subscription/implementation.md` | The new entitlements, the two repaired guards                                          |
| `docs/features/schedule/implementation.md`     | The program templates, the recovery read from the snapshot                             |
| `docs/features/analysis/implementation.md`     | The snapshot that the analysis reads                                                   |
| `docs/README.md`                               | The feature table, when a feature appears                                              |

---

## 12. The order, and the reasons

```text
1. billing-guard-leaks      free, and every later piece sells against it
2. health-snapshot           the substrate: the state is written and read
3. energy-engine            the recalibration, into the snapshot
4. seed-common-data         the prices and the templates become editable
5. program-engine           the choices the request asks for; needs 4
6. strength-load-engine     the progression and the warning; needs 5
```

**Why 2 before 3.** The energy engine writes the recalibrated target into
the snapshot. Without the snapshot there is nowhere to write it, and the
target would go back into `initial_plan`, where it was frozen before.

**Why 2 before 5.** The weekly plan reads the recovery state of the
snapshot, and the state is written at the moment of the event.

**Why 3 before 5.** The recalibrating target is the cheapest visible
improvement, and it makes every later formula land on a target that already
follows the body.

**Why 5 before 6.** The progression needs a slot to progress, and the slot
comes from the program.

**Why 4 before 5.** The templates are data, and the data is what makes the
program editable without a release.

---

## 13. The decisions of the owner

The three questions of the owner, answered on 2026-11-20. The plan follows
them.

| Question                                           | The decision                         | Where it lands                             |
| -------------------------------------------------- | ------------------------------------ | ------------------------------------------ |
| Which values does the recalibration touch?         | The calories move, the macros follow | §5.3                                       |
| When does the target recalibrate?                  | On every event, once a day at most   | §5.5, §4.4                                 |
| Does the Free plan keep a weekly report?           | Yes, a basic one                     | §3.2, the Free user gets the `BASIC` depth |
| Are the program templates editable in the product? | No, in this round                    | §7.4, the templates are seeded and read    |

**What is still open.** Nothing blocks the work. The two remaining questions
are about the _next_ round, not this one: an editor of the program templates
is a separate piece, and a daily job of the recalibration is worth building
only when the event cost becomes visible.

**The read cost is the reason to watch.** The recalibration costs the reads
of the snapshot of Piece 2, on every event. When the product grows, and when
the events become more frequent, this cost is measured. The move to a daily
job is then a change of the trigger, not a change of the formula: the engine
stays the same, and the stored value stays the same.

**The request of 2026-11-20.** The owner asked for the whole health state to
be recomputed right after each workout and each meal, with the engine, and
to be written into D1, so that the report, the weekly plan and the history
read it. That request is **Piece 2**, and it changes the trigger of the
recalibration from a read to an event.

---

## 14. The learning

**P0 — must understand**

- **The order of the dependency.** A formula that depends on another formula
  lands after it, and the dependency is invisible until the typechecker
  complains.
- **Why the curated structure stays in a package.** The 81 public calorie
  pages and the sitemap are generated at build time. A D1 table would put a
  database read in the build of a static export.
- **The write cadence rule.** A value that changes faster than a deploy
  becomes an observation in D1; everything else stays a versioned constant.
- **The paywall is a server decision.** A feature that is not guarded is a
  feature that is free.
- **Materialized state versus read-time computation.** A state that every
  reader recomputes is a state that nobody computes, and two readers of the
  same question answer it two ways. The snapshot makes the conclusion a fact
  of the day, and the history of the conclusion becomes possible.
- **The write of the event and the write of the snapshot are not atomic.**
  A missing meal is worse than a stale snapshot, so the two writes are not
  batched. The next event repairs the gap.

**P1 — should understand**

- **The ACWR and its limits.** A population heuristic with a wide error band;
  a prompt to rest, never a diagnosis.
- **A camera measures an angle, not a load.** The strength engine works on
  the effective difficulty of a repetition, because that is what the device
  observes.
- **The idempotent upload.** The unique index on `(user_id, session_id)` is
  what makes a repeated upload of the same session update the row instead of
  creating a second one.
- **Why the deload exists.** A progressive program without a deload is a
  program that ends in a plateau.
- **The sign of the expected change.** `(target − TDEE)` and not the
  reverse: the sign decides whether the target moves in the right direction,
  and a wrong sign raises the target of a user who is doing exactly what
  they were told.
