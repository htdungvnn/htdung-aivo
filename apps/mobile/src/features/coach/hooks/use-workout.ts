import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ExerciseId } from "@aivo/types";
import {
  createTracker,
  EXERCISE_PROFILES,
  type ExerciseTracker,
  type TrackingResult,
} from "@aivo/coach-content";

import type { ExerciseUpload, WorkoutSessionUpload } from "../api";
import type { PoseFrame, PoseTrackingEngine } from "../tracking/engine";
import type { FeedbackSpeaker } from "../tracking/feedback-speaker";

/**
 * The state of a live session.
 */
export type WorkoutState = {
  /** The phase of the exercise. */
  phase: TrackingResult["phase"];
  /** The quality of the pose. */
  quality: TrackingResult["quality"];
  /** The number of repetitions that were counted. */
  reps: number;
  /** The number of repetitions that met the completion rule. */
  validReps: number;
  /** The last rule the coach spoke about. */
  lastFeedback: string | null;
  /**
   * The rules that are broken right now.
   *
   * The screen uses the list to show the user the joints that break a rule,
   * so the picture on the screen and the correction of the coach agree.
   */
  activeRuleIds: string[];
  /** The number of frames the body was not visible in. */
  lostFrames: number;
  /** Whether the engine is running. */
  isTracking: boolean;
};

/**
 * The state of a session that has not started yet.
 */
const INITIAL_STATE: WorkoutState = {
  phase: "NOT_READY",
  quality: "GOOD",
  reps: 0,
  validReps: 0,
  lastFeedback: null,
  activeRuleIds: [],
  lostFrames: 0,
  isTracking: false,
};

/**
 * The dependencies of the workout hook.
 */
export type UseWorkoutOptions = {
  /** The exercise the user chose. */
  exerciseId: ExerciseId;
  /** The engine that produces the landmarks. */
  engine: PoseTrackingEngine | null;
  /** The speaker of the coach. */
  speaker: FeedbackSpeaker | null;
  /**
   * The callback that receives the finished session.
   *
   * The hook does not upload anything itself: the caller decides when the
   * session is stored and uploaded.
   */
  onComplete?: (upload: WorkoutSessionUpload) => void | Promise<void>;
};

/**
 * The metrics of a session.
 */
export type WorkoutMetrics = {
  detectedReps: number;
  validReps: number;
  averageRepDurationMs: number | null;
  formIssues: { ruleId: string; count: number }[];
};

/**
 * The result of the workout hook.
 */
export type UseWorkoutResult = {
  /** The state of the live session. */
  state: WorkoutState;
  /** Start the session. */
  start: () => Promise<void>;
  /** Stop the session and return the metrics of the session. */
  stop: () => Promise<WorkoutSessionUpload | null>;
  /** The metrics of the session so far. */
  metrics: () => WorkoutMetrics;
};

/**
 * The hook that owns a live workout session.
 *
 * The hook owns the camera, the tracker and the speaker. The screen only
 * renders the state it returns, so the business logic stays out of the
 * components.
 */
export function useWorkout(options: UseWorkoutOptions): UseWorkoutResult {
  const { exerciseId, engine, speaker, onComplete } = options;

  const trackerRef = useRef<ExerciseTracker | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const lastRepCountRef = useRef(0);

  const [state, setState] = useState<WorkoutState>(INITIAL_STATE);

  const tracker = useMemo(
    () => createTracker(exerciseId, EXERCISE_PROFILES[exerciseId]),
    [exerciseId],
  );

  useEffect(() => {
    trackerRef.current = tracker;

    return () => {
      trackerRef.current = null;
    };
  }, [tracker]);

  const handleFrame = useCallback(
    (frame: PoseFrame) => {
      const activeTracker = trackerRef.current;

      if (!activeTracker) {
        return;
      }

      if (!frame.landmarks) {
        setState((current) => ({
          ...current,
          quality: "LOW_CONFIDENCE",
          activeRuleIds: [],
          lostFrames: current.lostFrames + 1,
        }));

        return;
      }

      const result = activeTracker.process(frame.landmarks, frame.timestampMs);

      const repCountIncreased = result.reps > lastRepCountRef.current;
      lastRepCountRef.current = result.reps;

      setState((current) => ({
        ...current,
        phase: result.phase,
        quality: result.quality,
        reps: result.reps,
        validReps: result.validReps,
        lastFeedback: result.feedback?.ruleId ?? current.lastFeedback,
        activeRuleIds: result.activeRuleIds,
      }));

      if (result.feedback && speaker) {
        void speaker.speak(result.feedback.ruleId);
      } else if (repCountIncreased && speaker) {
        void speaker.announceRep();
      }
    },
    [speaker],
  );

  const start = useCallback(async () => {
    lastRepCountRef.current = 0;
    startedAtRef.current = Date.now();
    setState({ ...INITIAL_STATE, isTracking: true });

    if (engine) {
      await engine.start(handleFrame);
    }
  }, [engine, handleFrame]);

  const stop = useCallback(async (): Promise<WorkoutSessionUpload | null> => {
    if (engine) {
      await engine.stop();
    }

    if (speaker) {
      await speaker.stop();
    }

    const startedAt = startedAtRef.current;

    if (startedAt === null) {
      setState((current) => ({ ...current, isTracking: false }));

      return null;
    }

    const completedAt = Date.now();
    const reps = trackerRef.current?.reps() ?? [];
    const validReps = reps.filter((rep) => rep.valid);

    const averageRepDurationMs =
      reps.length === 0
        ? null
        : Math.round(
            reps.reduce((total, rep) => total + rep.durationMs, 0) / reps.length,
          );

    const upload: WorkoutSessionUpload = {
      sessionId: `${startedAt}-${exerciseId.toLowerCase()}`,
      startedAt: new Date(startedAt).toISOString(),
      completedAt: new Date(completedAt).toISOString(),
      durationSeconds: Math.max(1, Math.round((completedAt - startedAt) / 1000)),
      exercises: [
        {
          exerciseId,
          sets: 1,
          detectedReps: reps.length,
          validReps: validReps.length,
          ...(averageRepDurationMs === null
            ? {}
            : { averageRepDurationMs }),
          formIssues: trackerRef.current?.formIssueCounts() ?? [],
        },
      ],
      device: {
        platform: "unknown",
        processingMode: "offline_mediapipe",
      },
    };

    setState((current) => ({ ...current, isTracking: false }));

    if (onComplete) {
      await onComplete(upload);
    }

    return upload;
  }, [engine, exerciseId, onComplete, speaker]);

  const metrics = useCallback((): WorkoutMetrics => {
    const reps = trackerRef.current?.reps() ?? [];
    const validReps = reps.filter((rep) => rep.valid);

    return {
      detectedReps: reps.length,
      validReps: validReps.length,
      averageRepDurationMs:
        reps.length === 0
          ? null
          : Math.round(
              reps.reduce((total, rep) => total + rep.durationMs, 0) / reps.length,
            ),
      formIssues: trackerRef.current?.formIssueCounts() ?? [],
    };
  }, []);

  return { state, start, stop, metrics };
}

/**
 * The upload of an exercise, built from the metrics of a session.
 */
export function toExerciseUpload(
  exerciseId: ExerciseId,
  metrics: WorkoutMetrics,
): ExerciseUpload {
  return {
    exerciseId,
    sets: 1,
    detectedReps: metrics.detectedReps,
    validReps: metrics.validReps,
    ...(metrics.averageRepDurationMs === null
      ? {}
      : { averageRepDurationMs: metrics.averageRepDurationMs }),
    formIssues: metrics.formIssues,
  };
}
