import type { ExerciseId, ExerciseMuscleTarget } from "@aivo/types";
import { EXERCISE_CATALOGUE } from "@aivo/coach-content";

/**
 * The muscle targets of an exercise.
 *
 * The catalogue of the exercises says how much an exercise trains each
 * muscle group. The guide shows the muscles that carry the movement, and the
 * share of a muscle is its weight divided by the weight of those muscles, so
 * the shares the user reads always add up to one hundred percent.
 *
 * The order is the order of the catalogue: the main muscle of the exercise
 * comes first.
 */

/**
 * The number of muscles the guide shows.
 *
 * The guide shows the muscles that carry the movement. A muscle that the
 * exercise only stabilises is trained, but it is not what the user is
 * looking for, so it stays out of the list.
 */
export const TARGET_MUSCLE_COUNT = 3;

/**
 * The smallest share a muscle needs to be shown.
 *
 * A muscle below the share is not part of the headline of the exercise.
 */
export const MINIMUM_TARGET_SHARE = 0.1;

/**
 * A muscle of an exercise and the weight the catalogue gives it.
 */
type WeightedMuscle = {
  muscleGroup: string;
  weight: number;
};

/**
 * The muscle groups an exercise trains, with the share of the exercise on
 * each of them.
 *
 * @returns The muscles, the main one first, or an empty list when the
 * exercise is not tracked by the coach.
 */
export function exerciseTargetMuscles(
  exerciseId: ExerciseId,
): ExerciseMuscleTarget[] {
  const metadata = EXERCISE_CATALOGUE[exerciseId];

  // The catalogue knows every exercise the coach tracks, so an exercise that
  // is not in it has no muscle to show.
  if (!metadata) {
    return [];
  }

  const muscles: WeightedMuscle[] = Object.entries(metadata.muscles)
    .filter((entry): entry is [string, number] => typeof entry[1] === "number")
    .map(([muscleGroup, weight]) => ({ muscleGroup, weight }))
    .sort((left, right) => right.weight - left.weight);

  const total = sumOf(muscles);

  if (total <= 0) {
    return [];
  }

  // The headline of the exercise is the set of muscles that carry the
  // movement. The share of a muscle is read against the whole exercise, so
  // a muscle that only stabilises it stays out of the list.
  const headline = muscles
    .filter((muscle) => muscle.weight / total >= MINIMUM_TARGET_SHARE)
    .slice(0, TARGET_MUSCLE_COUNT);

  const headlineTotal = sumOf(headline);

  if (headlineTotal <= 0) {
    return [];
  }

  return headline.map((muscle) => ({
    muscleGroup: muscle.muscleGroup,
    share: muscle.weight / headlineTotal,
  }));
}

/**
 * The sum of the weights of a list of muscles.
 */
function sumOf(muscles: readonly WeightedMuscle[]): number {
  return muscles.reduce((sum, muscle) => sum + muscle.weight, 0);
}
