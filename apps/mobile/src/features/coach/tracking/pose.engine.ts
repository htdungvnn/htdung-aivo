import type {
  DetectorResult,
  EngineStatus,
  PoseFrame,
  PoseTrackingEngine,
} from "./engine";

/**
 * The pose engine.
 *
 * The engine turns the detections of the camera into the landmarks of a body.
 * It is the only place in the app that knows the detector exists: everything
 * else works with the `PoseTrackingEngine` interface.
 *
 * The frames never leave the device. Nothing is uploaded and nothing is
 * stored.
 */

/**
 * Convert the landmarks of the detector into the landmarks of the coach.
 */
export function toLandmarks(
  poses: NonNullable<DetectorResult["landmarks"]>,
): PoseFrame["landmarks"] {
  return poses.map((landmark) => ({
    x: landmark.x,
    y: landmark.y,
    z: landmark.z,
    visibility: landmark.visibility ?? 1,
  }));
}

/**
 * Create the pose engine.
 */
export function createPoseEngine(): PoseTrackingEngine {
  let status: EngineStatus = "idle";
  let onFrame: (frame: PoseFrame) => void = () => undefined;

  return {
    async start(handler: (frame: PoseFrame) => void): Promise<void> {
      onFrame = handler;
      status = "running";
    },

    async stop(): Promise<void> {
      status = "idle";
      onFrame = () => undefined;
    },

    publish(result: DetectorResult): void {
      // A detection that arrives before the session starts is ignored: the
      // coach only counts the repetitions of a session the user began.
      if (status !== "running") {
        return;
      }

      const poses = result.landmarks;

      onFrame({
        landmarks: poses && poses.length > 0 ? toLandmarks(poses) : null,
        timestampMs: Date.now(),
      });
    },

    status(): EngineStatus {
      return status;
    },
  };
}
