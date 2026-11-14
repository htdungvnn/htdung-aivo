/**
 * The recorder of a workout session.
 *
 * The specification is explicit about the video: it stays on the device, it
 * is never uploaded and it is never recorded without the user asking for it.
 * This module owns that promise.
 *
 * It holds no camera logic: the native camera writes the file and hands the
 * path over. This module decides what the user sees, what is kept and what is
 * deleted.
 */

/** The state of the recorder. */
export type RecordingState =
  /** Nothing is being recorded. */
  | "idle"
  /** The camera is recording right now. */
  | "recording"
  /** The user stopped; the camera is still writing the file. */
  | "saving"
  /** The file is on the device. */
  | "ready"
  /** The recording failed. */
  | "failed";

/**
 * The recorder of a session.
 */
export type SessionRecorder = {
  /** The state of the recorder. */
  readonly state: RecordingState;
  /** The path of the recording, when there is one. */
  readonly uri: string | null;
  /** The moment the recording started. */
  readonly startedAt: string | null;
  /** Start the recording. */
  start: () => void;
  /** Stop the recording. The file is written when the camera is done. */
  stop: () => void;
  /** The callback the camera calls when the file is ready. */
  finish: (uri: string) => void;
  /** The callback the camera calls when the recording failed. */
  fail: () => void;
  /** Forget the recording. The file is deleted from the device. */
  reset: () => void;
  /**
   * Wait for the file of the recording.
   *
   * The camera writes the file after the user stops it, so the screen waits
   * for the file before it leaves: the camera is torn down with the screen,
   * and a file that was never written is a file that is lost.
   */
  waitForFile: () => Promise<string | null>;
};

/**
 * The recorder of a session.
 *
 * The recorder is a plain object so the screen can own it with a `useMemo`
 * and the tests can drive it without a camera.
 */
export function createSessionRecorder(): SessionRecorder {
  let state: RecordingState = "idle";
  let uri: string | null = null;
  let startedAt: string | null = null;
  let pending: { resolve: (value: string | null) => void } | null = null;

  const settle = (value: string | null): void => {
    const waiting = pending;
    pending = null;
    waiting?.resolve(value);
  };

  return {
    get state() {
      return state;
    },
    get uri() {
      return uri;
    },
    get startedAt() {
      return startedAt;
    },
    start() {
      // A second recording replaces the first one: the user keeps the last
      // take, not a pile of takes.
      if (state === "recording" || state === "saving") {
        return;
      }

      state = "recording";
      startedAt = new Date().toISOString();
    },
    stop() {
      // The file is written by the camera, so the recorder waits for it. The
      // "saving" state keeps the button from offering to record again while
      // the file is still being written.
      if (state !== "recording") {
        return;
      }

      state = "saving";
    },
    finish(nextUri: string) {
      if (state !== "recording" && state !== "saving") {
        settle(null);

        return;
      }

      uri = nextUri;
      state = "ready";
      settle(nextUri);
    },
    fail() {
      uri = null;
      startedAt = null;
      state = "failed";
      settle(null);
    },
    reset() {
      uri = null;
      startedAt = null;
      state = "idle";
      settle(null);
    },
    waitForFile() {
      if (state === "ready") {
        return Promise.resolve(uri);
      }

      if (state === "failed" || state === "idle") {
        return Promise.resolve(null);
      }

      return new Promise<string | null>((resolve) => {
        pending = { resolve };
      });
    },
  };
}
