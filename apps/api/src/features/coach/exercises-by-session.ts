import type { WorkoutExerciseRow } from "../../db/types";

/**
 * The exercises of a session, grouped by the session they belong to.
 *
 * The exercises of many sessions are read in one query, and the reader of the
 * rows needs them per session. The grouping is done once, here, so that
 * three services of the API group them the same way.
 *
 * A session without an exercise is simply absent from the map: the caller
 * reads an empty list for it.
 */
export function groupExercisesBySession(
  exercises: readonly WorkoutExerciseRow[],
): Map<string, WorkoutExerciseRow[]> {
  const bySession = new Map<string, WorkoutExerciseRow[]>();

  for (const exercise of exercises) {
    const list = bySession.get(exercise.sessionId);

    if (list) {
      list.push(exercise);
      continue;
    }

    bySession.set(exercise.sessionId, [exercise]);
  }

  return bySession;
}
