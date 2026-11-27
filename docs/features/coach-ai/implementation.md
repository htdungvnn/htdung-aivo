# AI Coach — Implementation Notes

> Feature: AI Coach + Offline Workout Tracking
> Specification: [`docs/features/coach-ai/README.md`](README.md)
> Status: Implemented (Phase 1 / MVP)

This document records how the AI Coach was built, where the implementation
lives and every place where the implementation deviates from the specification.

---

## 1. What was built

Phase 1 of the specification: the realtime workout loop on the device, the
post-workout analysis on the server, the body state, the recommendations and
the exercise picker.

The Coach is the only feature of AIVO with two runtimes. The realtime loop
belongs to the device and the post-workout loop belongs to the server, and
they share the deterministic engine of `@aivo/coach-content`, so the two can
never disagree about what a repetition is.

### 1.1 The layers

```text
apps/mobile ─┐
              ├──> apps/api ──> packages/coach-content ──> packages/types
apps/web ────┘         │                  │
                        │                  └──> packages/validation
                        └──> apps/api/src/db (D1)
```

| Layer | Package | Responsibility |
| ----- | ------- | -------------- |
| Contracts | `packages/types/src/coach.ts` | The shared shapes of the sessions, the body state and the recommendations. |
| Validation | `packages/validation/src/coach.ts` | The shared request validation. |
| Engine | `packages/coach-content/src/*` | The pure geometry, the tracker, the form rules, the load, the recovery and the quality. |
| API | `apps/api/src/features/coach/*` | The endpoints, the body state and the recommendation services. |
| Mobile | `apps/mobile/src/features/coach/*` | The realtime loop, the camera, the recording and the screens. |
| Web | `apps/web/src/features/coach/*` | The three views of the coach workspace: the overview, the guide of the camera and the log of the sessions. |

---

## 2. The realtime loop

The realtime loop is entirely on the device. It never asks the server for a
decision and never waits for the network.

```text
Camera (expo-camera)
   ↓
MediaPipe Pose (expo-mediapipe-pose)
   ↓
Pose landmarks
   ↓
extractFeatures (packages/coach-content)
   ↓
Exercise state machine (createTracker)
   ↓
Form rules → Feedback candidates
   ↓
arbitrateFeedback → cooldown → on-device TTS (expo-speech)
```

### 2.1 The files

| File | Responsibility |
| ---- | -------------- |
| `apps/mobile/src/features/coach/tracking/pose-camera.tsx` | The camera, the frame loop and the landmark delivery. |
| `apps/mobile/src/features/coach/tracking/pose.engine.ts` | The bridge between the raw landmarks and the engine. |
| `apps/mobile/src/features/coach/tracking/engine.ts` | The wiring of the tracker and the feedback speaker. |
| `apps/mobile/src/features/coach/tracking/feedback-speaker.ts` | The arbitration of the feedback and the on-device speech. |
| `apps/mobile/src/features/coach/tracking/recording.ts` | The recording of the session. |
| `apps/mobile/src/features/coach/tracking/recording-file-system.ts` | The persistence of the recording. |
| `apps/mobile/src/features/coach/tracking/recorded-video.ts` | The playback of the recording. |
| `apps/mobile/src/features/coach/tracking/voice-preferences.ts` | The voice preferences of the user. |
| `apps/mobile/src/features/coach/voice-provider.tsx` | The provider of the voice preferences. |

### 2.2 The supported exercises

Twenty-two exercises are supported. They are declared in
`packages/types/src/coach.ts` as the `ExerciseId` type, described in
`packages/coach-content/src/catalogue.ts` and tracked with the profiles of
`packages/coach-content/src/exercises.ts`. The plan of the catalogue is
`docs/plans/2026-11-19-coach-exercise-catalogue.md`, and the plan of the
second phase is `docs/plans/2026-11-20-exercise-seed-and-engine-formulas.md`.

| Exercise | Type | Measurement | Camera | Difficulty | Equipment |
| --- | --- | --- | --- | --- | --- |
| `SQUAT` | rep | knee | `LEFT_SIDE` | beginner | — |
| `LUNGE` | rep | knee | `LEFT_SIDE` | intermediate | — |
| `GLUTE_BRIDGE` | rep | hip | `LEFT_SIDE` | beginner | mat (optional) |
| `HIP_HINGE` | rep | hip | `LEFT_SIDE` | beginner | — |
| `WALL_SIT` | hold | knee, 95° ± 20° | `LEFT_SIDE` | beginner | wall |
| `CALF_RAISE` | rep | heel raise | `LEFT_SIDE` | beginner | wall (optional) |
| `PUSH_UP` | rep | elbow | `LEFT_SIDE` | intermediate | — |
| `KNEE_PUSH_UP` | rep | elbow | `LEFT_SIDE` | beginner | mat (optional) |
| `SHOULDER_PRESS` | rep | shoulder | `FRONT` | beginner | dumbbells |
| `LATERAL_RAISE` | rep | shoulder | `FRONT` | beginner | dumbbells |
| `BICEP_CURL` | rep | elbow | `FRONT` | beginner | dumbbells |
| `PLANK` | hold | alignment | `LEFT_SIDE` | beginner | mat (optional) |
| `SIT_UP` | rep | trunk elevation | `LEFT_SIDE` | intermediate | mat (optional) |
| `SUPERMAN` | hold | trunk elevation, 18° ± 10° | `LEFT_SIDE` | beginner | mat (optional) |
| `TRICEP_DIP` | rep | elbow | `LEFT_SIDE` | beginner | chair (optional) |
| `INVERTED_ROW` | rep | elbow | `FRONT` | beginner | table (optional) |
| `SINGLE_LEG_GLUTE_BRIDGE` | rep | hip | `LEFT_SIDE` | intermediate | mat (optional) |
| `FARMER_CARRY` | hold | trunk, 90° ± 12° | `LEFT_SIDE` | beginner | dumbbells (optional) |
| `TORSO_TWIST` | rep | trunk twist | `FRONT` | beginner | — |
| `JUMPING_JACK` | rep | shoulder | `FRONT` | beginner | — |
| `HIGH_KNEES` | rep | knee | `LEFT_SIDE` | beginner | — |
| `PLANK_SHOULDER_TAP` | rep | elbow | `LEFT_SIDE` | beginner | mat (optional) |

The catalogue is the single source of the metadata of an exercise: the
difficulty, the equipment, the muscle groups and their contribution, the
families, and the dictionary keys of the name and the description.
`MUSCLE_CONTRIBUTIONS` of the load and `SESSION_EXERCISES.families` of the
plan engine are read from it. The dumbbells can be two bottles of water; the
description says so.

The eight exercises added with the catalogue carry a posture gate
(`legElevationRange`): outside of the posture nothing is counted, and once
back inside the tracker waits for the start position. Without it the user
lying down for a glute bridge would complete a repetition.

**Deviation.** `EXERCISE_CANDIDATES` of the recommendation service still
lists the first six exercises only, so the number of recommendations a
session writes is unchanged.

**Recalibration of `PLANK` and `PUSH_UP` (`plank-v2`, `push-up-v2`).** The
first versions read `torsoLean`, the tilt of the trunk from the vertical. A
straight plank filmed from the side is about 90° from the vertical, so:

- `plank-v1` never held a real plank, and held one while the user stood
  still (an upright trunk has no tilt);
- `push-up-v1` could not tell a straight body from a sagging one, and
  counted the elbows bending while the user stood.

Both now read `bodyLineDeviation`: `180 − angle(shoulder, hip, ankle)`,
positive when the hips sag below the line shoulder → ankle. A plank holds
while `|bodyLineDeviation| ≤ 20°`, and both `plank_hip_sagging` and
`push_up_sagging_hip` fire above 12° of sag. Both carry the posture gate of
a floor exercise, and leaving the posture ends a hold. Sessions stored with
the `-v1` profiles were measured with the old calibration.

The camera a movement is tracked from is part of the profile of the exercise.
The mobile app warns the user when the camera faces the wrong way, through
`cameraFacingWarning` of `@aivo/coach-content`.

### 2.3 The eight exercises of the second phase

The second phase fills the patterns the catalogue did not have: `CARRY`,
`ROTATION` and `CARDIO`. The plan is
`docs/plans/2026-11-20-exercise-seed-and-engine-formulas.md`.

**The cadence.** `ExerciseProfile` carries a `cadence` flag:

- `SLOW` is the default: the tempo feedback applies and the smoothing is
  heavy, because a slow movement needs a stable measurement.
- `FAST` turns the tempo feedback off, because for `JUMPING_JACK` and
  `HIGH_KNEES` the tempo *is* the exercise, and it lightens the smoothing to
  `FAST_SMOOTHING_ALPHA` (`0.65`), because a fast movement needs a responsive
  tracker. Without it, the heavy smoothing of a slow movement swallowed the
  whole repetition.

**The cardio family.** `MuscleFamily` carries `CARDIO` next to `LOWER_BODY`,
`UPPER_BODY` and `CORE`, and the new `cardio` muscle group is mapped to it.
`JUMPING_JACK` and `HIGH_KNEES` are filed under `CARDIO`, so the recovery
tracks them apart from a strength movement.

**The trunk twist.** A front camera cannot measure the rotation of the trunk
directly: the rotation is about the vertical axis, so the joint angles of the
limbs do not see it. The twist is read from the **foreshortening** of the
shoulders instead: a trunk that turns away from the camera shrinks the width
of the shoulders while the width of the hips stays the same, so the twist is
the arc cosine of the ratio of the two widths:

\[
\text{twist} = \arccos\left(\frac{\text{shoulderWidth}}{\text{hipWidth}}\right)
\]

The measure is scale-invariant: it does not depend on the distance of the user
from the camera. A body seen from the side has no width and is never twisted.

**The calibration of the eight profiles.** Each profile carries the start and
the bottom angle of its measurement, so the tracker knows what a repetition
is:

| Exercise | Measurement | Start | Bottom |
| --- | --- | --- | --- |
| `TRICEP_DIP` | elbow (min) | 175° | 95° |
| `INVERTED_ROW` | elbow (min) | 180° | 90° |
| `SINGLE_LEG_GLUTE_BRIDGE` | hip (min) | 130° | 160° |
| `FARMER_CARRY` | trunk (hold) | 90° ± 12° | — |
| `TORSO_TWIST` | trunk twist | 5° | 40° |
| `JUMPING_JACK` | shoulder (max) | 10° | 95° |
| `HIGH_KNEES` | knee (min) | 178° | 145° |
| `PLANK_SHOULDER_TAP` | elbow (min) | 175° | 60° |

**The hold of the farmer carry.** A carry is a hold, and the tracker arms a
hold only when the user is *outside* of the tolerance: it must see the trunk
bend to pick the weights up before it sees the carry begin. The fixture
therefore starts bent down and ends bent down.

### 2.4 The reachability of the exercises (2026-11-20)

The eight exercises of the second phase were tracked by the camera and
prescribed by **no template at all**. A user could open the exercise picker,
pick `TORSO_TWIST` and be told how to do it, and the plan of the week never
asked for it: only `INVERTED_ROW` was ever prescribed, and only as the
fallback that replaced the dumbbell pull of a user who owns no dumbbells.

The program library now prescribes every exercise of the catalogue. The
templates of `packages/coach-content/src/programs.ts` place the eight
exercises where their pattern belongs:

| Exercise | Pattern | Where it is prescribed |
| --- | --- | --- |
| `JUMPING_JACK` | `CARDIO` | `template-conditioning`, Conditioning A |
| `HIGH_KNEES` | `CARDIO` | `template-conditioning`, Conditioning B |
| `TORSO_TWIST` | `ROTATION` | `template-conditioning`, Conditioning C and `template-mobility`, Mobility B |
| `FARMER_CARRY` | `CARRY` | `template-full-body`, Full body B; `template-upper-lower`, Lower B; `template-ppl`, Pull A |
| `TRICEP_DIP` | `PUSH` | `template-full-body`, Full body A; `template-upper-lower`, Upper A; `template-ppl`, Push A and Push B |
| `INVERTED_ROW` | `PULL` | `template-upper-lower`, Upper B; `template-ppl`, Pull A and Pull B |
| `SINGLE_LEG_GLUTE_BRIDGE` | `BRIDGE` | `template-full-body`, Full body C; `template-upper-lower`, Lower A; `template-ppl`, Legs A |
| `PLANK_SHOULDER_TAP` | `CORE` | `template-mobility`, Mobility A |

**The rule of a day holds.** A day never trains the same main muscle twice,
so the placement follows the main muscle of the catalogue: `TORSO_TWIST`
(`core`) never shares a day with `PLANK`, `SIT_UP` or
`PLANK_SHOULDER_TAP`, and `SINGLE_LEG_GLUTE_BRIDGE` (`glutes`) never shares a
day with `GLUTE_BRIDGE`. The test of the library proves both rules for every
day of every template.

**A full gym is a superset.** `canPerform` of
`packages/analytics/src/program.ts` treats `FULL_GYM` as covering every
equipment the catalogue asks for. Before the change a member of a gym could
not perform `BICEP_CURL`, `SHOULDER_PRESS` or `LATERAL_RAISE`, because the
check compared the equipment of the user with the equipment of the exercise
one by one and a gym is not a pair of dumbbells. The engine now answers
`true` for a dumbbell exercise when the user owns a full gym, and `false`
when the user owns nothing.

**The proof.** `packages/analytics/src/program.test.ts` crosses the four
axes the engine reads — the goal, the experience, the number of days and the
equipment — and proves that every exercise of the catalogue is reachable,
that no exercise ever escapes the equipment of the user, that a user without
dumbbells is never prescribed a dumbbell exercise, that a member of a gym
is prescribed one, and that every template still builds a valid program and
a valid session under every equipment.

The migration `0022_aivo_common_data.sql` creates the table of the templates
and the seed of AIVO, under `packages/seed/sql`, carries the rows. The seed is
generated by `scripts/generate-seed-data.mjs` and never written by hand; the
check `scripts/ci/check-seed-data.mjs` re-runs the generator and fails when
the packages and the seed disagree.

### 2.5 The form rules

The rules that are implemented, one per failure mode the specification names:

| Rule | Failure |
| --- | --- |
| `squat_knee_alignment` | The knee travels inside the line of the foot. |
| `squat_excessive_lean` | The torso leans too far forward. |
| `squat_heel_lift` | The heel leaves the floor. |
| `squat_incomplete_lockout` | The hip does not reach the extension. |
| `push_up_sagging_hip` | The hip sags during the push-up. |
| `plank_hip_sagging` | The hip sags during the plank. |
| `lunge_knee_alignment` | The front knee travels inside the line of the foot. |
| `shoulder_press_asymmetry` | One shoulder rises faster than the other. |
| `bicep_curl_swinging` | The elbow leaves the body during the curl. |
| `glute_bridge_uneven_hips` | One hip lifts higher than the other. |
| `hip_hinge_squatting` | The knees bend instead of the hips. |
| `calf_raise_uneven` | One heel rises more than the other. |
| `calf_raise_bent_knees` | The knees bend to fake the height. |
| `wall_sit_too_high` | The hips slide up the wall. |
| `wall_sit_leaning_forward` | The back leaves the wall. |
| `sit_up_straight_legs` | The legs straighten during the sit-up. |
| `superman_too_high` | The chest lifts far enough to strain the lower back. |
| `knee_push_up_hip_bend` | The body bends at the hips. |
| `lateral_raise_too_high` | The arms go above the shoulders. |
| `lateral_raise_asymmetry` | One arm lags behind the other. |
| `tricep_dip_leaning_forward` | The trunk leans forward during the dip. |
| `inverted_row_asymmetry` | One arm pulls faster than the other. |
| `single_leg_glute_bridge_uneven_hips` | The hips are not level during the bridge. |
| `farmer_carry_leaning` | The trunk leans during the carry. |
| `torso_twist_asymmetry` | The two sides are not turned the same way. |
| `jumping_jack_asymmetry` | The two arms do not open the same way. |
| `high_knees_leaning_back` | The trunk leans back while the knees run. |
| `plank_shoulder_tap_hip_sagging` | The hip sags while the shoulder is tapped. |

---

## 3. The server

### 3.1 The endpoints

```http
POST /coach/workout-sessions
GET  /coach/workout-sessions
GET  /coach/workout-sessions/:sessionId
GET  /coach/body-state
GET  /coach/recommendations
GET  /coach/exercises/:exerciseId/guide
POST /coach/chat
GET  /coach/chat/conversations
GET  /coach/chat/conversations/:conversationId
```

The mobile app measures the session and uploads the metrics. It never
calculates a body state and never decides which exercise the user should do
next: the server owns those decisions.

### 3.2 The body state

`apps/api/src/features/health/health-snapshot.service.ts` reads the sessions of
the user and answers with the state of the body. The state is calculated by
`estimateRecovery` and `calculateSessionLoad` of `@aivo/coach-content`, which
are pure functions, and it is written into the materialized snapshot that
every reader of the product shares.

The body state is **not** stored twice. It is derived from the sessions that
are already stored.

> **Note.** The explanation of the state is a copy descriptor, like every
> other sentence of the product: `bodyState.message` names one of the five
> sentences of `engineCopy.bodyState.*`, and the client writes the words in
> the language of the reader with `copyText`. The engine decides which
> sentence applies, in `bodyStateMessage` of `@aivo/analytics`.

#### The lifecycle of the snapshot

The snapshot is materialized on the events of the user: `MEAL_LOGGED`,
`WORKOUT_COMPLETED`, `BODY_MEASURED` and `ONBOARDING_COMPLETED`. A user
whose data predates the migration that introduced the snapshot has rows that
no event ever rewrote, so the read repairs the state on the spot:

```text
GET /coach/body-state
  └── HealthSnapshotService.ensureLatest(userId)
        ├── findLatestSnapshot(userId)
        ├── listSessions(userId)        ← newest session first
        └── recompute(...)              ← only when the state is older
```

The repair runs **only** when the state is older than the last session of the
user. A user who never trained gets no row, and a user whose state is already
current never pays for a recomputation. A failure of the repair answers
`null`: a screen that shows no state is better than a screen that shows an
error.

> **Note.** `coachRepository.listSessions` returns the sessions from the
> newest to the oldest, so the **first** element is the latest session. The
> recovery estimate and the load of the muscle groups are measured from it,
> and `hoursSinceLastSession` is the real number of hours since that
> session. Without it the recovery estimate would always report the input as
> missing and would never lower the readiness of a user who trained a few
> hours ago.

### 3.3 The recommendations

`apps/api/src/features/coach/recommendation.service.ts` answers with the
recommendations of the user: the next exercise, the recovery and the meals.

The recommendation needs a plan. When the user has no plan yet, the
endpoint answers with the empty recommendation set instead of guessing.

**The moment of a recommendation.** The recommendations are produced right
after the training is stored. `POST /coach/workout-sessions` calls
`recomputeQuietly` on the health snapshot of the user and then
`generateQuietly` of the recommendation service, because the recommendations
reason about the state the session just changed: a session of heavy squats
lowers the readiness of the next day, and the recommendations have to say so.

`generateQuietly` never fails the event. The training happened either way, so
a recommendation that cannot be produced is a missing suggestion and not a
failed upload. The same rule holds for the health snapshot.

**The read of the latest recommendation.** `getLatest` reads the stored rows
of the latest workout session of the user first, and only falls back to the
on-the-fly calculation of the snapshot when no row exists yet. A session that
was uploaded before this change therefore still gets a recommendation, and a
session that was uploaded after it gets the exact one the engine produced at
that moment.

> **Note.** `COACH_NO_PLAN` is declared in `coach.errors.ts` but is never
> thrown yet. The service answers with an empty list. The error code is
> reserved for the phase that makes the absence of a plan an explicit answer.

> **Note.** A recommendation carries a copy descriptor and never a sentence:
> `title` and `reason` name the sentence in the dictionary of the app, and
> the client writes the words in the language of the reader. The descriptor
> of an exercise is the key of its name (`coach.exercise.SQUAT.name`), the
> reason of an exercise is one of the four sentences of
> `engineCopy.coach.reason.*`, and the reasons of the recovery, of the
> protein and of the calories are `engineCopy.coach.recovery.*`,
> `engineCopy.coach.protein.*` and `engineCopy.coach.calorie.*`.
>
> The copy is stored with the row, in the `copy` column of
> `coach_recommendation`. A row of an older release holds a raw sentence and
> no copy: it is normalised on the read, exactly like a weekly report of an
> older release, and the sentence is kept as it is through
> `engineCopy.coach.legacy`.

### 3.4 The AI

The model only rewrites the wording. It never produces a number.

| Variable | Purpose |
| -------- | ------- |
| `COACH_CONFIDENCE_THRESHOLD` | The confidence below which the coach asks the user for a review. |

The model is not named here. The coach asks the router for the `COACH` tier of
the `SIMPLE_ANSWER` task, and the router resolves the cheapest model that
satisfies the policy. The identifiers live in
`apps/api/src/features/ai/ai-models.config.ts` and the manual override in the
`AI_MODEL_CHEAP_TEXT_<N>` bindings.

The AI provider is optional. When the `AI` binding is absent, the routes are
still served and the deterministic wording is used.

---

## 4. The recording

The session is recorded on the device and the file is stored in the file
system of the app.

| File | Responsibility |
| ---- | -------------- |
| `apps/mobile/src/features/coach/tracking/recording.ts` | The recording of the session. |
| `apps/mobile/src/features/coach/tracking/recording-file-system.ts` | The persistence of the file. |
| `apps/mobile/src/features/coach/tracking/recorded-video.ts` | The playback of the file. |

The recording is a local concern. The API receives the metrics of the
session, never the video.

---

## 4.1 The forest style of the chat (2026-11-23)

The chat and the analysis are the two peer views of the "Trợ lý AI"
destination. Both were restyled with the deep forest palette of the Stitch
design, the same tokens the home screen and the plan screen already use.

The header of the destination is `AssistantHeader`
(`apps/mobile/src/features/coach/assistant/components/assistant-header.tsx`).
It replaces `CoachSegments`, holds the two tabs of the assistant — the chat
and the analysis — with the forest palette, and the avatar of the profile. The
old `coach-segments.tsx` is deleted.

The chat screen (`apps/mobile/src/features/coach/screens/coach-chat-screen.tsx`)
shows the canvas of the forest, the input box on `surfaceHigh` with the icon of
the psychology, the circular send button on `brandSurface`, the history of the
conversations and the chips of the suggested questions.

The sample questions carry an icon and the tag "Đề xuất". The list of the
questions lives in the shared package `packages/coach-content/src/chat-samples.ts`,
so the Web app and the Mobile app offer the same questions. The icon is not
shared: the name of an icon belongs to the icon set of the client, so the
Mobile app maps the subject of the question onto an Ionicons name
(`apps/mobile/src/features/coach/sample-icons.ts`) and the Web app maps it
onto a Lucide icon (`apps/web/src/features/coach/chat-samples.tsx`).

### The moment of a conversation

A row of the history shows when the conversation happened. The row never shows
a raw timestamp: `relativeTimeKey` of `@aivo/i18n`
(`packages/i18n/src/relative-time.ts`) names the distance between the moment
and now, and the client writes the words from the dictionary
(`common.time.*`).

The helper is pure and reads no clock of its own: the caller decides which
moment is "now", so the same moment always renders the same sentence.

### The theme of the assistant

| File | Role |
| ---- | ---- |
| `apps/mobile/src/features/coach/assistant/theme.ts` | `useAssistantColors`, the forest palette of the assistant. |
| `apps/mobile/src/features/coach/assistant/scale.ts` | `AssistantRadius`, `AssistantSpacing`, the geometry of the assistant. |

The palette and the geometry are the ones of the home screen, so the three
destinations of the app share one look. See
[the forest style of the assistant](../analysis/implementation.md#44-the-forest-style-of-the-assistant-2026-11-23).

---

## 4.2 The workspace of the Web client (2026-11-24)

The Web client had a single Coach screen, a dashboard. The Stitch design of
the project `htdung-aivo` (`15267765262943648802`) splits the destination
into three views, and the Web app follows it: the destination is now a
workspace of three tabs.

| View | Route | Screen |
| ---- | ----- | ------ |
| Tổng quan & gợi ý hôm nay | `/coach` | `coach-overview-screen.tsx` |
| Hướng dẫn setup góc quay | `/coach/guide` | `coach-guide-screen.tsx` |
| Nhật ký & lịch sử buổi tập | `/coach/history` | `coach-history-screen.tsx` |

`coach-workspace.tsx` is the shell of the three views: the header, the title
and the description are shared, so the three screens differ only by their
content. `coach-tabs.tsx` is the bar of the views. Every tab is a `Link`, so
the view is an address: a reload, a bookmark and the back button land on the
same view, and the active tab is marked by `aria-current="page"` and never by
the colour alone.

### The data of the three views

The three views read the same three endpoints of the server, and they never
calculate a metric of their own.

| View | Endpoints |
| ---- | --------- |
| Overview | `GET /coach/body-state`, `GET /coach/workout-sessions`, `GET /coach/recommendations` |
| Guide | none: the guide reads the catalogue of `@aivo/coach-content` |
| History | `GET /coach/workout-sessions` |

The metrics that the overview and the history show are computed by the pure
helpers of `@aivo/coach-content`, never inside a component:

| Helper | Computes |
| ------ | -------- |
| `bodyStateView` | The share of the readiness, and the four tiles of the state, as shares between 0 and 1. The fatigue is inverted, so every tile is a state the user can improve. |
| `sessionTotals` | The totals of the sessions: the number of the sessions, the total duration, the total repetitions and the rate of the repetitions that were valid. |
| `sessionsByExercise` | The number of the sessions of every exercise, the most trained first. |
| `sessionQualityTrend` | The rate of the valid repetitions of every session, in the order of the sessions, for the trend chart. |
| `cameraSetupOf` | The facing of the camera, the preferred view, the supported views and the steps of the setup of an exercise. |

### The design draws only what the data supports

The Stitch design carried sensors AIVO does not have: a heart rate in beats
per minute, a heart rate variability, a sleep score, a Garmin strap and an
active stream of an Apple Watch at 100 Hz, a calibrated distance of the
camera in metres and a height in centimetres, and a count of detected
keypoints.

AIVO has no source for any of them, so the screens show none of them. What
they show is real:

| The design showed | The screen shows |
| ----------------- | --------------- |
| The heart rate, the HRV and the sleep score | The readiness score, the recovery score, the fatigue score, the quality of the movement and the confidence of the state, all computed by the engine. |
| The active stream of the wearable | The recent sessions of the user, with the number of the repetitions and the number of them that were valid. |
| The calories and the protein of the day | The calories and the protein that are left, which the engine reads from the meals of the user. |
| The distance and the height of the camera | The facing of the camera, the preferred view, the supported views and the four steps of the setup. |
| The percent of the detected keypoints | The rules of the form of the exercise, with the cues of the start and of the bottom and the mistakes the coach corrects. |

The rule comes from `docs/features/dashboard/implementation.md` §5.10: the
design draws only what the data supports. A number AIVO cannot compute is
shown as missing, never as a zero.

### The files

| File | Responsibility |
| ---- | -------------- |
| `apps/web/src/features/coach/coach-workspace.tsx` | The shell of the three views. |
| `apps/web/src/features/coach/coach-tabs.tsx` | The bar of the three views, and `coachViewOf` that reads the active view from the address. |
| `apps/web/src/features/coach/coach-overview-screen.tsx` | The overview: the state of the body, the suggestions and the recent sessions. |
| `apps/web/src/features/coach/coach-guide-screen.tsx` | The guide of the camera and the form of the exercise. |
| `apps/web/src/features/coach/coach-history-screen.tsx` | The log of the sessions, the totals and the trend of the quality. |
| `apps/web/app/(app)/coach/page.tsx` | The route of the overview. |
| `apps/web/app/(app)/coach/guide/page.tsx` | The route of the guide. |
| `apps/web/app/(app)/coach/history/page.tsx` | The route of the log. |

The old `coach-dashboard.tsx` and `session-history-screen.tsx` are deleted:
their content lives in the overview and in the log now.

---

## 4.3 The guide of an exercise (2026-11-27)

### What was built

The guide of an exercise tells the user which muscles the exercise trains
and how the movement is done, phase by phase. The guide is an asset of the
product: the same guide is shown to every user, so it carries no owner and
it needs no session to be read.

The guide joins three sources in one place:

- the picture of the anatomy lives in **R2**, in the bucket
  `aivo-exercise-images`, under the key `exercises/squat/anatomy.webp`. The
  bucket has a public domain, `media.aivo.website`, because the picture is
  the same for every user;
- the text of the phases and of the camera setup lives in **D1**, in the
  table `catalog_exercise_guide`. The text is copy, so it is stored the way
  every other sentence of the product is stored: as the key of the
  dictionary and the numbers it is based on;
- the **shares** of the muscles are calculated by the deterministic engine,
  in `exerciseTargetMuscles` of `@aivo/analytics`, from the weights of the
  catalogue of the exercises. The client never computes them, and a model
  never produces them.

### The endpoint

```http
GET /coach/exercises/:exerciseId/guide
```

The answer is the guide, never a sentence of it:

```json
{
  "guide": {
    "exerciseId": "SQUAT",
    "anatomy": {
      "url": "https://media.aivo.website/exercises/squat/anatomy.webp",
      "mediaType": "image/webp",
      "width": 1376,
      "height": 768
    },
    "targetMuscles": [
      { "muscleGroup": "quadriceps", "share": 0.4167 },
      { "muscleGroup": "glutes", "share": 0.375 },
      { "muscleGroup": "hamstrings", "share": 0.2083 }
    ],
    "phases": [
      {
        "id": "start",
        "title": { "key": "coach.guide.phase.start.title" },
        "body": { "key": "coach.guide.phase.start.body" },
        "tag": { "key": "coach.guide.phase.start.tag" }
      }
    ],
    "mistakes": [
      {
        "id": "squat_excessive_lean",
        "title": { "key": "coach.guide.squat_excessive_lean" },
        "body": { "key": "coach.guide.mistake.squat_excessive_lean.body" }
      }
    ],
    "camera": {
      "angle": { "key": "stitch.coach.guide.view.leftSide" },
      "body": { "key": "coach.guide.camera.side" }
    },
    "cameraAngle": "LEFT_SIDE"
  }
}
```

The shares of the muscles always add up to one hundred percent: the share
of a muscle is its weight divided by the weight of the muscles that carry
the movement, so the list the user reads is the whole headline of the
exercise.

The mistakes are the rules of the exercise, so the guide warns about
exactly what the coach corrects. The body of a mistake says what the
mistake costs, so the reader knows why it matters and not only what it is.

### The design of the guide (2026-11-27)

The screen was rebuilt on the design of the Stitch project `htdung-aivo`,
screen `AIVO - Hướng dẫn tập & Đặt camera Squat (Tối ưu)`.

The screen carries its own field, the deep forest of the design, so it
does not read the navy canvas of the product. The palette lives in
`packages/theme/src/guide-colors.ts`, so the Web app and the Mobile app
read the same values.

The screen shows, in this order:

1. the title of the guide, the name of the exercise and the badge of the
   camera the exercise is calibrated with;
2. the switch between the camera and the technique;
3. the picture of the anatomy and the shares of the muscles;
4. the phases of the movement, each one with its tag;
5. the mistakes the coach corrects;
6. the banner of the voice of the coach;
7. the action that starts the session.

The emphasis of a sentence travels in the copy itself, between two
asterisks, and `copyTextParts` of `@aivo/i18n` splits a sentence into its
parts. The client never has to know which words are the important ones, and
the emphasis of the Web app and of the Mobile app can never drift apart.

### The files

| File | Responsibility |
| ---- | -------------- |
| `apps/api/migrations/0025_aivo_exercise_guide.sql` | The table of the guides. |
| `packages/seed/sql/0025_aivo_exercise_guide.sql` | The row of the squat, written by the seed of AIVO. |
| `apps/api/src/db/repositories/catalog.repository.ts` | The read of the guide of one exercise and of several exercises. |
| `apps/api/src/features/coach/exercise-guide.service.ts` | The join of the picture, of the muscles and of the text. |
| `packages/analytics/src/exercise-guide.ts` | The shares of the muscles, calculated from the catalogue. |
| `packages/types/src/exercise-guide.ts` | The contracts of the guide. |
| `apps/mobile/src/features/coach/hooks/use-exercise-guide.ts` | The read of the guide of the server. |
| `apps/mobile/src/features/coach/components/exercise-anatomy-card.tsx` | The picture of the anatomy and the muscles. |
| `apps/mobile/src/features/coach/components/exercise-phases-card.tsx` | The phases of the movement and the summary of the camera. |
| `apps/mobile/src/features/coach/components/exercise-guide-card.tsx` | The setup of the camera, the mistakes and the banner of the voice. |
| `apps/mobile/src/features/coach/guide-theme.ts` | The bridge between the palette of the guide and the theme of the device. |
| `apps/mobile/src/features/coach/screens/exercise-guide-screen.tsx` | The screen of the guide, built on the design of the Stitch project. |
| `packages/theme/src/guide-colors.ts` | The palette of the guide: the forest field of the design. |
| `packages/i18n/src/dictionaries/coach-guide.ts` | The copy of the guide: the camera, the tags of the phases and the body of the mistakes. |
| `packages/i18n/src/copy-parts.ts` | The split of a sentence into its parts, so the emphasis travels in the copy. |

### The deviations from the design

| The design | The implementation |
| ---------- | ------------------ |
| The picture of the anatomy is hosted by the design platform. | The picture lives in R2, in the bucket of the exercises of the product, and the public address of the bucket is stored in D1. A design platform is not a storage of the product. |
| The shares of the muscles are written in the design (70 %, 20 %, 10 %). | The shares are calculated by the deterministic engine from the catalogue of the exercises, so they are the same on every client and they never contradict the load of the body state. The design numbers are an illustration, not a measurement. |
| The summary of the camera names a distance of 1,5 m and an angle of 90°. | The summary names the angle the exercise is calibrated with, and the angle comes from the profile of the exercise. AIVO has no calibrated distance, so the guide never claims one. |
| The mistakes of the design are written one by one, each one with its explanation. | The mistakes are the rules of the exercise, so the guide warns about exactly what the coach corrects. A rule added to the profile shows up in the guide without anyone touching the guide. |
| The tag of a phase is written in the design (Góc hông 180°, Độ sâu ≤ 90°). | The tag is stored next to the phase, as the key of a sentence, so it travels with the phase and the client never writes a number the server does not send. |

---

## 5. The deviations from the specification

| Section | Deviation |
| ------- | --------- |
| The header of the specification | The specification says `Status: Draft`. The realtime loop and the server endpoints are implemented, so the status is now `Implemented (Phase 1 / MVP)`. |
| Section 11, the storage | The specification says `Cloudflare D1 + R2`. The implementation uses D1 for the sessions and stores the recording on the device of the user. There is no R2 binding. |
| Section 11, the async processing | The specification says `Cloudflare Queues`. The implementation is synchronous. There is no Queue binding. |
| Section 26, the sync API | The specification writes `POST /api/coach/workouts/sessions`. The API of AIVO mounts every feature at the root, so the endpoint is `POST /coach/workout-sessions`. |
| Section 45, the MVP exercises | The six exercises of `ExerciseId` are implemented, with the camera each one is tracked from. |
| The catalogue of 2026-11-19 | The plan named `TRICEP_DIP` as out of scope, because a dip needs a chair. It is implemented with the chair as an **optional** equipment: the exercise is bodyweight, the chair only makes it possible. The plan of 2026-11-20 supersedes that decision. |
| The per-side measurement (2026-11-20) | The plan named `liftedArmAngle` as the feature of `PLANK_SHOULDER_TAP`. The implementation measures the **elbow** of the folded arm instead, because the elbow is the joint the exercise actually bends, and the shoulder angle of a tap depends on the position of the camera. |
| The twist of the trunk (2026-11-20) | The plan named the trunk as the measurement of `TORSO_TWIST`. A front camera cannot measure a rotation about the vertical axis with a joint angle, so the implementation measures the **twist** of the trunk, derived from the foreshortening of the shoulders. |
| The full gym (2026-11-20) | The plan left the equipment of the user as a list to compare item by item. The implementation treats `FULL_GYM` as a **superset**: a gym holds the dumbbells, the bands and the cardio machines, so a member of a gym can perform every exercise of the catalogue. §2.4. |
| The AI explanation of a session (2026-11-18) | Removed by decision of the product owner. The recommendations and their reasons come from the rules of `recommendation.service.ts`; no model is called, and `aiUnavailable` is always `false`. The `COACH.SIMPLE_ANSWER` policy is removed. |
| The chat (2026-11-18) | Three questions a day on every plan (`AI_COACH`, `DAILY`). The context reads only the topics of the question (`chatTopics`: food, training, body; all three when none matches), and the answer comes first, then one step with the numbers of the user, in at most four short sentences. The quota is reserved before any read, and given back when the model answers nothing. |

---

## 6. The tests

| Suite | Covers |
| ----- | ------ |
| `packages/coach-content/src/*.test.ts` | The geometry, the smoothing, the features, the tracker, the feedback arbitration, the load, the recovery, the quality and the camera facing. |
| `packages/coach-content/src/programs.test.ts` | The rules of a day of a template, and that every exercise of the catalogue is prescribed. |
| `packages/analysis-content/src/*.test.ts` | The dimensions of the analysis, the view model of a dimension and the report of the overview. |
| `apps/mobile/src/features/analysis/analysis-screen.test.ts` | The boundary between the screen and the report: the screen reads the report and calculates no metric of its own. |
| `packages/i18n/src/relative-time.test.ts` | The distance between a moment and now, in both languages. |
| `packages/analytics/src/program.test.ts` | The selection of a template, the equipment of the user, and the reachability of every exercise across the goal, the experience, the number of days and the equipment. |
| `apps/mobile/src/features/coach/tracking/*.test.ts` | The pose engine, the feedback speaker, the recording and the voice preferences. |
| `apps/mobile/src/features/coach/components/*.test.ts` | The camera switch and the detector overlay. |
| `apps/mobile/src/features/coach/storage/*.test.ts` | The local session store. |
| `apps/api/src/features/coach/*.test.ts` | The routes, the AI provider and the services. |
| `packages/analytics/src/exercise-guide.test.ts` | The shares of the muscles: they add up to one, the main muscle comes first and the list holds at most three muscles. |
| `apps/api/src/features/health/*.test.ts` | The lifecycle of the snapshot, the read-repair and the state of the body. |
| `packages/analytics/src/body-state.test.ts` | The sentence that every readiness category names. |
| `apps/web/e2e/coach.spec.ts` | The three views of the coach workspace of the web client: the state of the body, the suggestions, the recent sessions, the guide of the camera, the log of the sessions and the navigation between the views. |
