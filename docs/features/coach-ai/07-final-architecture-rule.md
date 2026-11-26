> [AIVO — AI Coach Feature Design](README.md) · Part 7 of 7 · [← Previous](06-workout-completion-flow.md)

# 60. Final Architecture Rule

```text
During Workout:

MediaPipe
+
Offline Formula Engine
+
Exercise State Machine
+
Rule-Based Corrections
+
Text-to-Speech
```

```text
After Workout:

Raw and Derived Session Data
+
Deterministic Body State
+
Nutrition State
+
Training History
+
Cloudflare Workers AI
```

Result:

```text
Realtime Correction
+
Post-Workout Analysis
+
Meal Recommendation
+
Next Exercise Recommendation
+
Recovery Recommendation
```

AI is used for personalized reasoning and recommendations.

AI is NOT used for frame-by-frame movement detection.

---

# 61. Implementation Notes

This section records how the feature was built, so the next change starts from
what exists and not from what was imagined.

## 61.1 What Was Built

### Shared packages

| Package | What it holds |
| --- | --- |
| `packages/coach-content` | The exercise profiles, the joint angle formulas, the pose smoothing, the state machines, the feedback rules, the message copy and the load model. Pure TypeScript, no device and no server. |
| `packages/types` | The shared contracts: `BodyState`, `CoachRecommendation`, `WorkoutSession`, the readiness categories and the recommendation types. |
| `packages/validation` | The Zod schemas of the upload and of the responses. |
| `packages/i18n` | The bilingual copy of the coach screens, the settings and the navigation. |

### Realtime coach (on device)

| File | Responsibility |
| --- | --- |
| `apps/mobile/src/features/coach/tracking/engine.ts` | The contract of the pose engine: `start`, `stop`, `publish`, `status`. |
| `apps/mobile/src/features/coach/tracking/pose.engine.ts` | The engine that publishes the landmarks of the body to the tracker. |
| `apps/mobile/src/features/coach/tracking/pose-camera.tsx` | The native MediaPipe camera, which detects the pose on the device and asks for the camera permission. |
| `apps/mobile/src/features/coach/tracking/feedback-speaker.ts` | The text to speech of the coach, with the haptic fallback. |
| `apps/mobile/src/features/coach/tracking/voice-preferences.ts` | The preferences of the voice, free of any native import. |
| `apps/mobile/src/features/coach/voice-provider.tsx` | The provider that shares the preferences with the screens. |
| `apps/mobile/src/features/coach/hooks/use-workout.ts` | The live session: it owns the tracker, the speaker and the metrics. |
| `apps/mobile/src/features/coach/storage/session-store.ts` | The local queue of the finished sessions. |
| `apps/mobile/src/features/coach/storage/voice-preferences.ts` | The stored preferences of the voice. |

### Post-workout engine (server)

| File | Responsibility |
| --- | --- |
| `apps/api/src/features/coach/session.service.ts` | The upload, the idempotency and the summaries. |
| `apps/api/src/features/health/health-snapshot.service.ts` | The deterministic readiness, fatigue and quality scores, written into the materialized snapshot. |
| `apps/api/src/features/coach/recommendation.service.ts` | The guardrails, the candidates and the nutrition advice. |
| `apps/api/src/features/coach/chat.ai.provider.ts` | The Workers AI call of the chat, with the JSON response format and the fallback. |
| `apps/api/src/features/coach/coach.routes.ts` | The five endpoints of the feature. |
| `apps/api/src/features/coach/coach.schemas.ts` | The OpenAPI schemas of the responses. |
| `apps/api/src/db/repositories/coach.repository.ts` | The D1 access of the four coach tables. |

### Clients

| File | Responsibility |
| --- | --- |
| `apps/mobile/src/features/coach/screens/` | The screens of the coach: home, exercise picker, live session, summary, session history and session detail. |
| `apps/mobile/src/app/(tabs)/coach/` | The routes of the screens. |
| `apps/web/src/features/coach/coach-workspace.tsx` | The shell of the coach of the web app. |
| `apps/web/src/features/coach/coach-overview-screen.tsx` | The overview of the coach of the web app. |
| `apps/web/src/features/coach/coach-history-screen.tsx` | The list of the sessions of the user. |
| `apps/web/src/features/coach/session-detail-screen.tsx` | The detail of one session. |
| `packages/coach-content/src/session.ts` | The shared view model of a session, so the two clients show the same numbers. |

## 61.2 Architectural Decisions

### The realtime loop never leaves the device

The camera frames, the landmarks and the joint angles never travel to the
server. Only the derived metrics of a finished session are uploaded. The
tracking code lives in `packages/coach-content` and in the mobile app, so the
formulas can be tested without a device and without a server.

### The server computes the state before the AI explains it

`BodyStateService` never calls the model. It returns the readiness, the
fatigue, the quality and the load of every muscle group. The AI is called
afterwards, and only to turn those numbers into sentences. When the AI is
unavailable the response still contains the deterministic recommendations, so
the feature keeps working.

### The AI never receives the landmarks

`CoachAiProvider` receives the session summary, the body state and the
nutrition state. It never receives the frames, the landmarks or the video.
The contract is enforced by the type of the provider and checked by a test.

### The engine is behind an interface

`PoseTrackingEngine` hides MediaPipe from the rest of the app. A test or a
device without the model can publish detections without the native library,
and the coach degrades to manual logging instead of failing.

### The session upload is idempotent

The client sends a `sessionId` it generates on the device. The server looks
the session up by `(userId, sessionId)` before inserting anything, so a retry
after a network failure never creates a second session.

### The rules live in one package

The exercise profiles, the thresholds, the cooldown table and the messages are
declared once in `packages/coach-content`. The mobile app reads them to track
and to speak, and the API reads the load model from the same package, so the
two sides cannot drift apart.

## 61.3 Deviations From The Specification

### The pose detection runs natively, not in JavaScript

The specification describes the MediaPipe Tasks Vision library running in the
JavaScript runtime of the app. That library cannot run in React Native: the
Hermes runtime has no `WebAssembly` and no DOM, and the package also breaks
the Metro bundle of the whole app with a dynamic import that Metro cannot
transform.

The app therefore uses `expo-mediapipe-pose`, a native Expo module that wraps
the same `MediaPipeTasksVision` library in a Swift and a Kotlin
implementation. The model ships with the app, the inference runs on the
device, and the frames never leave it. The deviation is in the binding, not in
the behaviour: the landmarks, the confidence and the model are the ones of the
specification.

### The camera frames come from the native camera

`expo-camera` does not expose a per-frame callback, so the camera adapter
polled `takePictureAsync` and decoded the base64 into bytes. The native camera
of `expo-mediapipe-pose` feeds the detector directly and reports the
landmarks, so the capture loop and the base64 decoding are gone. The detection
runs at the frame limit of the camera instead of the 10 to 15 pictures per
second of the previous adapter.

The camera is behind the `PoseTrackingEngine` interface, so a different
detector only touches the adapter.

### The text to speech is local and the haptics are the fallback

The specification asks for a haptic fallback where the text to speech is not
available. The implementation is the other way around: the text to speech is
the primary channel and the haptics are used when the speech fails, so the
correction is never lost. The visual correction is always shown on the
screen.

### The summaries are built by the client and refined by the server

The specification describes both a local summary (§49) and a server summary
(§50). The client builds the summary of the session it just finished, because
it is the only side that saw the frames. The server recomputes the totals
from the stored rows and returns them, so a tampered client cannot change the
numbers.

### The recommendations are not applied automatically

A recommendation is a suggestion. The client shows it, and the user decides.
No plan is written to the training program without the user confirming it.

## 61.4 Verification

The checks that were run for this feature:

```bash
pnpm --filter api test
pnpm --filter mobile test
pnpm --filter web test
pnpm --filter web test:e2e
pnpm --filter coach-content test
pnpm --filter validation test
pnpm --filter types test
pnpm --filter i18n test
pnpm lint
pnpm check-types
pnpm test
pnpm build
```

The coverage of the feature:

| Area | Where it is tested |
| --- | --- |
| Joint angles, smoothing, state machines | `packages/coach-content/src/*.test.ts` |
| Load model and readiness | `packages/coach-content/src/load.test.ts`, `apps/api/src/features/coach/coach.services.test.ts` |
| The text to speech of the coach | `apps/mobile/src/features/coach/tracking/feedback-speaker.test.ts` |
| The local session queue | `apps/mobile/src/features/coach/storage/session-store.test.ts` |
| The preferences of the voice | `apps/mobile/src/features/coach/storage/voice-preferences.test.ts` |
| The endpoints, the auth and the idempotency | `apps/api/src/features/coach/coach.routes.test.ts` |
| The AI provider and its fallback | `apps/api/src/features/coach/chat.ai.provider.ts`, `apps/api/src/features/coach/chat.service.test.ts` |
| The OpenAPI document | `apps/api/src/openapi/document.test.ts` |
| The overview of the web app | `apps/web/src/features/coach/coach-overview-screen.test.tsx` |
| The session history and the session detail | `apps/web/src/features/coach/coach-history-screen.test.tsx`, `apps/web/src/features/coach/session-detail-screen.test.tsx` |
| The view model of a session | `packages/coach-content/src/session.test.ts` |
| The dashboard in a browser | `apps/web/e2e/coach.spec.ts` |

## 61.5 What Is Not Done Yet

- The pose fixtures of §53 are unit tests of the formulas with hand-written
  landmarks. There is no recorded session of a real person yet, so the
  thresholds have not been tuned against real movement.
- The performance budget of §54 has not been measured on a physical device.
  The capture loop was written for 10 to 15 frames per second, but the real
  frame rate depends on the phone.
- The calibration flow of §55 is not implemented. The thresholds live in
  `packages/coach-content` and are shared by every user of the app.
- The recommendations are shown but not applied. Applying a plan is the next
  step and it needs a confirmation screen.
- The meal recommendation of §37 is only partially implemented. The coach
  reports the protein and the calorie gap from the Nutrition state, but it
  does not yet propose a named dish with an estimated nutrition profile, a
  cost and a preparation time. That part needs the curated food catalogue of
  the Nutrition feature.
- The web app shows the dashboard and the history. The web app does not run a
  live session: the camera of a browser is not used by the coach yet.

---

[AIVO — AI Coach Feature Design](README.md) · Part 7 of 7 · [← Previous](06-workout-completion-flow.md)
