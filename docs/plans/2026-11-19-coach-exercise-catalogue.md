# Plan: twelve more exercises for the AI Coach

**Date:** 2026-11-19
**Status:** Ready for review
**Scope:** `docs/features/coach-ai.md` §45 (the supported exercises), §44 (the exercise configuration)

---

## 1. The goal

The coach tracks six exercises today: `SQUAT`, `PUSH_UP`, `BICEP_CURL`, `LUNGE`,
`SHOULDER_PRESS` and `PLANK`. The catalogue is too narrow for a Vietnam-first
home gym: a full-body week is impossible, because three of the six movements
train the lower body and the other three train the upper body, and nothing
trains the core without a plank.

This plan adds **twelve** exercises, so the coach covers eighteen movements
across the lower body, the upper body, the core and the full body.

The scope was agreed with the product owner:

- **Twelve** new exercises.
- **Hold-type** exercises are included. Wall sit and Superman reuse the
  existing hold counter, so both the depth and the duration are judged.
- **Bodyweight only.** No dumbbell, no resistance band, no chair. The
  exercises have to work in a Vietnamese home or a small gym.

---

## 2. The twelve exercises

Every exercise is judged by a measurement the phone camera can read. The
"measurement" column names the joint angle the state machine watches.

| #   | Id                   | Name               | Type | Measurement | Camera      | Angle at rest → bottom |
| --- | -------------------- | ------------------ | ---- | ----------- | ----------- | ---------------------- |
| 1   | `GLUTE_BRIDGE`       | Glute bridge       | rep  | knee        | `LEFT_SIDE` | 170° → 95°             |
| 2   | `WALL_SIT`           | Wall sit           | hold | knee        | `LEFT_SIDE` | 170° → 100°            |
| 3   | `MOUNTAIN_CLIMBER`   | Mountain climber   | rep  | knee        | `LEFT_SIDE` | 175° → 90°             |
| 4   | `TRICEP_DIP`         | Tricep dip         | rep  | elbow       | `LEFT_SIDE` | 170° → 85°             |
| 5   | `ROMANIAN_DEADLIFT`  | Romanian deadlift  | rep  | knee        | `LEFT_SIDE` | 175° → 105°            |
| 6   | `SIT_UP`             | Sit-up             | rep  | torso       | `FRONT`     | 60° → 5°               |
| 7   | `JUMPING_JACK`       | Jumping jack       | rep  | shoulder    | `FRONT`     | 45° → 165°             |
| 8   | `LATERAL_RAISE`      | Lateral raise      | rep  | shoulder    | `FRONT`     | 20° → 85°              |
| 9   | `HIGH_KNEES`         | High knees         | rep  | knee        | `LEFT_SIDE` | 170° → 100°            |
| 10  | `SUPERMAN`           | Superman           | hold | torso       | `FRONT`     | 2° → -25°              |
| 11  | `CALF_RAISE`         | Calf raise         | rep  | knee        | `LEFT_SIDE` | 172° → 145°            |
| 12  | `PLANK_SHOULDER_TAP` | Plank shoulder tap | rep  | shoulder    | `FRONT`     | 90° → 45°              |

### Why these twelve

**Coverage.** The six existing exercises leave three gaps.

| Gap                                                        | Filled by                                              |
| ---------------------------------------------------------- | ------------------------------------------------------ |
| The glutes and the posterior chain, loaded                 | `GLUTE_BRIDGE`, `ROMANIAN_DEADLIFT`                    |
| The quadriceps without the spine, isometric                | `WALL_SIT`                                             |
| The core, dynamic                                          | `MOUNTAIN_CLIMBER`, `HIGH_KNEES`, `PLANK_SHOULDER_TAP` |
| The cardiovascular warm-up                                 | `JUMPING_JACK`, `HIGH_KNEES`                           |
| The shoulders in isolation                                 | `LATERAL_RAISE`                                        |
| The triceps without equipment                              | `TRICEP_DIP`                                           |
| The lower legs                                             | `CALF_RAISE`                                           |
| The upper back, which nothing trains today                 | `SUPERMAN`                                             |
| The abdominals, without a mat and without a crunch machine | `SIT_UP`                                               |

**Deliberately excluded.** The specification §46 names the movements a single
phone camera cannot judge honestly: the deadlift under load, the Olympic
lifts, the fast rotational movements and the movements with heavy occlusion.
The Romanian deadlift is included because it is unloaded and slow, but the
profile never claims it measures a barbell lift. The pull-up, the bear crawl,
the side plank and the skipping rope are left out of this round: the pull-up
needs a bar and a grip the camera cannot see, the bear crawl changes the
support between the hands and the feet, the side plank rotates the body out of
the plane the camera watches, and the skipping rope is too fast and too
occluded to count from a video.

---

## 3. The engine has to grow first

This is the part that decides the shape of the work. The current engine can
express the twelve new exercises only partly, and two of them need a
measurement the engine does not compute today.

### 3.1 The primary measurement is one of four kinds

`ExerciseProfile.primaryMeasurement` is today `"KNEE" | "ELBOW" | "SHOULDER" |
"ALIGNMENT"`. `tracker.ts` reads it in one switch.

The twelve exercises need three kinds that do not exist:

- `TORSO` — the angle of the trunk against the floor. `SIT_UP` and
  `SUPERMAN` are judged by it.
- `ANKLE` — the angle of the foot against the shin. `CALF_RAISE` is judged by
  it.
- `HIP` — the angle of the thigh against the trunk. `GLUTE_BRIDGE` is judged
  by it.

`ALIGNMENT` is not usable for them: it is the deviation of the trunk from the
vertical, which is a defect measure, not a movement measure.

### 3.2 The new features

`PoseFeatures` gains three fields, computed in `features.ts` from the
landmarks that are already extracted:

| Feature      | Formula                                                                      | Landmarks                 |
| ------------ | ---------------------------------------------------------------------------- | ------------------------- |
| `trunkAngle` | The angle of the line hip→shoulder against the vertical, signed              | hips, shoulders           |
| `hipAngle`   | The angle of the line hip→knee against the line hip→shoulder, per side       | hips, knees, shoulders    |
| `ankleAngle` | The angle of the line knee→ankle against the line ankle→foot index, per side | knees, ankles, foot index |

The `torsoLean` field stays as it is: it is the _unsigned_ tilt of the trunk
and it is what the alignment rules read.

The measurements are per side where the movement is per side, and the tracker
takes the same side that the existing measurements take: the deepest leg for a
knee, the smallest arm for an elbow.

### 3.3 The hold exercises reuse the existing hold counter

`PLANK` already works this way: `hold: true`, `holdGoodMax` is the tolerance of
the deviation, and the tracker counts a hold when the user releases it.
`WALL_SIT` and `SUPERMAN` use the same mechanism, with a different
measurement.

There is one wrinkle. The hold branch of the tracker reads
`const deviation = Math.abs(measurement)`, which assumes the measurement is
the deviation from neutral. For `WALL_SIT` the measurement is the knee angle,
so the tracker needs the deviation from the _hold_ angle, not from zero.

The profile therefore grows one field:

```ts
/** The measurement the hold is judged against. */
holdReferenceAngle: number;
```

`PLANK` keeps `0` (its measurement is already a deviation).
`WALL_SIT` uses `100`. `SUPERMAN` uses `-25`.

### 3.4 The direction of the movement

`measureProgress` computes the progress from the span between the start angle
and the bottom angle, so a movement that goes _up_ (the shoulder press, the
jumping jack) and a movement that goes _down_ (the squat) share the same
formula: the progress is always 0 at the start and 1 at the bottom.

`SUPERMAN` is the exception. The trunk angle goes from 0° lying down to -25°
lifting the chest, so the span is negative. The formula already handles it
(the progress is clamped between 0 and 1), but the _direction_ of the span
has to be documented, because a reviewer will read `bottomAngle < startAngle`
as a mistake.

### 3.5 What does not change

- The state machine. `NOT_READY → DESCENDING → BOTTOM → ASCENDING → READY` is
  the same for all of them.
- The rep completion rule. Only the thresholds differ.
- The arbitration of the feedback.
- The hold branch, apart from the reference angle.

The engine grows, but it does not grow a second state machine. That is the
point of the data-driven profile: a new exercise is data, and the twelve
exercises are twelve more rows.

---

## 4. The form rules

A rule is a measurement compared against an expected range, evaluated in one
phase, after the body has settled. Every new rule follows the shape of the
existing ones.

| Exercise             | Rule id                           | What it catches                                  | Measure                | Range               | Severity  |
| -------------------- | --------------------------------- | ------------------------------------------------ | ---------------------- | ------------------- | --------- |
| `GLUTE_BRIDGE`       | `glute_bridge_asymmetric_hip`     | One hip lifts higher than the other              | `hipAngle` asymmetry   | ≤ 10°               | `WARNING` |
|                      | `glute_bridge_overextended`       | The trunk is arched instead of the hips driven   | `trunkAngle`           | ≤ 20°               | `WARNING` |
| `WALL_SIT`           | `wall_sit_knee_past_toes`         | The knee travels past the toes                   | `kneeAngle` vs. torso  | —                   | `INFO`    |
|                      | `wall_sit_leaning`                | The body slides down the wall                    | `trunkAngle`           | ≤ 12°               | `WARNING` |
| `MOUNTAIN_CLIMBER`   | `mountain_climber_hip_bounce`     | The hips bounce instead of staying still         | `trunkAngle`           | ≤ 20°               | `WARNING` |
|                      | `mountain_climber_knee_alignment` | The knee drifts inside the line of the foot      | `kneeAsymmetry`        | ≤ 12°               | `WARNING` |
| `TRICEP_DIP`         | `tricep_dip_elbow_flare`          | The elbow flares out to the side                 | `torsoLean`            | ≤ 15°               | `WARNING` |
|                      | `tricep_dip_shallow`              | The bottom is too high                           | elbow angle            | ≥ 85° at the bottom | `WARNING` |
| `ROMANIAN_DEADLIFT`  | `romanian_deadlift_back_rounding` | The back rounds under the load                   | `trunkAngle`           | ≤ 20°               | `WARNING` |
|                      | `romanian_deadlift_hip_hinge`     | The user squats instead of hinging               | `hipAngle`             | ≤ 70°               | `WARNING` |
| `SIT_UP`             | `sit_up_pulling_neck`             | The neck is pulled towards the chest             | `trunkAngle`           | ≤ 25°               | `WARNING` |
|                      | `sit_up_no_full_curl`             | The curl does not reach the top                  | `trunkAngle`           | ≤ 15° at the top    | `INFO`    |
| `JUMPING_JACK`       | `jumping_jack_arm_asymmetry`      | One arm does not reach as high                   | shoulder asymmetry     | ≤ 15°               | `INFO`    |
|                      | `jumping_jack_landing_squat`      | The landing folds the knees too much             | `kneeAngle`            | ≥ 150°              | `INFO`    |
| `LATERAL_RAISE`      | `lateral_raise_shrugging`         | The shoulder is shrugged                         | `torsoLean`            | ≤ 12°               | `WARNING` |
|                      | `lateral_raise_too_high`          | The arm goes above the shoulder line             | shoulder angle         | ≤ 90°               | `INFO`    |
| `HIGH_KNEES`         | `high_knees_leaning_back`         | The body leans back to lift the knees            | `trunkAngle`           | ≤ 15°               | `WARNING` |
|                      | `high_knees_arm_pumping`          | The arms swing too much                          | shoulder asymmetry     | ≤ 20°               | `INFO`    |
| `SUPERMAN`           | `superman_neck_lifted`            | The neck is lifted instead of the chest          | `trunkAngle`           | ≤ 30°               | `WARNING` |
|                      | `superman_legs_lifted`            | The legs lift higher than the chest              | trunk asymmetry        | ≤ 15°               | `INFO`    |
| `CALF_RAISE`         | `calf_raise_uneven`               | One heel lifts before the other                  | `ankleAngle` asymmetry | ≤ 8°                | `WARNING` |
|                      | `calf_raise_partial_range`        | The heel does not clear the floor                | `ankleAngle`           | ≤ 165°              | `INFO`    |
| `PLANK_SHOULDER_TAP` | `plank_shoulder_tap_hip_sway`     | The hips sway when the shoulder is lifted        | `trunkAngle`           | ≤ 18°               | `WARNING` |
|                      | `plank_shoulder_tap_hand_to_ear`  | The hand touches the ear instead of the shoulder | shoulder angle         | ≤ 60°               | `WARNING` |

Every rule id is prefixed with the exercise, so a rule id is unique across the
catalogue and the guide of an exercise never shows the mistake of another one.

Two of the rules above need a measurement that does not exist yet:
`wall_sit_knee_past_toes` reads the knee against the ankle, and
`superman_legs_lifted` reads the shoulders against the hips. Both are
one-line additions to `features.ts` in the same shape as the three new
features of §3.2.

---

## 5. The layers that change

The `ExerciseId` union is the contract of the feature. Every layer that
mentions an exercise has to grow with it, and the compiler is what enforces
it: the four `Record<ExerciseId, …>` maps fail to typecheck until every
exercise is listed, so a forgotten exercise is a build error, never a runtime
crash.

| Layer      | File                                                                | Change                                                                                       |
| ---------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Types      | `packages/types/src/coach.ts`                                       | 12 more members of `ExerciseId`                                                              |
| Engine     | `packages/coach-content/src/exercises.ts`                           | 12 profiles, the `holdReferenceAngle` field, the `MUSCLE_CONTRIBUTIONS` rows                 |
| Engine     | `packages/coach-content/src/features.ts`                            | `trunkAngle`, `hipAngle`, `ankleAngle`, `kneePastToes`, `trunkAsymmetry`                     |
| Engine     | `packages/coach-content/src/tracker.ts`                             | the `TORSO`, `HIP` and `ANKLE` branches of the primary measurement, the hold reference angle |
| Engine     | `packages/coach-content/src/copy.ts`                                | the spoken messages of the new rules, in both languages                                      |
| Engine     | `packages/coach-content/src/guide.ts`                               | the guides are built from the profiles, so nothing to write                                  |
| Engine     | `packages/coach-content/src/fixtures.ts`                            | the fixtures of the new exercises                                                            |
| Analytics  | `packages/analytics/src/workout-plan.ts`                            | the rows of `SESSION_EXERCISES`                                                              |
| Validation | `packages/validation/src/coach.ts`                                  | `exerciseIdSchema`                                                                           |
| Validation | `packages/validation/src/schedule.ts`                               | the swap schema                                                                              |
| API        | `apps/api/src/features/coach/coach.schemas.ts`                      | `coachExerciseIdSchema`                                                                      |
| API        | `apps/api/src/features/coach/recommendation.service.ts`             | the recommendation candidates                                                                |
| i18n       | `packages/i18n/src/dictionaries/coach.ts`                           | 12 names, 24 guide sentences, 24 mistake sentences, in both languages                        |
| Mobile     | `apps/mobile/src/features/coach/screens/exercise-picker-screen.tsx` | the list of the exercises                                                                    |
| Mobile     | `apps/mobile/src/features/coach/components/detector-overlay.ts`     | `EXERCISE_JOINTS` and `RULE_JOINTS`                                                          |
| Mobile     | `apps/mobile/src/features/coach/screens/exercise-guide-screen.tsx`  | no change: the guide is data                                                                 |
| API test   | `apps/api/src/features/schedule/schedule.routes.test.ts`            | the hardcoded list of the six ids becomes the catalogue                                      |

The database needs no migration: `coach_workout_exercise.exercise_id` is a
plain `text` column, so a new exercise is a new string.

The hardcoded list of the six ids in the swap test of the schedule is the one
place where the catalogue is written down twice. It becomes
`SUPPORTED_EXERCISE_IDS` of `@aivo/coach-content`, so the test follows the
catalogue instead of a copy of it.

### 5.1 The picker of the mobile app

The picker shows the exercises in a flat list. Eighteen entries is a long
scroll, and the user picks an exercise by the muscle group they want to
train, not by the alphabet.

The picker therefore gains a small filter: the muscle family of the exercise.
The family is not a new concept — `MUSCLE_GROUP_FAMILY` already maps a
muscle group to `LOWER_BODY`, `UPPER_BODY` or `CORE`, and
`SESSION_EXERCISES` already carries the families of every exercise.

The filter is a row of chips above the list: _All_, _Lower body_, _Upper
body_, _Core_. The list keeps its card layout and its camera hint, so the
screen does not change its language.

The picker sorts the list by family, so the list reads as a plan rather than
as a catalogue: the lower body first, the upper body next, the core last.

### 5.2 The copy

The names of the exercises are the English ones in both languages, because
that is what the users recognise. The guide sentences are written in the
Vietnamese of the product and in the English of the English locale.

The guide of a hold exercise reads differently from the guide of a repetition
exercise. The wall sit has no "bottom position" to reach: it has a position to
hold. The guide of `WALL_SIT` therefore says _hold the position_, not _lower
your hips_. The `bottomTitle` of the guide screen stays as it is, because
the sentence itself carries the meaning.

---

## 6. The tests

The engine is the part that must be right, so it carries the most tests.

| Suite                                          | What it proves                                                                                                         |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `packages/coach-content/src/exercises.test.ts` | every exercise has a profile, a version, a camera and at least one rule; the muscle contributions cover every exercise |
| `packages/coach-content/src/features.test.ts`  | the three new features are computed correctly and are stable                                                           |
| `packages/coach-content/src/tracker.test.ts`   | every new exercise counts one repetition for its own fixture, and none for a wrong movement                            |
| `packages/coach-content/src/tracker.test.ts`   | the hold exercises count a hold and release it                                                                         |
| `packages/coach-content/src/load.test.ts`      | the load of every exercise is distributed over its muscle groups                                                       |
| `packages/coach-content/src/guide.test.ts`     | every exercise has a guide, and the guide shows exactly the rules of its profile                                       |
| `packages/coach-content/src/copy.test.ts`      | every rule id has a message in both languages                                                                          |
| `packages/analytics/src/workout-plan.test.ts`  | the catalogue plans a full body session and a lower body session                                                       |
| `packages/validation/src/coach.test.ts`        | the schema accepts the new ids and rejects an unknown one                                                              |
| `apps/mobile/.../detector-overlay.test.ts`     | every exercise has its joints                                                                                          |
| `apps/mobile/.../coach-copy.test.ts`           | every exercise has a name in both languages                                                                            |

The rule that no rule id is missing a message is the important one. It is
already true for the six exercises and it must stay true for the eighteen, so
the test walks `EXERCISE_PROFILES` and checks every rule id against
`FEEDBACK_MESSAGES`.

### 6.1 The fixtures

A fixture is a sequence of poses that replays a movement through the
tracker. The current body model of `fixtures.ts` moves the knees, the elbows,
the trunk tilt and the heels, which covers the six existing exercises.

The twelve new exercises need three more axes in the body model:

- the trunk angle, so `SIT_UP` and `SUPERMAN` can be replayed;
- the hip angle, so `GLUTE_BRIDGE` can be replayed;
- the ankle angle, so `CALF_RAISE` can be replayed.

The body model grows three optional fields, and the builder places the joints
according to them. The existing fixtures keep their values, so the six
existing exercises are unchanged.

Each new exercise gets at least two fixtures: one that is correct, and one
that breaks the main rule of the exercise. The fixture of a hold exercise
holds and then releases.

---

## 7. The order of the work

The plan is written so that every step leaves the repository green.

### Step 1 — The engine

The features, the profile fields, the tracker branches and the twelve
profiles. Nothing outside `packages/coach-content` changes yet, so the
engine can be tested on its own.

- [ ] `features.ts`: `trunkAngle`, `hipAngle`, `ankleAngle`, `kneePastToes`,
      `trunkAsymmetry`, and their tests.
- [ ] `exercises.ts`: the `TORSO`, `HIP` and `ANKLE` measurements, the
      `holdReferenceAngle` field, the twelve profiles and the muscle
      contributions.
- [ ] `tracker.ts`: the three new branches and the hold reference angle, and
      their tests.
- [ ] `fixtures.ts`: the three new axes of the body model and the fixtures of
      the twelve exercises.
- [ ] `copy.ts`: the messages of the new rules, in both languages.
- [ ] `guide.ts`: no change, but the test proves the guide of every exercise.

### Step 2 — The contract

The `ExerciseId` union grows, and with it every layer that names an exercise.
The compiler finds them all.

- [ ] `packages/types/src/coach.ts`: the twelve ids.
- [ ] `packages/validation/src/coach.ts` and `packages/validation/src/schedule.ts`.
- [ ] `apps/api/src/features/coach/coach.schemas.ts`.
- [ ] `packages/analytics/src/workout-plan.ts`: the rows of `SESSION_EXERCISES`.
- [ ] `packages/i18n/src/dictionaries/coach.ts`: the names, the guide
      sentences and the mistake sentences, in both languages.
- [ ] `apps/mobile/.../exercise-picker-screen.tsx` and
      `apps/mobile/.../detector-overlay.ts`.
- [ ] `apps/api/src/features/coach/recommendation.service.ts`: the candidates.

### Step 3 — The interface

The picker grows the filter of the muscle family, and the guide screen shows
the exercise in its family.

- [ ] The filter chips of the picker.
- [ ] The order of the list, by family.
- [ ] The tests of the picker.

### Step 4 — The documentation

- [ ] `docs/features/coach-ai.md` §45: the list of the eighteen exercises.
- [ ] `docs/features/coach-ai-implementation.md`: the table of the exercises,
      the table of the rules and the deviations.
- [ ] A note in the implementation note about the three new measurements and
      the reference angle of the hold.

---

## 8. The risks

| Risk                                                               | How it is handled                                                                                                                                                                                                          |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The thresholds are calibration values, not biomechanical standards | Every profile carries a version, so a calibration is traceable and a session can be read against the calibration it was measured with. The thresholds are conservative and the rules only fire after the body has settled. |
| A new measurement is wrong on a body the fixtures do not cover     | The fixtures are the only truth the engine has, so a measurement that no fixture exercises is a measurement that is not tested. Every new feature gets a fixture of its own.                                               |
| The tracker counts a repetition of the wrong exercise              | Each exercise has its own fixture, and the tracker test asserts that the fixture of one exercise does not count a repetition of another.                                                                                   |
| The picker becomes a long list                                     | The filter of the family and the order of the list.                                                                                                                                                                        |
| The catalogue of the plan grows too fast for the plan engine       | `SESSION_EXERCISES` keeps its order as a preference, so the engine still prefers the first exercises of a family. The new rows are added at the end of their family.                                                       |
| The copy drifts between the two languages                          | The type of the dictionary enforces that the two languages carry the same keys, and a test walks every exercise and every rule.                                                                                            |

---

## 9. The decisions that need a product owner

| Decision                                           | Recommendation                                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| The picker shows a filter of the muscle family     | **Yes.** Eighteen exercises without a filter is a long scroll.                                         |
| The list is sorted by family                       | **Yes.** The list reads as a plan.                                                                     |
| The exercises are named in English in both locales | **Yes.** It is the rule the six existing exercises already follow.                                     |
| The names of the new exercises are stable ids      | **Yes.** The id is the key of the dictionary, the key of the schedule and the value of the database.   |
| The wall sit is a hold and not a repetition        | **Yes.** A user cannot do "reps" of a wall sit; the plan engine already models the plank the same way. |

---

## 10. What this plan does not do

- It does not change the state machine, the arbitration of the feedback or
  the protocol of the session.
- It does not add an automatic exercise classifier.
- It does not add a database migration.
- It does not change the plan engine, the recovery estimate or the load
  estimate: they read the catalogue and grow with it.
- It does not add a dependency.
