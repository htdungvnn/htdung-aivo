# AI Coach — Implementation Notes

> Feature: AI Coach + Offline Workout Tracking
> Specification: [`docs/features/coach-ai.md`](./coach-ai.md)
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
| Web | `apps/web/src/features/coach/*` | The coach dashboard and the history of the sessions. |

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

Six exercises are supported. They are declared in
`packages/types/src/coach.ts` as the `ExerciseId` type and configured in
`packages/coach-content/src/exercises.ts`.

| Exercise | Camera |
| --- | --- |
| `SQUAT` | `LEFT_SIDE` |
| `PUSH_UP` | `LEFT_SIDE` |
| `BICEP_CURL` | `FRONT` |
| `LUNGE` | `LEFT_SIDE` |
| `SHOULDER_PRESS` | `FRONT` |
| `PLANK` | `LEFT_SIDE` |

The camera a movement is tracked from is part of the profile of the exercise.
The mobile app warns the user when the camera faces the wrong way, through
`cameraFacingWarning` of `@aivo/coach-content`.

### 2.3 The form rules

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

---

## 3. The server

### 3.1 The endpoints

```http
POST /coach/workout-sessions
GET  /coach/workout-sessions
GET  /coach/workout-sessions/:sessionId
GET  /coach/body-state
GET  /coach/recommendations
POST /coach/chat
GET  /coach/chat/conversations
GET  /coach/chat/conversations/:conversationId
```

The mobile app measures the session and uploads the metrics. It never
calculates a body state and never decides which exercise the user should do
next: the server owns those decisions.

### 3.2 The body state

`apps/api/src/features/coach/body-state.service.ts` reads the sessions of the
user and answers with the state of the body. The state is calculated by
`estimateRecovery` and `calculateSessionLoad` of `@aivo/coach-content`, which
are pure functions.

The body state is **not** stored twice. It is derived from the sessions that
are already stored.

### 3.3 The recommendations

`apps/api/src/features/coach/recommendation.service.ts` answers with the
recommendations of the user: the next exercise, the recovery and the meals.

The recommendation needs a plan. When the user has no plan yet, the
endpoint answers with the empty recommendation set instead of guessing.

> **Note.** `COACH_NO_PLAN` is declared in `coach.errors.ts` but is never
> thrown yet. The service answers with an empty list. The error code is
> reserved for the phase that makes the absence of a plan an explicit answer.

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

## 5. The deviations from the specification

| Section | Deviation |
| ------- | --------- |
| The header of the specification | The specification says `Status: Draft`. The realtime loop and the server endpoints are implemented, so the status is now `Implemented (Phase 1 / MVP)`. |
| Section 11, the storage | The specification says `Cloudflare D1 + R2`. The implementation uses D1 for the sessions and stores the recording on the device of the user. There is no R2 binding. |
| Section 11, the async processing | The specification says `Cloudflare Queues`. The implementation is synchronous. There is no Queue binding. |
| Section 26, the sync API | The specification writes `POST /api/coach/workouts/sessions`. The API of AIVO mounts every feature at the root, so the endpoint is `POST /coach/workout-sessions`. |
| Section 45, the MVP exercises | The six exercises of `ExerciseId` are implemented, with the camera each one is tracked from. |
| The AI explanation of a session (2026-11-18) | Removed by decision of the product owner. The recommendations and their reasons come from the rules of `recommendation.service.ts`; no model is called, and `aiUnavailable` is always `false`. The `COACH.SIMPLE_ANSWER` policy is removed. |
| The chat (2026-11-18) | Three questions a day on every plan (`AI_COACH`, `DAILY`). The context reads only the topics of the question (`chatTopics`: food, training, body; all three when none matches), and the answer comes first, then one step with the numbers of the user, in at most four short sentences. The quota is reserved before any read, and given back when the model answers nothing. |

---

## 6. The tests

| Suite | Covers |
| ----- | ------ |
| `packages/coach-content/src/*.test.ts` | The geometry, the smoothing, the features, the tracker, the feedback arbitration, the load, the recovery, the quality and the camera facing. |
| `apps/mobile/src/features/coach/tracking/*.test.ts` | The pose engine, the feedback speaker, the recording and the voice preferences. |
| `apps/mobile/src/features/coach/components/*.test.ts` | The camera switch and the detector overlay. |
| `apps/mobile/src/features/coach/storage/*.test.ts` | The local session store. |
| `apps/api/src/features/coach/*.test.ts` | The routes, the AI provider and the services. |
| `apps/web/e2e/coach.spec.ts` | The coach dashboard of the web client. |
