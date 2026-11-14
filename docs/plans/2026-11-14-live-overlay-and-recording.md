# Plan: Live Detector Overlay And Video Recording

**Goal:** The coach screen shows the camera in real time with the detected
skeleton drawn over it, and the user can record the session as a video.

## Why a patch is needed

The camera is `expo-mediapipe-pose`, a native Expo module. Two facts decide
the design:

1. **The overlay already exists.** The native view renders a `PoseSkeleton`
   over the preview and exposes `skeleton` as a prop. We set `skeleton={false}`
   only to avoid the internal per-frame overlay state. Turning it on gives the
   live detector view for free, with named body parts and AIVO colors.

2. **The module cannot record video.** Its capture session has only an
   `AVCaptureVideoDataOutput`. There is no `AVCaptureMovieFileOutput` and no
   `AVAssetWriter`, so there is no way to produce a video file. The package
   says so explicitly: "Recordings contain landmarks/metadata, not camera
   video."

   Adding a movie output to the same session is the only way to record the
   exact frames the detector sees. A second `expo-camera` view cannot do it:
   iOS gives one app a single capture session per camera, and a second view
   would either fail to open the camera or fight over the session.

So the patch adds an `AVCaptureMovieFileOutput` to the native session, with
`startRecording` / `stopRecording` props and a `onRecordingFinished` event.

## The patch

`pnpm patch expo-mediapipe-pose@0.4.0` produces `patches/expo-mediapipe-pose@0.4.0.patch`,
applied by pnpm on every install.

### iOS (`ios/ExpoMediaPipePoseView.swift`)

- Add `movieOutput: AVCaptureMovieFileOutput?` to the session.
- Add it in `configureCamera` when the view is asked to record.
- Add `startRecording()` / `stopRecording()` methods.
- Emit `onRecordingFinished` with the file URI when the output finishes.

### Android (`android/.../ExpoMediaPipePoseView.kt`)

- The same shape with `Recorder` and a `MediaRecorder`, or an equivalent
  `MediaCodec` pipeline writing to the app cache.

### The module (`ios/ExpoMediaPipePoseModule.swift`, `android/.../ExpoMediaPipePoseModule.kt`)

- `Prop("isRecording")` to start and stop.
- `Event("onRecordingFinished")` carrying the URI.

### The JavaScript (`src/camera/view.tsx`)

- `isRecording?: boolean` and `onRecordingFinished?: (uri: string) => void`.

## Privacy

The specification is explicit: "Video must not be stored by default" and "Do
not silently enable recording."

- Recording is **off by default**. The user turns it on with an explicit
  control, and the UI states that the video stays on the device.
- The video is written to the app cache, never uploaded. The existing upload
  path sends only the derived metrics.
- The user can delete the recording from the summary screen.
- The recording is a local file, so it is deleted by the OS when the app is
  removed and when the cache is cleared.

## Files

**Create**
- `apps/mobile/src/features/coach/tracking/recording.ts` — the recorder that owns the file lifecycle.
- `apps/mobile/src/features/coach/tracking/recording.test.ts` — the tests of the recorder.
- `apps/mobile/src/features/coach/components/pose-overlay.tsx` — the skeleton overlay in AIVO colors.

**Modify**
- `apps/mobile/src/features/coach/tracking/pose-camera.tsx` — the skeleton prop, the recording props.
- `apps/mobile/src/features/coach/screens/workout-session-screen.tsx` — the record control and the disclosure.
- `apps/mobile/src/features/coach/screens/summary-screen.tsx` — the playback and the delete action.

**Delete**
- Nothing.

## Verification

1. `pnpm --filter mobile check-types`
2. `pnpm --filter mobile lint`
3. `pnpm --filter mobile test`
4. `pnpm install` applies the patch, and the native build compiles.
5. On the device: the skeleton follows the body, the record button starts a
   recording, the file appears in the cache, and the summary can play it.
