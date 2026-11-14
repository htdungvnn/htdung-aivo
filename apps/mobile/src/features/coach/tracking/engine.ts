import type { PoseLandmark } from "@aivo/coach-content";

/**
 * The interface of the pose tracking engine.
 *
 * The interface is the boundary between the camera and the coach. The screen
 * never talks to the detector: it only receives the landmarks and the moments
 * the body was not visible.
 */

/** A frame of the camera and the landmarks that were detected in it. */
export type PoseFrame = {
  /** The landmarks of the body, in the normalized image space. */
  landmarks: PoseLandmark[] | null;
  /** The moment the frame was captured, in milliseconds. */
  timestampMs: number;
};

/** The state of the engine. */
export type EngineStatus = "idle" | "running" | "error";

/**
 * A landmark of the detector.
 */
export type DetectorLandmark = {
  x: number;
  y: number;
  z: number;
  visibility?: number;
  presence?: number;
};

/**
 * The result of a detection.
 *
 * The detector reports the landmarks of the body it found. The coach only
 * tracks one person, so the landmarks are flat.
 */
export type DetectorResult = {
  landmarks?: DetectorLandmark[];
};

/**
 * The pose tracking engine.
 *
 * The engine owns the flow of the landmarks. The detector reads the camera
 * frames on the native thread and publishes the landmarks it found, so the
 * image never crosses the bridge.
 */
export interface PoseTrackingEngine {
  /**
   * Start the engine.
   *
   * @param onFrame The callback that receives every frame.
   */
  start(onFrame: (frame: PoseFrame) => void): Promise<void>;
  /** Stop the engine and release the landmarks. */
  stop(): Promise<void>;
  /**
   * Publish a detection to the engine.
   *
   * The detector calls it for every frame it processed. A detection that
   * arrives while the engine is stopped is ignored.
   */
  publish(result: DetectorResult): void;
  /** The status of the engine. */
  status(): EngineStatus;
}
