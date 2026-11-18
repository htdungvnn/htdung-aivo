import { buildCompactPrompt, clampText } from "@aivo/ai";
import { z } from "zod";

import type { AiModelRouter } from "../ai/ai.router";

/**
 * The AI provider of the schedule.
 *
 * The AI never produces a time, a duration or a day of the schedule. The
 * deterministic engine plans the day; the model only writes one short note
 * per important activity of that day, from the context of the day.
 *
 * One request covers the whole day. The notes of a day used to cost one
 * request per activity, each one repeating the same instruction and the same
 * context, and the week view paid for seven days at once.
 *
 * The provider never names a model: it asks the router for the task
 * `SCHEDULE.EXPLANATION`, and the router resolves the cheapest model that
 * can answer it.
 */

/** An activity of the day the model writes a note for. */
export type ScheduleDayAiItem = {
  id: string;
  type: string;
  /** The start of the activity, as `HH:mm`. */
  startTime: string;
  durationMinutes: number;
  /** The code of the reason of the deterministic engine. */
  reason: string;
};

/** The context of the day the model receives. */
export type ScheduleDayAiContext = {
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  /** The state of the recovery of the user. */
  recovery: "GOOD" | "MODERATE" | "LOW";
  /** The number of sessions the user planned in the week. */
  workoutsPerWeek: number;
  /** The preferred moment of the user. */
  preferredWorkoutTime: string;
  /** The activities that get a note, at most a few. */
  items: ScheduleDayAiItem[];
  /**
   * The meal slots whose dish the model picks, each with the short list of
   * the engine. The model only picks; it never writes a dish or a number.
   */
  meals?: ScheduleDayAiMeal[];
  /** The language of the notes. */
  locale: "vi" | "en";
};

/** A meal slot the model picks a dish for. */
export type ScheduleDayAiMeal = {
  itemId: string;
  slot: string;
  options: { mealId: string; name: string; calories: number; protein: number }[];
};

/** What the AI wrote, keyed by the identifier of the activity. */
export type ScheduleDayAiContent = {
  notes: Record<string, string>;
  /** The dish picked for a meal slot, by the identifier of the activity. */
  meals?: Record<string, string>;
};

/** The longest note, in characters. */
const MAX_NOTE_CHARS = 200;

/**
 * The schema of the answer of the model.
 *
 * The activities are numbered from 1 in the prompt instead of being named by
 * their identifiers, because an identifier costs a dozen tokens each way.
 */
export const scheduleDayAiAnswerSchema = z.object({
  notes: z
    .array(
      z.object({
        n: z.number().int().min(1),
        text: z.string().trim().min(1).max(400),
      }),
    )
    .max(5),
  /** The option `o` picked for the meal slot `s`, both numbered from 1. */
  meals: z
    .array(z.object({ s: z.number().int().min(1), o: z.number().int().min(1) }))
    .max(5)
    .default([]),
});

type ScheduleDayAiAnswer = z.infer<typeof scheduleDayAiAnswerSchema>;

/**
 * The JSON schema the model must answer with.
 */
const SCHEDULE_DAY_JSON_SCHEMA = {
  type: "object",
  properties: {
    notes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          n: { type: "integer" },
          text: { type: "string" },
        },
        required: ["n", "text"],
        additionalProperties: false,
      },
    },
    meals: {
      type: "array",
      items: {
        type: "object",
        properties: {
          s: { type: "integer" },
          o: { type: "integer" },
        },
        required: ["s", "o"],
        additionalProperties: false,
      },
    },
  },
  required: ["notes", "meals"],
  additionalProperties: false,
} as const;

/** The version of the prompt, recorded with the usage. */
export const SCHEDULE_DAY_PROMPT_VERSION = "schedule-day-v1";

/**
 * Build the prompt of a day.
 *
 * The activities travel as tuples, `[n, type, start, minutes, reason]`,
 * which is the shortest form a model still reads reliably.
 */
export function buildScheduleDayPrompt(context: ScheduleDayAiContext): {
  system: string;
  user: string;
} {
  const meals = context.meals ?? [];

  return buildCompactPrompt({
    role: "schedule writer",
    task: [
      "notes: 1 short sentence per item n, why it sits at that time today. items=[n,type,start,min,reason]",
      ...(meals.length > 0
        ? ["meals: for each slot s pick the option o that suits today best. meals=[s,slot,[[o,name,kcal,protein]]]"]
        : []),
    ].join("\n"),
    rules: ["Max 1 sentence per note. Pick only listed options."],
    facts: {
      recovery: context.recovery,
      workoutsPerWeek: context.workoutsPerWeek,
      preferred: context.preferredWorkoutTime,
      items: context.items.map((item, index) => [
        index + 1,
        item.type,
        item.startTime,
        item.durationMinutes,
        item.reason,
      ]),
      meals: meals.map((meal, index) => [
        index + 1,
        meal.slot,
        meal.options.map((option, optionIndex) => [
          optionIndex + 1,
          option.name,
          Math.round(option.calories),
          Math.round(option.protein),
        ]),
      ]),
    },
    locale: context.locale,
  });
}

/**
 * Map the numbered notes of the model back onto the activities.
 *
 * A note for a number that is not an activity of the day is dropped.
 */
export function notesByItem(
  context: ScheduleDayAiContext,
  answer: ScheduleDayAiAnswer,
): Record<string, string> {
  const notes: Record<string, string> = {};

  for (const note of answer.notes) {
    const item = context.items[note.n - 1];
    if (item && notes[item.id] === undefined) {
      notes[item.id] = clampText(note.text, MAX_NOTE_CHARS);
    }
  }

  return notes;
}

/**
 * Map the numbered picks of the model back onto the meal activities.
 *
 * A pick of a slot or of an option that does not exist is dropped: the model
 * can only choose among the dishes the engine offered.
 */
export function picksByItem(
  context: ScheduleDayAiContext,
  answer: ScheduleDayAiAnswer,
): Record<string, string> {
  const picks: Record<string, string> = {};
  const meals = context.meals ?? [];

  for (const pick of answer.meals) {
    const meal = meals[pick.s - 1];
    const option = meal?.options[pick.o - 1];

    if (meal && option && picks[meal.itemId] === undefined) {
      picks[meal.itemId] = option.mealId;
    }
  }

  return picks;
}

/**
 * The provider of the notes of the schedule.
 */
export interface ScheduleAiProvider {
  /**
   * Write the notes of the important activities of a day.
   *
   * @returns The notes, or `null` when the model is unavailable.
   */
  explainDay(
    context: ScheduleDayAiContext,
    /** The owner of the request, for the usage log. Never sent to a model. */
    userId?: string | null,
  ): Promise<ScheduleDayAiContent | null>;
}

/**
 * The provider of the notes of the schedule, backed by the router.
 *
 * The provider never sends a measurement, a weight or any other sensitive
 * datum: the context carries the codes the deterministic engine calculated
 * and nothing else.
 */
export class CloudflareScheduleAiProvider implements ScheduleAiProvider {
  constructor(private readonly router: AiModelRouter) {}

  async explainDay(
    context: ScheduleDayAiContext,
    userId?: string | null,
  ): Promise<ScheduleDayAiContent | null> {
    if (context.items.length === 0 && (context.meals ?? []).length === 0) {
      return null;
    }

    const prompt = buildScheduleDayPrompt(context);

    const result = await this.router.run<ScheduleDayAiAnswer>({
      feature: "SCHEDULE",
      task: "EXPLANATION",
      complexity: "LOW",
      capabilities: ["TEXT", "JSON"],
      latency: "NORMAL",
      quality: "LOW",
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
      jsonSchema: SCHEDULE_DAY_JSON_SCHEMA,
      schema: scheduleDayAiAnswerSchema,
      promptVersion: SCHEDULE_DAY_PROMPT_VERSION,
      userId: userId ?? null,
    });

    if (!result.success || !result.data) {
      return null;
    }

    const notes = notesByItem(context, result.data);
    const meals = picksByItem(context, result.data);

    return Object.keys(notes).length > 0 || Object.keys(meals).length > 0
      ? { notes, meals }
      : null;
  }
}
