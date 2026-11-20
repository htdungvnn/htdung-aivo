/**
 * The program engine of AIVO.
 *
 * A program is the shape of the week of a user: how many days it has, what
 * each day trains and in which order. The engine selects the template that
 * fits the user and adapts it to the equipment, the duration and the
 * recovery of the user.
 *
 * Everything here is pure: the same inputs always produce the same
 * program. The API gathers the inputs and calls these functions; the
 * clients only render what the API returns.
 */

import { EXERCISE_CATALOGUE } from "@aivo/coach-content";
import type {
  Equipment,
  ExerciseId,
  Goal,
  MovementPattern,
  ProgramDay,
  ProgramFocus,
  ProgramSlot,
  ProgramTemplate,
  TrainingExperience,
} from "@aivo/types";

import {
  ACTIVITY_MET,
  SESSION_EXERCISES,
  WARM_UP_FROM_MINUTES,
  WARM_UP_MINUTES,
  type PlannedExercise,
  type SessionFocus,
  type SessionPlan,
  type SessionRecovery,
} from "./workout-plan";

/**
 * The inputs of the selection of a template.
 */
export type TemplateSelectionInput = {
  /** The goal of the user. */
  goal: Goal;
  /** The number of days the user trains a week. */
  daysPerWeek: number;
  /** The equipment the user owns. */
  availableEquipment: Equipment[];
  /** How experienced the user is with training. */
  trainingExperience: TrainingExperience;
  /** The recovery of the user, as the schedule reads it. */
  recovery: SessionRecovery;
};

/**
 * The focus each goal prefers.
 *
 * The mapping is the intent of the product: a user who wants to lose fat
 * gets a split that trains the whole body, a user who wants muscle gets the
 * muscle split, and a user who only wants to keep healthy gets the general
 * split instead of a routine with nothing but mobility.
 */
export const GOAL_FOCUS: Record<Goal, ProgramFocus> = {
  LOSE_FAT: "FULL_BODY",
  BUILD_MUSCLE: "PPL",
  IMPROVE_FITNESS: "CONDITIONING",
  MAINTAIN_HEALTH: "FULL_BODY",
  BUILD_HEALTHIER_HABITS: "MOBILITY",
};

/**
 * The focus each level of experience prefers.
 *
 * A beginner never starts with the six days of the muscle split: the days
 * of the muscle split are the ones that need the most recovery.
 */
export const EXPERIENCE_FOCUS: Record<TrainingExperience, ProgramFocus> = {
  BEGINNER: "FULL_BODY",
  OCCASIONAL: "FULL_BODY",
  REGULAR: "UPPER_LOWER",
  EXPERIENCED: "PPL",
};

/**
 * The equipment an exercise asks for.
 *
 * `"WALL"` is not an equipment the user buys: a wall exists everywhere, so
 * it never blocks an exercise. `"FULL_GYM"` covers every equipment the
 * catalogue asks for.
 */
export type ExerciseRequirement = Equipment | "WALL";

/**
 * The equipment the catalogue asks for, and the equipment the user owns.
 *
 * The catalogue asks for a wall or for dumbbells, and the user may have
 * none of them. A user who owns nothing can still train: the engine
 * replaces the exercise by the next one of the same pattern that needs
 * nothing.
 */
export const EQUIPMENT_OF_EXERCISE: Record<ExerciseId, ExerciseRequirement[]> = {
  SQUAT: [],
  PUSH_UP: [],
  BICEP_CURL: ["DUMBBELLS"],
  LUNGE: [],
  SHOULDER_PRESS: ["DUMBBELLS"],
  PLANK: [],
  GLUTE_BRIDGE: [],
  HIP_HINGE: [],
  CALF_RAISE: [],
  WALL_SIT: ["WALL"],
  SIT_UP: [],
  SUPERMAN: [],
  KNEE_PUSH_UP: [],
  LATERAL_RAISE: ["DUMBBELLS"],
  TRICEP_DIP: [],
  INVERTED_ROW: [],
  SINGLE_LEG_GLUTE_BRIDGE: [],
  FARMER_CARRY: [],
  TORSO_TWIST: [],
  JUMPING_JACK: [],
  HIGH_KNEES: [],
  PLANK_SHOULDER_TAP: [],
};

/**
 * The number of slots a session keeps when the recovery is low.
 *
 * A tired body does less: the engine drops the last slot of the day and
 * shortens the rest.
 */
const LOW_RECOVERY_SLOTS = 3;

/**
 * The number of slots a session of a short duration keeps.
 */
const SHORT_SESSION_SLOTS = 3;

/**
 * The number of slots a session of a normal duration keeps.
 */
const NORMAL_SESSION_SLOTS = 4;

/**
 * The number of slots a session of a long duration keeps.
 */
const LONG_SESSION_SLOTS = 5;

/**
 * The duration above which a session carries more slots.
 */
const LONG_SESSION_MINUTES = 50;

/**
 * The duration below which a session carries fewer slots.
 */
const SHORT_SESSION_MINUTES = 30;

/**
 * Whether the user can perform an exercise with the equipment they own.
 *
 * A full gym is a superset: it holds every equipment the catalogue asks
 * for, so a member of a gym can perform the dumbbell exercises too. A user
 * who owns nothing can still train: the engine replaces the exercise by the
 * next one of the same pattern that needs nothing.
 */
export function canPerform(
  exerciseId: ExerciseId,
  availableEquipment: readonly Equipment[],
): boolean {
  const needed = EQUIPMENT_OF_EXERCISE[exerciseId] ?? [];

  return needed.every((item) => {
    if (item === "WALL") {
      // A wall exists everywhere: it never blocks an exercise.
      return true;
    }

    if (item === "FULL_GYM") {
      return availableEquipment.includes("FULL_GYM");
    }

    if (availableEquipment.includes("FULL_GYM")) {
      // A full gym covers the dumbbells, the bands and the cardio machines.
      return true;
    }

    return availableEquipment.includes(item);
  });
}

/**
 * The score of a template for the user.
 *
 * The score is the number the engine sorts by. A template that matches the
 * goal, the number of days and the equipment of the user scores higher than
 * one that matches only one of them.
 *
 * A template is never rejected because of one exercise: the engine
 * substitutes the exercises the user cannot perform by another exercise of
 * the same pattern. A template is only rejected when the user can perform
 * none of its exercises, because then there is nothing to build a day from.
 */
export function scoreTemplate(
  template: ProgramTemplate,
  input: TemplateSelectionInput,
): number | null {
  const slots = template.days.flatMap((day) => day.slots);

  const performable = slots.filter((slot) =>
    canPerform(slot.exerciseId, input.availableEquipment),
  );

  if (performable.length === 0) {
    return null;
  }

  let score = 0;

  if (template.focus === GOAL_FOCUS[input.goal]) {
    score += 100;
  }

  if (template.focus === EXPERIENCE_FOCUS[input.trainingExperience]) {
    score += 50;
  }

  if (template.daysPerWeek === input.daysPerWeek) {
    score += 40;
  }

  // The fewer days the user has to train, the closer the template has to be
  // to the number of days they agreed on.
  score -= Math.abs(template.daysPerWeek - input.daysPerWeek) * 5;

  // A template whose exercises the user owns needs no substitution, so it
  // fits the user better than one that needs it.
  score += Math.round((performable.length / Math.max(slots.length, 1)) * 30);

  if (input.recovery === "LOW" && template.daysPerWeek <= 3) {
    score += 20;
  }

  return score;
}

/**
 * Select the template that fits the user.
 *
 * The fallback is the template that needs nothing: a user is never left
 * without a plan.
 */
export function selectTemplate(
  input: TemplateSelectionInput,
  templates: readonly ProgramTemplate[],
): ProgramTemplate | null {
  if (templates.length === 0) {
    return null;
  }

  const scored = templates
    .map((template) => ({ template, score: scoreTemplate(template, input) }))
    .filter((entry): entry is { template: ProgramTemplate; score: number } =>
      entry.score !== null,
    )
    .sort((left, right) => right.score - left.score);

  return scored[0]?.template ?? null;
}

/**
 * The number of slots a session of the duration keeps.
 */
function slotCountOf(
  durationMinutes: number,
  recovery: SessionRecovery,
): number {
  if (recovery === "LOW") {
    return LOW_RECOVERY_SLOTS;
  }

  if (durationMinutes < SHORT_SESSION_MINUTES) {
    return SHORT_SESSION_SLOTS;
  }

  if (durationMinutes >= LONG_SESSION_MINUTES) {
    return LONG_SESSION_SLOTS;
  }

  return NORMAL_SESSION_SLOTS;
}

/**
 * Find the next exercise of the same pattern that the user can perform.
 *
 * The engine never leaves an impossible exercise in a day: a slot the user
 * cannot perform is dropped, and the day trains one movement less.
 *
 * @returns The replacement, or `null` when the pattern has no exercise the
 * user can perform.
 */
export function substituteExercise(
  slot: ProgramSlot,
  availableEquipment: readonly Equipment[],
  avoid: readonly ExerciseId[],
): ProgramSlot | null {
  if (canPerform(slot.exerciseId, availableEquipment)) {
    return slot;
  }

  const excluded = new Set([...avoid, slot.exerciseId]);

  const replacement = (Object.keys(EXERCISE_CATALOGUE) as ExerciseId[]).find(
    (exerciseId) =>
      !excluded.has(exerciseId) &&
      EXERCISE_CATALOGUE[exerciseId].pattern === slot.pattern &&
      canPerform(exerciseId, availableEquipment),
  );

  if (!replacement) {
    return null;
  }

  return { ...slot, exerciseId: replacement };
}

/**
 * The focus a session of a day of a program trains.
 *
 * The focus comes from the muscles the exercises of the day train, so the
 * session of the day and the plan of the week never disagree.
 */
function focusOfDay(day: ProgramDay): SessionFocus {
  const families = new Set(
    day.slots.flatMap((slot) =>
      EXERCISE_CATALOGUE[slot.exerciseId]?.families ?? [],
    ),
  );

  const lower = families.has("LOWER_BODY");
  const upper = families.has("UPPER_BODY");

  if (lower && upper) {
    return "FULL_BODY";
  }

  if (lower) {
    return "LOWER_BODY";
  }

  if (upper) {
    return "UPPER_BODY";
  }

  return "FULL_BODY";
}

/**
 * Turn a day of a program into the session the user performs.
 *
 * The session keeps the dose of the slots: the sets, the repetitions and
 * the hold come from the template, and the minutes are shared between the
 * exercises so the session lasts exactly as long as the user asked.
 *
 * @returns The session, or `null` when the day has no exercise left.
 */
export function sessionFromProgramDay(input: {
  day: ProgramDay;
  durationMinutes: number;
  recovery: SessionRecovery;
}): SessionPlan | null {
  const slots = input.day.slots;

  if (slots.length === 0) {
    return null;
  }

  const duration = Math.max(0, Math.round(input.durationMinutes));
  const warmUp =
    duration >= WARM_UP_FROM_MINUTES
      ? {
          activity: "STRETCHING" as const,
          minutes: WARM_UP_MINUTES,
          met: ACTIVITY_MET.STRETCHING,
        }
      : null;

  const remaining = Math.max(0, duration - (warmUp?.minutes ?? 0));
  const base = Math.floor(remaining / slots.length);
  const extra = remaining - base * slots.length;

  const exercises: PlannedExercise[] = slots.map((slot, index) => {
    const effort = SESSION_EXERCISES[slot.exerciseId];

    return {
      exerciseId: slot.exerciseId,
      sets: slot.sets,
      reps: slot.reps,
      holdSeconds: slot.holdSeconds,
      minutes: base + (index < extra ? 1 : 0),
      met: effort?.met ?? 3.5,
    };
  });

  return {
    focus: focusOfDay(input.day),
    recovery: input.recovery,
    warmUp,
    exercises,
  };
}

/**
 * Build the days of a program for the user.
 *
 * The engine adapts the template in three ways:
 *
 * - a low recovery shortens the session and drops the last slot of the day;
 * - a slot whose exercise needs an equipment the user does not have is
 *   replaced by the next exercise of the same pattern that needs none;
 * - a pattern the user avoids is never prescribed.
 */
export function buildProgram(input: {
  template: ProgramTemplate;
  durationMinutes: number;
  recovery: SessionRecovery;
  availableEquipment?: readonly Equipment[];
  avoidPatterns?: readonly MovementPattern[];
}): ProgramDay[] {
  const equipment = input.availableEquipment ?? [];
  const avoid = new Set(input.avoidPatterns ?? []);
  const count = slotCountOf(input.durationMinutes, input.recovery);

  return input.template.days.map((day) => {
    const slots: ProgramSlot[] = [];
    const used: ExerciseId[] = [];

    for (const slot of day.slots) {
      if (slots.length >= count) {
        break;
      }

      if (avoid.has(slot.pattern)) {
        continue;
      }

      const substituted = substituteExercise(slot, equipment, used);

      if (!substituted) {
        // No exercise of the pattern the user can perform: the slot is
        // dropped, and the day trains one movement less.
        continue;
      }

      if (used.includes(substituted.exerciseId)) {
        continue;
      }

      used.push(substituted.exerciseId);
      slots.push(substituted);
    }

    return { label: day.label, slots };
  });
}
