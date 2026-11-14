# Plan: Native Pose Tracking On Device

**Goal:** Replace the Web-MediaPipe path in the Mobile app with real on-device pose
inference, so the rep counter actually counts.

**Why:** `@mediapipe/tasks-vision` cannot run in React Native. Measured on an
iPhone 16 Pro Max (Expo SDK 58, RN 0.88.1, Hermes):

```json
{ "imageData": "undefined", "document": "undefined", "offscreenCanvas": "undefined",
  "webgl": "undefined", "canvas": "undefined", "importScripts": "undefined",
  "webAssembly": "undefined" }
```

Three independent blockers:

1. **Metro cannot bundle the package.** `vision_bundle.mjs` contains a dynamic
   import with a runtime expression (`import(t.toString())`). The whole app fails
   to bundle with `Invalid call at line 1: import(t.toString())`.
2. **Hermes has no `WebAssembly`.** The Tasks Vision runtime is an Emscripten
   WebAssembly module, so it cannot be instantiated at all.
3. **Hermes has no DOM.** The runtime needs `document.createElement("canvas")`
   for the WebGL delegate and `ImageData` for the frame payload.

The old `mediapipe.engine.ts` never produced a landmark. The `catch` in
`pushFrame` swallowed the `ReferenceError: ImageData is not defined` and dropped
every frame, so the session ran and the rep count stayed at zero. Silent
failure.

---

## Architecture

```text
PoseCameraView (expo-mediapipe-pose, native Expo view)
    ↓ onLandmark callback
PoseTrackingEngine.publish → tracker (packages/coach-content)
```

The `MediaPipeTasksVision` pod runs the WASM natively. Hermes is never
involved, so blockers 2 and 3 disappear. Frames never leave the device.

## Dependency: `expo-mediapipe-pose`

A native Expo module (`ExpoMediaPipePose`) that wraps `MediaPipeTasksVision`
directly. It is the only on-device pose option that fits Expo SDK 58 and RN
0.88:

| Candidate | Why it was rejected |
| --- | --- |
| `@mediapipe/tasks-vision` (JS) | Cannot run in Hermes. Breaks the Metro bundle. |
| VisionCamera 4.7.3 + `react-native-mediapipe-posedetection` | VisionCamera 4.x does not compile on RN 0.88: `VisionCameraInstaller.mm` uses `RCTCxxBridge.runtime`, and `runtime` was removed from `RCTBridge` in RN 0.87. |
| VisionCamera 5.x | Removed `VisionCameraProxy.initFrameProcessorPlugin`, so no third-party frame processor plugin can register. Every MediaPipe bridge depends on it. |
| `react-native-mediapipe-posedetection` + `react-native-worklets-core` | The 1.x line of worklets-core does not compile on RN 0.88 either (same `RCTCxxBridge` problem). The 2.0 beta fixes it, but VisionCamera 4.x still does not compile. |
| `expo-vision-camera-v4-mediapipe` | Android only. |
| **`expo-mediapipe-pose`** | **Chosen.** A native Expo module, no VisionCamera, works on Expo 58 and RN 0.88. |

### Versions

| Package | Version | Why |
| --- | --- | --- |
| `expo-mediapipe-pose` | `0.4.0` | The native pose camera. Ships the model as a pod resource bundle, so the coach works offline. |
| `react-native-svg` | `^15.16.1` | The peer dependency of the skeleton overlay. |

Removed: `@mediapipe/tasks-vision` (it breaks the Metro bundle of the whole app)
and `expo-camera` (the coach is the only consumer, and the native camera
replaces it).

## Files

**Create**
- `apps/mobile/src/features/coach/tracking/pose.engine.ts` — the engine that publishes the landmarks.
- `apps/mobile/src/features/coach/tracking/pose.engine.test.ts` — the engine test.
- `apps/mobile/src/features/coach/tracking/pose-camera.tsx` — the camera with the native detector.

**Modify**
- `apps/mobile/package.json` — the dependencies above.
- `apps/mobile/app.json` — the camera permission text.
- `apps/mobile/src/features/coach/tracking/engine.ts` — the engine interface, which now publishes the detections.
- `apps/mobile/src/features/coach/screens/workout-session-screen.tsx` — `PoseCamera` instead of `CameraView`.

**Delete**
- `apps/mobile/src/features/coach/tracking/camera-adapter.ts` — the capture loop, which the native camera replaces.
- `apps/mobile/src/features/coach/tracking/mediapipe.engine.ts` — the Web MediaPipe adapter.

## Compatibility notes

- The `PoseLandmark` of `packages/coach-content` already matches the `Landmark`
  of the bridge (`x`, `y`, `z`, `visibility`), so the shared tracker needs no
  change.
- `packages/coach-content` is untouched: the pose math, the state machine and
  the form rules stay where they are.
- The native module needs a rebuild of the app. The `ios/` directory is
  git-ignored, so `npx expo prebuild --platform ios` is the local step.

## Verification

1. `pnpm --filter mobile check-types`
2. `pnpm --filter mobile lint`
3. `pnpm --filter mobile test`
4. `npx expo prebuild --platform ios` and a native rebuild for the device.
5. On the device: the app launches, the camera preview works, and the rep
   counter moves when the user performs a squat.
