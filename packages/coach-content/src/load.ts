/**
 * The training load.
 *
 * The load of a session is a deterministic number the server can calculate and
 * compare across sessions. It is an estimate, never a measurement of what
 * happened in the muscles.
 */

import type { ExerciseId } from "@aivo/types";

import { MUSCLE_CONTRIBUTIONS } from "./exercises";

/**
 * The load of a session.
 *
 * The formula is the duration of the session in minutes multiplied by the
 * perceived exertion of the session.
 */
export function calculateSessionLoad(
  durationMinutes: number,
  sessionRpe: number,
): number {
  return durationMinutes * sessionRpe;
}

/**
 * The load of a single exercise.
 *
 * Without a perceived exertion, the load is estimated from the volume of the
 * exercise: the number of valid repetitions, weighted by the duration of a
 * repetition.
 */
export function estimateExerciseLoad(
  validReps: number,
  averageRepDurationMs: number | null,
): number {
  if (validReps <= 0) {
    return 0;
  }

  const secondsPerRep = (averageRepDurationMs ?? 2_500) / 1_000;

  return validReps * secondsPerRep * 6;
}

/**
 * The load of one muscle group.
 *
 * The load of an exercise is distributed over the muscle groups it trains,
 * using the contribution table of the exercise.
 */
export function distributeMuscleLoad(
  exerciseId: ExerciseId,
  exerciseLoad: number,
): Record<string, number> {
  const contributions = MUSCLE_CONTRIBUTIONS[exerciseId] ?? {};
  const distributed: Record<string, number> = {};

  for (const [muscleGroup, contribution] of Object.entries(contributions)) {
    distributed[muscleGroup] = exerciseLoad * contribution;
  }

  return distributed;
}

/**
 * The load of every muscle group of a session.
 */
export function accumulateMuscleLoad(
  exercises: { exerciseId: ExerciseId; load: number }[],
): Record<string, number> {
  const accumulated: Record<string, number> = {};

  for (const exercise of exercises) {
    const distributed = distributeMuscleLoad(exercise.exerciseId, exercise.load);

    for (const [muscleGroup, load] of Object.entries(distributed)) {
      accumulated[muscleGroup] = (accumulated[muscleGroup] ?? 0) + load;
    }
  }

  return accumulated;
}
