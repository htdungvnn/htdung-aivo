import { EXERCISE_CATALOGUE } from "@aivo/coach-content";
import type { MuscleFamily } from "@aivo/coach-content";
import type { ExerciseId } from "@aivo/types";

/**
 * The plan of a training session and the calories it burns.
 *
 * A session of the schedule used to carry only a duration. The engine now
 * fills it with the exercises of the catalog the realtime coach tracks, and
 * estimates its energy with the MET method:
 *
 *   kcal = MET × body weight (kg) × duration (h)
 *
 * The MET values are the moderate efforts of the Compendium of Physical
 * Activities, rounded. They are estimates of a population, not a
 * measurement of the user, and the clients present them as estimates.
 *
 * Everything here is pure: the same input always produces the same plan.
 */

/**
 * The recovery of the user, as the schedule reads it.
 */
export type SessionRecovery = "GOOD" | "MODERATE" | "LOW";

/** What a session trains. */
export type SessionFocus = "LOWER_BODY" | "UPPER_BODY" | "FULL_BODY";

export type { MuscleFamily };

/** An exercise of the catalog. */
export type SessionExercise = {
  families: readonly MuscleFamily[];
  /** 1 is light, 2 is moderate. */
  intensity: 1 | 2;
  /** The metabolic equivalent of a moderate effort. */
  met: number;
  /** The repetitions of a set, or `null` for a held exercise. */
  reps: number | null;
  /** The seconds of a hold, or `null` for a counted exercise. */
  holdSeconds: number | null;
};

/**
 * The exercises of the catalog, in the order the engine prefers them.
 *
 * The order alternates the lower and the upper body, so a full body session
 * never stacks two exercises of the same muscles.
 */
type SessionEffort = Omit<SessionExercise, "families">;

/**
 * The effort of every exercise, in the order the engine prefers them.
 *
 * The families are read from the catalogue of `@aivo/coach-content`, so the
 * plan and the metadata the clients show can never disagree. The exercises
 * added after the first six are appended at the end, so the preference
 * between the first six is unchanged.
 */
const SESSION_EFFORT: Record<ExerciseId, SessionEffort> = {
  SQUAT: { intensity: 2, met: 5, reps: 12, holdSeconds: null },
  PUSH_UP: { intensity: 2, met: 3.8, reps: 10, holdSeconds: null },
  LUNGE: { intensity: 2, met: 4, reps: 10, holdSeconds: null },
  SHOULDER_PRESS: { intensity: 1, met: 3.5, reps: 12, holdSeconds: null },
  PLANK: { intensity: 1, met: 3, reps: null, holdSeconds: 40 },
  BICEP_CURL: { intensity: 1, met: 3.5, reps: 12, holdSeconds: null },
  WALL_SIT: { intensity: 2, met: 3.5, reps: null, holdSeconds: 40 },
  SIT_UP: { intensity: 2, met: 3.8, reps: 15, holdSeconds: null },
  GLUTE_BRIDGE: { intensity: 1, met: 3.5, reps: 12, holdSeconds: null },
  KNEE_PUSH_UP: { intensity: 1, met: 3, reps: 10, holdSeconds: null },
  HIP_HINGE: { intensity: 1, met: 3.5, reps: 12, holdSeconds: null },
  LATERAL_RAISE: { intensity: 1, met: 3.5, reps: 12, holdSeconds: null },
  CALF_RAISE: { intensity: 1, met: 2.8, reps: 15, holdSeconds: null },
  SUPERMAN: { intensity: 1, met: 2.8, reps: null, holdSeconds: 30 },
  TRICEP_DIP: { intensity: 1, met: 3.5, reps: 10, holdSeconds: null },
  INVERTED_ROW: { intensity: 1, met: 3.5, reps: 10, holdSeconds: null },
  SINGLE_LEG_GLUTE_BRIDGE: { intensity: 1, met: 3.5, reps: 12, holdSeconds: null },
  FARMER_CARRY: { intensity: 2, met: 4, reps: null, holdSeconds: 40 },
  TORSO_TWIST: { intensity: 1, met: 2.8, reps: 12, holdSeconds: null },
  JUMPING_JACK: { intensity: 2, met: 8, reps: 20, holdSeconds: null },
  HIGH_KNEES: { intensity: 2, met: 8, reps: 20, holdSeconds: null },
  PLANK_SHOULDER_TAP: { intensity: 1, met: 3, reps: 12, holdSeconds: null },
};

export const SESSION_EXERCISES: Record<ExerciseId, SessionExercise> =
  Object.fromEntries(
    (Object.keys(SESSION_EFFORT) as ExerciseId[]).map((id) => [
      id,
      { families: EXERCISE_CATALOGUE[id].families, ...SESSION_EFFORT[id] },
    ]),
  ) as Record<ExerciseId, SessionExercise>;

const CATALOG_ORDER = Object.keys(SESSION_EXERCISES) as ExerciseId[];

/** The MET of the light activities of the schedule. */
export const ACTIVITY_MET = {
  /** Stretching, mobility and the warm-up. */
  STRETCHING: 2.3,
  /** Walking at a comfortable pace. */
  WALK: 3.5,
} as const;

/** The warm-up of a session long enough to have one. */
export const WARM_UP_MINUTES = 5;

/** A session shorter than this has no warm-up. */
export const WARM_UP_FROM_MINUTES = 20;

/** The time a block of exercise takes, sets and rests included. */
const BLOCK_MINUTES = 8;

/** One exercise of a session. */
export type PlannedExercise = {
  exerciseId: ExerciseId;
  sets: number;
  reps: number | null;
  holdSeconds: number | null;
  minutes: number;
  met: number;
};

/** The warm-up of a session. */
export type PlannedWarmUp = {
  activity: "STRETCHING";
  minutes: number;
  met: number;
};

/** The plan of a session. */
export type SessionPlan = {
  focus: SessionFocus;
  recovery: SessionRecovery;
  warmUp: PlannedWarmUp | null;
  exercises: PlannedExercise[];
};

/**
 * The calories of an activity, in kcal.
 *
 * @returns `null` without a weight: a missing weight is never guessed.
 */
export function caloriesBurned(
  met: number,
  weightKg: number | null,
  minutes: number,
): number | null {
  if (weightKg === null || !Number.isFinite(weightKg) || weightKg <= 0) {
    return null;
  }

  return Math.round(met * weightKg * (Math.max(0, minutes) / 60));
}

/**
 * The focus of the nth training day of the week.
 *
 * The rotation lets the muscles of one session rest during the next one.
 */
export function sessionFocusOf(trainingDayIndex: number): SessionFocus {
  const rotation: SessionFocus[] = ["LOWER_BODY", "UPPER_BODY", "FULL_BODY"];

  return rotation[((trainingDayIndex % 3) + 3) % 3]!;
}

function matchesFocus(exercise: SessionExercise, focus: SessionFocus): boolean {
  if (focus === "FULL_BODY") {
    return true;
  }

  return exercise.families.includes(focus);
}

function setsOf(recovery: SessionRecovery): number {
  return recovery === "LOW" ? 2 : 3;
}

function blockOf(
  exerciseId: ExerciseId,
  recovery: SessionRecovery,
  minutes: number,
): PlannedExercise {
  const exercise = SESSION_EXERCISES[exerciseId];
  const scale = recovery === "LOW" ? 0.75 : 1;

  return {
    exerciseId,
    sets: setsOf(recovery),
    reps: exercise.reps === null ? null : Math.round(exercise.reps * scale),
    holdSeconds:
      exercise.holdSeconds === null
        ? null
        : Math.round(exercise.holdSeconds * scale),
    minutes,
    met: exercise.met,
  };
}

/**
 * The exercises a session may use, the preferred first.
 *
 * - A sore muscle group is avoided, unless nothing else is left.
 * - A low recovery keeps the light exercises only.
 * - The exercises of the focus come before the others.
 */
function candidatesFor(input: {
  focus: SessionFocus;
  recovery: SessionRecovery;
  avoidFamilies?: readonly MuscleFamily[];
  exclude?: readonly ExerciseId[];
}): ExerciseId[] {
  const avoid = new Set(input.avoidFamilies ?? []);
  const exclude = new Set(input.exclude ?? []);

  let pool = CATALOG_ORDER.filter((id) => !exclude.has(id));

  const rested = pool.filter(
    (id) => !SESSION_EXERCISES[id].families.some((family) => avoid.has(family)),
  );
  if (rested.length > 0) {
    pool = rested;
  }

  if (input.recovery === "LOW") {
    const light = pool.filter((id) => SESSION_EXERCISES[id].intensity === 1);
    if (light.length > 0) {
      pool = light;
    }
  }

  const rank = (id: ExerciseId) => {
    const exercise = SESSION_EXERCISES[id];
    const focusRank = matchesFocus(exercise, input.focus) ? 0 : 1;
    const intensityRank = input.recovery === "LOW" ? 0 : 2 - exercise.intensity;

    return focusRank * 10 + intensityRank;
  };

  // `sort` is stable, so the catalog order breaks the ties.
  return [...pool].sort((left, right) => rank(left) - rank(right));
}

/**
 * The exercises of a session.
 *
 * The blocks fill the duration exactly: a warm-up when the session is long
 * enough, then one block of about 8 minutes per exercise, the rest of the
 * minutes going to the first blocks.
 */
export function selectSessionExercises(input: {
  focus: SessionFocus;
  recovery: SessionRecovery;
  durationMinutes: number;
  avoidFamilies?: readonly MuscleFamily[];
}): SessionPlan {
  const duration = Math.max(0, Math.round(input.durationMinutes));
  const warmUp: PlannedWarmUp | null =
    duration >= WARM_UP_FROM_MINUTES
      ? { activity: "STRETCHING", minutes: WARM_UP_MINUTES, met: ACTIVITY_MET.STRETCHING }
      : null;
  const remaining = duration - (warmUp?.minutes ?? 0);

  const candidates = candidatesFor(input);
  const count = Math.max(
    1,
    Math.min(candidates.length, Math.floor(remaining / BLOCK_MINUTES)),
  );
  const chosen = candidates.slice(0, count);

  const base = Math.floor(remaining / chosen.length);
  const extra = remaining - base * chosen.length;

  return {
    focus: input.focus,
    recovery: input.recovery,
    warmUp,
    exercises: chosen.map((id, index) =>
      blockOf(id, input.recovery, base + (index < extra ? 1 : 0)),
    ),
  };
}

/**
 * The calories of a session, in kcal.
 *
 * @returns `null` without a weight.
 */
export function sessionCalories(
  plan: SessionPlan,
  weightKg: number | null,
): number | null {
  if (weightKg === null || !Number.isFinite(weightKg) || weightKg <= 0) {
    return null;
  }

  // The blocks are added before the rounding, so the total never carries
  // the rounding of every block.
  const blocks = [...(plan.warmUp ? [plan.warmUp] : []), ...plan.exercises];
  const exact = blocks.reduce(
    (sum, block) => sum + block.met * weightKg * (block.minutes / 60),
    0,
  );

  return Math.round(exact);
}

/**
 * Replace one exercise of a session.
 *
 * The replacement is never harder and is not already in the session; it
 * trains the same muscles when the catalog has one, and it takes the
 * minutes of the exercise it replaces.
 *
 * @returns The new plan, or `null` when no exercise can replace it.
 */
export function swapExercise(
  plan: SessionPlan,
  exerciseId: ExerciseId,
): SessionPlan | null {
  const index = plan.exercises.findIndex((block) => block.exerciseId === exerciseId);

  if (index === -1) {
    return null;
  }

  const current = SESSION_EXERCISES[exerciseId];
  const used = new Set(plan.exercises.map((block) => block.exerciseId));

  const allowed = CATALOG_ORDER.filter(
    (id) =>
      !used.has(id) && SESSION_EXERCISES[id].intensity <= current.intensity,
  );

  // The same muscles first. When every exercise of those muscles is already
  // in the session, another exercise that is not harder is used.
  const replacement =
    allowed.find((id) =>
      SESSION_EXERCISES[id].families.some((family) =>
        current.families.includes(family),
      ),
    ) ?? allowed[0];

  if (!replacement) {
    return null;
  }

  const exercises = [...plan.exercises];
  exercises[index] = blockOf(replacement, plan.recovery, exercises[index]!.minutes);

  return { ...plan, exercises };
}
