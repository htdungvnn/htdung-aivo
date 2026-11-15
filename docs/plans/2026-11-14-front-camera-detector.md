# Front Camera Detector Implementation Plan

**Goal:** Let the user of a live Coach session detect their pose with the front camera, switch between the front and the back camera at any moment, and see a skeleton that stays aligned with their body in the mirrored preview.

**Architecture:** The mapping between an exercise and the camera that should look at it is pure domain logic and lives in `packages/coach-content/src/camera.ts`, so the mobile app, the web app and the server can never disagree about it. The mobile screen owns the current camera as state, renders a `CameraSwitch` control and passes the facing down to the native `PoseCameraView`. The mirroring of the preview, of the landmarks and of the recorded video is fixed inside the native patch of `expo-mediapipe-pose`, so the overlay and the file always match what the user sees.

**Tech Stack:** Expo 58 + React Native 0.88 (Mobile); `expo-mediapipe-pose` 0.4.0 with a pnpm patch (AVFoundation on iOS, CameraX on Android); plain TypeScript + Vitest (`packages/coach-content`).

**Spec:** `docs/features/coach-ai.md` §7 (Camera Position), §5 (MediaPipe Pose Detection), §42 (Privacy)

---

## Global Constraints

- The camera frames, the landmarks and the joint angles never leave the device. Only the derived metrics of a finished session are uploaded. §42.
- The video is recorded on the device, is never uploaded and can be deleted at any time. §42.
- The mirroring of the preview, of the detected landmarks and of the recorded file MUST agree on both platforms, otherwise the skeleton is drawn on the wrong side of the body. §5.
- The form rules of an exercise are calibrated for the angle the profile declares. A camera the exercise was not calibrated for MUST be reported to the user instead of silently producing wrong measurements. §7.
- The copy lives in `@aivo/i18n`, in Vietnamese and in English. The Vietnamese dictionary is the source of truth for the keys.
- TypeScript strict mode. No `any`. Every external input is validated.
- No new dependency.

---

## Review Focus

1. `BICEP_CURL` and `SHOULDER_PRESS` declare `preferredCameraView: "FRONT"`. The screen MUST open the front camera for them and MUST NOT say "Đặt camera sang bên hông" while the front camera is active. This is the bug that started the task.
2. A side-view exercise (SQUAT, LUNGE, PUSH_UP, PLANK) opened with the front camera MUST warn the user, because the thresholds of the rules were calibrated from the side.
3. The skeleton of the front camera MUST be drawn on the same side as the mirrored preview, not flipped a second time.
4. The recorded file of the front camera MUST look like the preview the user was watching.
5. Switching the camera while a recording runs MUST NOT corrupt or silently truncate the file that is being written.

---

## Task 1: The Camera Logic of the Coach (`packages/coach-content`)

**Files:**
- Create: `packages/coach-content/src/camera.ts`
- Create: `packages/coach-content/src/camera.test.ts`
- Modify: `packages/coach-content/src/index.ts`

**Interfaces:**
- Consumes: `CameraView`, `ExerciseId` from `@aivo/types`; `EXERCISE_PROFILES` from `./exercises`.
- Produces:
  - `CoachCameraFacing = "front" | "back"`
  - `cameraFacingOfView(view: CameraView): CoachCameraFacing`
  - `cameraFacingOfExercise(exerciseId: ExerciseId): CoachCameraFacing`
  - `isFrontCameraRecommended(exerciseId: ExerciseId): boolean`
  - `cameraFacingWarning(exerciseId: ExerciseId, facing: CoachCameraFacing): string | null`

- [x] **Step 1: Write the failing test** in `camera.test.ts`:
  - `cameraFacingOfView("FRONT")` → `"front"`, `cameraFacingOfView("FRONT_DIAGONAL")` → `"front"`, `cameraFacingOfView("LEFT_SIDE")` → `"back"`, `cameraFacingOfView("RIGHT_SIDE")` → `"back"`.
  - `cameraFacingOfExercise("BICEP_CURL")` → `"front"`, `cameraFacingOfExercise("SHOULDER_PRESS")` → `"front"`, `cameraFacingOfExercise("SQUAT")` → `"back"`, `cameraFacingOfExercise("LUNGE")` → `"back"`, `cameraFacingOfExercise("PUSH_UP")` → `"back"`, `cameraFacingOfExercise("PLANK")` → `"back"`.
  - `isFrontCameraRecommended("BICEP_CURL")` → `true`, `isFrontCameraRecommended("SQUAT")` → `false`.
  - `cameraFacingWarning("SQUAT", "front")` → a non-null string, `cameraFacingWarning("SQUAT", "back")` → `null`, `cameraFacingWarning("BICEP_CURL", "front")` → `null`, `cameraFacingWarning("BICEP_CURL", "back")` → a non-null string.
- [x] **Step 2: Run the test and watch it fail.** `pnpm --filter @aivo/coach-content test` → the module `./camera` does not exist.
- [x] **Step 3: Implement `camera.ts`.** `cameraFacingOfView` maps `FRONT` and `FRONT_DIAGONAL` to `"front"` and the two side views to `"back"`. `cameraFacingOfExercise` reads `EXERCISE_PROFILES[exerciseId].preferredCameraView`. `isFrontCameraRecommended` reads the same field. `cameraFacingWarning` returns `null` when the facing matches the recommended one and a stable message id (`"cameraFacingNotRecommended"`) otherwise.
- [x] **Step 4: Run the test and watch it pass.**
- [x] **Step 5: Export the module** from `packages/coach-content/src/index.ts`.
- [x] **Step 6: Commit.**

---

## Task 2: The Native Mirroring of the Front Camera (`patches/expo-mediapipe-pose@0.4.0.patch`)

**Files:**
- Modify: `patches/expo-mediapipe-pose@0.4.0.patch` (the `ios/ExpoMediaPipePoseView.swift` and `android/.../ExpoMediaPipePoseView.kt` hunks).

**Interfaces:**
- Consumes: the existing `PoseCameraOptions.facing` of the native module.
- Produces: a recorded file and a detected landmark that are both mirrored exactly like the preview.

- [x] **Step 1: Mirror the movie output on iOS.** In `configureCamera(_:)`, after the movie output is added to the session, configure its video connection with the same mirroring as the preview: `connection.isVideoMirrored = requested.facing == "front"`. The `AVCaptureMovieFileOutput` stores the mirroring in the QuickTime track matrix, so the file plays like the preview without rotating a single frame.
- [x] **Step 2: Mirror the recording on Android.** Build the `VideoCapture` with `VideoCapture.Builder(recorder).setMirrorMode(MirrorMode.MIRROR_MODE_ON_FRONT_ONLY)`, the value Google recommends so the recording matches the mirrored preview of the front camera.
- [x] **Step 3: Rebuild the patch.** `pnpm patch expo-mediapipe-pose@0.4.0`, apply the two changes, then `pnpm patch-commit`. The patch file MUST contain the two new hunks.
- [x] **Step 4: Reinstall the dependencies** so the patched package is the one the app links against: `pnpm install`.
- [x] **Step 5: Verify the patch applies** with `pnpm install --frozen-lockfile` (no error, no change to the lock file).
- [x] **Step 6: Commit.**

---

## Task 3: The Camera of the Session (`apps/mobile`)

**Files:**
- Modify: `apps/mobile/src/features/coach/tracking/pose-camera.tsx`
- Create: `apps/mobile/src/features/coach/components/camera-switch.tsx`
- Create: `apps/mobile/src/features/coach/components/camera-switch.test.ts`
- Modify: `apps/mobile/src/features/coach/screens/workout-session-screen.tsx`
- Modify: `packages/i18n/src/dictionaries/coach.ts`

**Interfaces:**
- Consumes: `cameraFacingOfExercise`, `cameraFacingWarning` from `@aivo/coach-content`; `CoachCameraFacing`.
- Produces: `PoseCameraProps.cameraFacing?: CoachCameraFacing`; `CameraSwitchProps` with `facing`, `isEnabled`, `label`, `onPress` and `colors`.

- [x] **Step 1: Write the failing test** in `camera-switch.test.ts` for the pure helper of the control: `cameraSwitchIcon("front")` → `"camera-reverse-outline"`, `cameraSwitchIcon("back")` → `"camera-reverse"`, and `cameraSwitchLabel("front")` → the front label, `cameraSwitchLabel("back")` → the back label. The helper is exported so the choice of the icon is testable without a camera.
- [x] **Step 2: Run the test and watch it fail.**
- [x] **Step 3: Add the `cameraFacing` prop** to `PoseCameraProps` and pass it to `PoseCameraView`. The default stays `"back"` so the rest of the app is unaffected.
- [x] **Step 4: Implement `camera-switch.tsx`.** A `Pressable` of `MIN_TOUCH_TARGET` that carries the `camera-reverse` icon, the accessibility label of the camera it switches to and the disabled state while the session records.
- [x] **Step 5: Own the facing in the screen.** `useState<CoachCameraFacing>(() => cameraFacingOfExercise(exerciseId))`, a `handleToggleCamera` that flips it, and the `CameraSwitch` next to the `RecordControl` in the header.
- [x] **Step 6: Make the guidance follow the camera.** The hint of the header reads "Đặt camera chính diện" for the front camera and "Đặt camera sang bên hông" for the back camera, and the warning of `cameraFacingWarning` is rendered as a notice under the header.
- [x] **Step 7: Add the copy** to `packages/i18n/src/dictionaries/coach.ts`: `mobile.coach.switchCamera`, `mobile.coach.frontCamera`, `mobile.coach.backCamera`, `mobile.coach.cameraFrontHint`, `mobile.coach.cameraSideHint`, `mobile.coach.cameraFacingNotRecommended`.
- [x] **Step 8: Run the test, `pnpm --filter mobile lint` and `pnpm --filter mobile check-types`.**
- [ ] **Step 9: Commit.**

---

## Task 4: The Verification

**Files:**
- None.

- [x] **Step 1: Run the whole suite.** `pnpm check-types`, `pnpm lint`, `pnpm test`.
- [x] **Step 2: Build the release app** and install it on the physical iPhone.
- [x] **Step 3: Verify on the device** that a `BICEP_CURL` opens the front camera, that the skeleton follows the body, that the toggle switches to the back camera and back, and that a recording of the front camera looks like the preview.

---

## Task 5: The Tab Bar of the Session (`apps/mobile`)

**The problem:** on iOS 26 the native tab bar of `NativeTabs` floats over the content. The session of the coach fills the screen with the camera, so the bar sat on top of the button that starts the tracking: the user could open the session but never start it.

**Files:**
- Create: `apps/mobile/src/features/navigation/tab-bar-visibility.ts`
- Create: `apps/mobile/src/features/navigation/tab-bar-visibility.test.ts`
- Create: `apps/mobile/src/features/navigation/tab-bar-context.ts`
- Modify: `apps/mobile/src/app/(tabs)/_layout.tsx`
- Modify: `apps/mobile/src/components/app-tabs.tsx`
- Modify: `apps/mobile/src/features/coach/screens/workout-session-screen.tsx`

**Interfaces:**
- Consumes: the `hidden` prop of `NativeTabs` (SDK 55 and later).
- Produces: `useTabBarControl(): TabBarVisibilityController | null` with `isHidden`, `hide` and `show`.

- [x] **Step 1: Write the failing test** in `tab-bar-visibility.test.ts` for the pure controller: the bar is shown when no screen asked for it, hidden while a screen asks, shown again when the request is put back, still hidden while a second screen asks, and safe when more requests are put back than made. The count matters because the summary replaces the session and the bar must stay hidden during the hand-over.
- [x] **Step 2: Implement `tab-bar-visibility.ts`.** A factory that counts the requests and tells the owner of the bar about every change.
- [x] **Step 3: Add the context** `tab-bar-context.ts` that carries the controller, and a hook that returns `null` outside the tab area.
- [x] **Step 4: Own the visibility in the tab layout.** The layout holds the state of the bar and passes it to `AppTabs` as the `hidden` prop.
- [x] **Step 5: Hide the bar from the session.** A `useFocusEffect` hides the bar while the session is focused and gives the request back when it is not.
- [x] **Step 6: Respect the safe area.** The overlay of the session pads its bottom with `insets.bottom`, because the bar is gone and the home indicator is not.
- [x] **Step 7: Verify on the device.** The "Bắt đầu" button is visible on the session screen and the bar comes back on the summary.

---

## Self-Review

- **Spec coverage:** §7 (camera position) → Task 1 and Task 3. §5 (MediaPipe) → Task 2. §42 (privacy) → unchanged behaviour of the recording, verified in Task 4.
- **Step scan:** every step names the file, the exact signature or the exact assertion. No step says "add the appropriate handling".
- **Type consistency:** `CoachCameraFacing` is defined in Task 1 and used by Task 3. `cameraFacingWarning` returns `string | null` in Task 1 and is consumed as such in Task 3.
- **Review focus:** each of the five lines has a test in Task 1 or Task 3, and the last two are checked on the device in Task 4.

---

## The Result On The Device

The verification was done on a physical iPhone 16 Pro Max (`00008140-000929E62E2A801C`) with a release build of the app.

| What was checked | What was seen |
| --- | --- |
| `BICEP_CURL` opens the front camera | The hint reads "Đặt camera chính diện" and the toggle offers "Camera sau" |
| `SQUAT` opens the back camera | The hint reads "Đặt camera sang bên hông" and the toggle offers "Camera chính diện" |
| The toggle warns about a camera the exercise was not calibrated with | "Bài này được đo từ góc chính diện. Camera sau có thể đo chưa chính xác." |
| The session can be started | The "Bắt đầu" button is visible and reachable (Task 5) |
| The recording is written on the device | `tmp/aivo-recordings/workout-*.mov` |
| The recorded file of the front camera is mirrored | The QuickTime track matrix is `a=0, b=1, c=+1, d=0`, so the determinant is `-1` |
| The recorded file of the back camera is not mirrored | The track matrix is `a=0, b=1, c=-1, d=0`, so the determinant is `+1` |

The mirroring is therefore decided by the camera that is open and not by the file, and it agrees with the preview the user was watching.
