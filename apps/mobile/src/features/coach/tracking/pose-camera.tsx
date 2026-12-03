import { useEffect } from "react";
import { StyleSheet } from "react-native";
import { useCameraPermissions } from "expo-camera";
import {
  PoseCameraView,
  type InferenceError,
  type PoseFrame,
  type SkeletonOptions,
} from "expo-mediapipe-pose";
import type { CoachCameraFacing } from "@aivo/coach-content";

import type { DetectorResult } from "./engine";

/**
 * The camera of the coach.
 *
 * The camera is the native MediaPipe camera: it renders the preview and runs
 * the pose detection natively, so the image never crosses the bridge and the
 * frames never leave the device.
 */

/**
 * The rate the detection runs at, in frames per second.
 *
 * The rate is the budget of the device: a phone that cannot keep up with the
 * inference drops the frames instead of slowing the whole session down.
 */
export const DETECTION_FPS = 15;

/**
 * The confidence the detector needs before it reports a pose.
 *
 * A pose that is barely visible produces landmarks the form rules cannot
 * trust, so the detector stays quiet instead of guessing.
 */
const MIN_POSE_CONFIDENCE = 0.5;

/**
 * The props of the camera of the coach.
 */
export type PoseCameraProps = {
  /**
   * The camera that looks at the user.
   *
   * The front camera mirrors the preview, so the body of the user looks like
   * a mirror. The landmarks follow the same mirror, so the skeleton stays on
   * the body whatever the camera is.
   */
  cameraFacing?: CoachCameraFacing;
  /** The callback that receives every detection. */
  onDetection: (result: DetectorResult) => void;
  /** The callback that receives the failure of the detection. */
  onError: () => void;
  /** The callback that receives the readiness of the camera. */
  onReady?: () => void;
  /** The callback that receives a refused camera permission. */
  onPermissionDenied?: () => void;
  /**
   * Whether the camera records the frames it shows.
   *
   * Recording is opt-in: nothing is written to the disk until the user asks
   * for it, and the file never leaves the device.
   */
  isRecording?: boolean;
  /** The callback that receives the file of a finished recording. */
  onRecordingFinished?: (uri: string) => void;
  /**
   * The appearance of the skeleton that is drawn over the preview.
   *
   * The skeleton is the live detector: it shows the body the coach measures.
   */
  skeleton?: SkeletonOptions | false;
};

/**
 * The camera with the pose detection.
 *
 * The native view only opens the camera once the permission is granted, so
 * the permission is asked for before the view is mounted.
 */
export function PoseCamera({
  cameraFacing = "back",
  onDetection,
  onError,
  onReady,
  onPermissionDenied,
  skeleton = false,
}: PoseCameraProps) {
  const [permission, requestPermission] = useCameraPermissions();

  // The recording props are accepted for API parity with the web placeholder,
  // but `expo-mediapipe-pose` runs the inference only: the installed version
  // has no video recording, so the props are deliberately not forwarded to
  // the native view instead of pretending that a file will arrive.

  useEffect(() => {
    if (!permission || permission.granted || permission.canAskAgain === false) {
      return;
    }

    void requestPermission().then((result) => {
      if (!result.granted) {
        onPermissionDenied?.();
      }
    });
  }, [onPermissionDenied, permission, requestPermission]);

  if (!permission?.granted) {
    return null;
  }

  return (
    <PoseCameraView
      style={StyleSheet.absoluteFill}
      cameraFacing={cameraFacing}
      frameLimit={DETECTION_FPS}
      minPoseDetectionConfidence={MIN_POSE_CONFIDENCE}
      minPosePresenceConfidence={MIN_POSE_CONFIDENCE}
      minTrackingConfidence={MIN_POSE_CONFIDENCE}
      maxPoses={1}
      skeleton={skeleton}
      onCameraConfigured={() => {
        onReady?.();
      }}
      onInferenceError={(_failure: InferenceError) => {
        onError();
      }}
      onLandmark={(frame: PoseFrame) => {
        onDetection({ landmarks: frame.landmarks });
      }}
    />
  );
}
