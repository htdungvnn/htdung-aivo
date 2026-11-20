# Plan: the exercise catalogue and twelve more exercises for the AI Coach

**Date:** 2026-11-19 (revised after review)
**Status:** Phase 1 in progress
**Scope:** `docs/features/coach-ai/` §44 (the exercise configuration), §45 (the
supported exercises), §46 (the movements a phone camera cannot judge)

---

## 1. The goal

The coach tracks six exercises: `SQUAT`, `PUSH_UP`, `BICEP_CURL`, `LUNGE`,
`SHOULDER_PRESS` and `PLANK`. The catalogue is too narrow for a full-body
week at home, and what is known about an exercise is scattered:

| Fact                     | Where it lived before                                         |
| ------------------------ | ------------------------------------------------------------- |
| The muscles it trains    | `MUSCLE_CONTRIBUTIONS` in `coach-content/src/exercises.ts`    |
| The muscle families      | `SESSION_EXERCISES` in `analytics/src/workout-plan.ts`, and again in `EXERCISE_CANDIDATES` of the API |
| The name                 | the dictionary, and a hardcoded list of the mobile picker     |
| The difficulty           | nowhere (an `intensity` of the plan engine is an effort, not a skill level) |
| The equipment            | nowhere                                                       |
| The description          | nowhere                                                       |

The work therefore has two parts:

1. **One catalogue of metadata** per exercise: the difficulty, the equipment,
   the muscle groups with their contribution, the muscle families, the name
   and the description. The catalogue lives in
   `packages/coach-content/src/catalogue.ts`; the words live in the
   dictionary, keyed by the id of the exercise.
2. **Twelve more exercises**, in two phases.

---

## 2. The catalogue of metadata

```ts
type ExerciseMetadata = {
  exerciseId: ExerciseId;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  /** What the user must own. An empty list means bodyweight only. */
  equipment: readonly ("MAT" | "WALL" | "DUMBBELLS")[];
  /** What makes it more comfortable without being required. */
  optionalEquipment: readonly ("MAT" | "WALL" | "DUMBBELLS")[];
  /** The muscle families, the main one first. */
  families: readonly ("LOWER_BODY" | "UPPER_BODY" | "CORE")[];
  /** The muscle groups and their relative contribution, 1 is the main one. */
  muscles: Partial<Record<MuscleGroup, number>>;
  nameKey: `coach.exercise.${ExerciseId}.name`;
  descriptionKey: `coach.exercise.${ExerciseId}.description`;
};
```

- `MUSCLE_CONTRIBUTIONS` is derived from `muscles`, so the load and the
  recovery estimate read the catalogue.
- `SESSION_EXERCISES.families` is read from the catalogue, so the plan engine
  and the catalogue cannot disagree. The effort fields (`intensity`, `met`,
  `reps`, `holdSeconds`) stay in `packages/analytics`, because they are
  inputs of a formula.
- The mobile picker lists the catalogue instead of its own copy.
- The key types are template literals, so a missing name or description in
  the dictionary is a type error.
- The dumbbells of the curl, of the press and of the lateral raise can be two
  bottles of water. The description says so.

---

## 3. The exercises

### 3.1 Changes after the review

| Before                       | After             | Why                                                                                     |
| ---------------------------- | ----------------- | --------------------------------------------------------------------------------------- |
| `TRICEP_DIP`                 | `KNEE_PUSH_UP`    | A dip needs a chair or a bench, which breaks the bodyweight-only scope.                 |
| `ROMANIAN_DEADLIFT`          | `HIP_HINGE`       | §46 excludes loaded lifts. The unloaded hinge is what the camera measures.              |
| `GLUTE_BRIDGE` on the knee   | on the hip        | The knee barely moves during a bridge; the hip angle is the movement.                   |
| `CALF_RAISE` on the ankle    | on the heel raise | The ankle angle changes by about 25°, inside the noise of the landmarks.                |
| `SIT_UP`, `SUPERMAN` `FRONT` | `LEFT_SIDE`       | The angle of the trunk against the floor is foreshortened from the front.               |
| Twelve in one round          | Two phases        | The fast movements need a decision about the tempo feedback and the smoothing first.    |

### 3.2 Phase 1: eight slow movements

| Id              | Type | Measurement                              | Camera      | Start → peak  |
| --------------- | ---- | ---------------------------------------- | ----------- | ------------- |
| `GLUTE_BRIDGE`  | rep  | `HIP`: shoulder–hip–knee angle, lower side | `LEFT_SIDE` | 130° → 165°   |
| `HIP_HINGE`     | rep  | `HIP`                                     | `LEFT_SIDE` | 165° → 105°   |
| `CALF_RAISE`    | rep  | `HEEL`: heel above the toes / shin length | `LEFT_SIDE` | 0.02 → 0.12   |
| `WALL_SIT`      | hold | `KNEE`, reference 95° ± 20°               | `LEFT_SIDE` | —             |
| `SIT_UP`        | rep  | `TRUNK`: trunk above the horizontal       | `LEFT_SIDE` | 10° → 60°     |
| `SUPERMAN`      | hold | `TRUNK`, reference 18° ± 10°              | `LEFT_SIDE` | —             |
| `KNEE_PUSH_UP`  | rep  | `ELBOW`                                   | `LEFT_SIDE` | 160° → 90°    |
| `LATERAL_RAISE` | rep  | `SHOULDER`                                | `FRONT`     | 25° → 80°     |

### 3.3 Phase 2: four fast movements (not started)

`JUMPING_JACK`, `HIGH_KNEES`, `MOUNTAIN_CLIMBER`, `PLANK_SHOULDER_TAP`.

They need, before any profile is written:

- a profile flag such as `cadence: "FAST"` that turns the tempo feedback off
  and lightens the smoothing, because a fast cadence is the point of the
  exercise;
- a `CARDIO` family, or a decision to file them under `CORE`;
- for `PLANK_SHOULDER_TAP`, a measurement of the lifted arm: the `SHOULDER`
  measurement takes the larger of the two arms, which is the supporting arm.

§46 lists the fast movements as hard to judge. Phase 2 needs a product
decision on that point.

---

## 4. The engine

### 4.1 The new features

| Feature                           | Formula                                                              |
| --------------------------------- | -------------------------------------------------------------------- |
| `leftHipAngle`, `rightHipAngle`   | the angle shoulder–hip–knee, per side                                |
| `trunkElevation`                  | the angle of the line hip→shoulder above the horizontal, 0 lying flat, 90 upright |
| `leftHeelRaise`, `rightHeelRaise` | the height of the heel above the toes, divided by the length of the shin |

`trunkElevation` is unsigned in the left–right direction, so the head may be
on either side of the frame.

### 4.2 The new primary measurements

`primaryMeasurement` gains `HIP` (the lower hip angle), `TRUNK`
(`trunkElevation`) and `HEEL` (the mean of the two heel raises). The fields
`startAngle` and `bottomAngle` keep their names; for `HEEL` they hold a ratio.

### 4.3 The hold reference

The hold branch read `Math.abs(measurement)`, which assumes the measurement
is a deviation from 0. A profile gains `holdReferenceAngle` (default `0`), and
the deviation becomes `|measurement − holdReferenceAngle|`. `PLANK` keeps `0`.

### 4.4 What does not change

The state machine, the rep completion rule, the arbitration of the feedback
and the protocol of the session.

---

## 5. The form rules of phase 1

| Exercise        | Rule id                        | Catches                                 | Measure                    | Fires when |
| --------------- | ------------------------------ | --------------------------------------- | -------------------------- | ---------- |
| `GLUTE_BRIDGE`  | `glute_bridge_uneven_hips`     | One hip lifts higher than the other     | hip angle asymmetry        | > 10°      |
| `HIP_HINGE`     | `hip_hinge_squatting`          | The knees bend instead of the hips      | lower knee angle           | < 140°     |
| `CALF_RAISE`    | `calf_raise_uneven`            | One heel lifts more than the other      | heel raise asymmetry       | > 0.06     |
|                 | `calf_raise_bent_knees`        | The knees bend to fake the height       | lower knee angle           | < 155°     |
| `WALL_SIT`      | `wall_sit_too_high`            | The hips slide up the wall              | lower knee angle           | > 110°     |
|                 | `wall_sit_leaning_forward`     | The back leaves the wall                | `torsoLean`                | > 20°      |
| `SIT_UP`        | `sit_up_straight_legs`         | The legs straighten and the feet lift   | lower knee angle           | > 120°     |
| `SUPERMAN`      | `superman_too_high`            | The chest lifts far enough to strain the lower back | `trunkElevation` | > 25°      |
| `KNEE_PUSH_UP`  | `knee_push_up_hip_bend`        | The body bends at the hips              | lower hip angle            | < 150°     |
| `LATERAL_RAISE` | `lateral_raise_too_high`       | The arms go above the shoulders         | larger shoulder angle      | > 105°     |
|                 | `lateral_raise_asymmetry`      | One arm lags                            | shoulder angle asymmetry   | > 15°      |

Every threshold is a calibration value, not a biomechanical standard, and
every profile is versioned `<id>-v1`.

---

## 6. The layers that change

| Layer      | File                                                                | Change                                                     |
| ---------- | ------------------------------------------------------------------- | ---------------------------------------------------------- |
| Types      | `packages/types/src/coach.ts`                                       | 8 more members of `ExerciseId`                             |
| Engine     | `packages/coach-content/src/catalogue.ts`                           | new: the metadata of the 14 exercises                      |
| Engine     | `packages/coach-content/src/features.ts`                            | the features of §4.1                                       |
| Engine     | `packages/coach-content/src/exercises.ts`                           | 8 profiles, `holdReferenceAngle`, the muscle families      |
| Engine     | `packages/coach-content/src/tracker.ts`                             | `HIP`, `TRUNK`, `HEEL`, the hold reference                 |
| Engine     | `packages/coach-content/src/copy.ts`                                | the spoken messages of the new rules                       |
| Engine     | `packages/coach-content/src/fixtures.ts`                            | a segment body model for lying and hinged bodies           |
| Analytics  | `packages/analytics/src/workout-plan.ts`                            | 8 rows, the families read from the catalogue               |
| Validation | `packages/validation/src/coach.ts`, `schedule.ts`                   | the enums                                                  |
| API        | `apps/api/src/features/coach/coach.schemas.ts`                      | the enum                                                   |
| i18n       | `packages/i18n/src/dictionaries/coach.ts`                           | names, descriptions, guides, mistakes, difficulty, equipment |
| Mobile     | `exercise-picker-screen.tsx`                                        | the list read from the catalogue                           |
| Mobile     | `detector-overlay.ts`                                               | the joints of the new exercises and rules                  |

`EXERCISE_CANDIDATES` of the recommendation service is left as it is in
phase 1: adding eight candidates would multiply the recommendations the
service writes per session. It should read the catalogue in a later change.

The database needs no migration: `coach_workout_exercise.exercise_id` is
plain `text`.

### 6.1 The plan engine

The new rows are appended at the end of `SESSION_EXERCISES`, so the order of
the six existing exercises is kept. A lower body session that used to fall
back on an upper body exercise once `SQUAT` and `LUNGE` were used now picks a
lower body exercise. That is the intended effect.

---

## 7. The tests

| Suite                     | What it proves                                                                    |
| ------------------------- | --------------------------------------------------------------------------------- |
| `catalogue.test.ts`       | every exercise has metadata; the contributions are in (0, 1] with one main muscle; every muscle has a family; the families of the catalogue match the plan engine |
| `features.test.ts`        | the hip angle, the trunk elevation and the heel raise                             |
| `tracker.test.ts`         | every phase-1 exercise counts one rep (or one hold) for its fixture, and its main rule fires for a faulty fixture |
| `exercises.test.ts`       | every rule has a spoken message (already true)                                    |
| `coach-copy.test.ts` (mobile) | every exercise has a name, a description, a guide and a mistake sentence in both languages |

---

## 8. Steps

- [x] Revise the plan.
- [x] Phase 1, engine: catalogue, features, profiles, tracker, fixtures, copy.
- [x] Phase 1, contract: types, validation, API, analytics, i18n, mobile.
- [x] Phase 1, documentation: `docs/features/coach-ai/implementation.md`.
- [x] The recalibration of `PLANK` and `PUSH_UP` (§9).
- [ ] Picker UI: filter by family, difficulty and equipment shown on the card
      (needs the `frontend-design` and `expo-ui` pass).
- [ ] Phase 2, after the decisions of §3.3.

---

## 9. Issues found during the review (fixed)

- `PLANK` and `PUSH_UP` read `torsoLean`, the tilt of the trunk from the
  vertical, which a side view of a plank never satisfies. Both now read the
  body line shoulder → hip → ankle and carry the posture gate
  (`plank-v2`, `push-up-v2`). See `docs/features/coach-ai/implementation.md`.
- `EXERCISE_CANDIDATES` named the shoulder press `"Nút cỏ vai"`; it now
  says `"Đẩy vai"`, as the dictionary does.
- The lint of the mobile app reported the generated
  `.expo/types/router.d.ts`; `.expo` is now ignored.
