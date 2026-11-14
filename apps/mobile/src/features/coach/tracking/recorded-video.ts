/**
 * The handoff of a recorded video.
 *
 * The recording of a session is a temporary file in the cache of the app. The
 * session screen writes it, the summary screen shows it, and the user deletes
 * it there.
 *
 * The handoff is kept in memory on purpose: the file lives in the cache, so
 * it is already gone when the system clears the cache. Writing its path to
 * the disk would keep a pointer to a file that may not exist any more.
 */

/** A video that was recorded during a session. */
export type RecordedVideo = {
  /** The path of the file. */
  readonly uri: string;
  /** The moment the recording started. */
  readonly startedAt: string | null;
};

let recordedVideo: RecordedVideo | null = null;

/**
 * Remember the video of the session that just ended.
 */
export function setRecordedVideo(uri: string, startedAt: string | null): void {
  recordedVideo = { uri, startedAt };
}

/**
 * The video of the session that just ended, without forgetting it.
 */
export function peekRecordedVideo(): RecordedVideo | null {
  return recordedVideo;
}

/**
 * The video of the session that just ended, and forget it.
 *
 * The summary reads the video once, so a second visit to the summary does
 * not show a video of a session that is over.
 */
export function takeRecordedVideo(): RecordedVideo | null {
  const video = recordedVideo;
  recordedVideo = null;

  return video;
}

/**
 * Forget the video.
 */
export function clearRecordedVideo(): void {
  recordedVideo = null;
}
