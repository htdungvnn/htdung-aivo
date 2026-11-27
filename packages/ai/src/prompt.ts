import type { AiFeature, AiTask } from "./types";

/**
 * The prompt layer of AIVO.
 *
 * Every token of a prompt is paid for, so a prompt carries only what the
 * model needs to write its answer: the facts the deterministic engine
 * calculated, in compact JSON, and a short instruction. The layer is the one
 * place that decides how a prompt is shortened:
 *
 *   raw facts → compactFacts (drop empty values, round numbers)
 *             → encodeFacts (JSON without whitespace)
 *             → buildCompactPrompt (one shared rule line + the task)
 *             → the budget of the task caps the answer (max_tokens)
 *
 * Everything here is pure: no clock, no network and no model.
 */

/** The budget of the prompt of a task. */
export type AiPromptBudget = {
  /**
   * The largest estimated input of the task, in tokens.
   *
   * It is a design limit, asserted by the tests of every provider: a
   * prompt that grows past it is a regression.
   */
  maxInputTokens: number;
  /**
   * The largest answer of the task, in tokens.
   *
   * The router sends it to the model as `max_tokens`, so a model never
   * writes more than the feature can show. Zero means the task has no text
   * answer, such as an embedding.
   */
  maxOutputTokens: number;
  /** The number of the turns of a conversation the model may read. */
  maxHistoryTurns?: number;
  /** The largest turn of a conversation, in characters. */
  maxTurnChars?: number;
  /** The largest history of a conversation, in characters. */
  maxHistoryChars?: number;
};

/**
 * The budgets of the prompts, keyed like the policies: `FEATURE.TASK`.
 *
 * The output caps follow what the client shows: a schedule note is one
 * sentence, a coach answer is at most four sentences, a weekly report is a
 * headline, a summary and a few short insights.
 */
export const AI_PROMPT_BUDGETS: Record<string, AiPromptBudget> = {
  "ONBOARDING.EXTRACTION": { maxInputTokens: 300, maxOutputTokens: 150 },
  // Up to 8 unknown foods of a photo in one request, about 35 tokens each.
  "NUTRITION.FOOD_TEXT_RECOGNITION": { maxInputTokens: 250, maxOutputTokens: 320 },
  "NUTRITION.FOOD_IMAGE_RECOGNITION": { maxInputTokens: 150, maxOutputTokens: 400 },
  // Up to 12 foods of a photo, each one with its nutrition and its portion.
  "NUTRITION.FOOD_IMAGE_REESTIMATION": { maxInputTokens: 150, maxOutputTokens: 600 },
  "NUTRITION.MEAL_RECOMMENDATION": { maxInputTokens: 300, maxOutputTokens: 250 },
  "NUTRITION.WEEKLY_MEAL_PLAN": { maxInputTokens: 600, maxOutputTokens: 800 },
  "WORKOUT.PLAN": { maxInputTokens: 300, maxOutputTokens: 300 },
  "WORKOUT.WEEKLY_PLAN": { maxInputTokens: 600, maxOutputTokens: 800 },
  // The one request of the day: up to 3 notes and up to 3 meal slots with
  // 3 options each.
  "SCHEDULE.EXPLANATION": { maxInputTokens: 400, maxOutputTokens: 240 },
  "SCHEDULE.WEEKLY_PLAN": { maxInputTokens: 600, maxOutputTokens: 600 },
  "COACH.INTENT_DETECTION": { maxInputTokens: 150, maxOutputTokens: 40 },
  "COACH.COMPLEX_REASONING": { maxInputTokens: 900, maxOutputTokens: 500 },
  "COACH.CHAT": {
    maxInputTokens: 800,
    maxOutputTokens: 300,
    maxHistoryTurns: 6,
    maxTurnChars: 400,
    maxHistoryChars: 1600,
  },
  "ANALYTICS.INSIGHT_EXPLANATION": { maxInputTokens: 250, maxOutputTokens: 160 },
  "MISSION.PERSONALIZED": { maxInputTokens: 250, maxOutputTokens: 160 },
  "SEARCH.EMBEDDING": { maxInputTokens: 512, maxOutputTokens: 0 },
  "SAFETY.CLASSIFICATION": { maxInputTokens: 300, maxOutputTokens: 20 },
};

/**
 * The budget of the prompt of a feature and a task.
 *
 * @returns The budget, or `null` when the task has none.
 */
export function resolveAiPromptBudget(
  feature: AiFeature,
  task: AiTask,
): AiPromptBudget | null {
  return AI_PROMPT_BUDGETS[`${feature}.${task}`] ?? null;
}

/** A value of the facts of a prompt. */
type Fact =
  | string
  | number
  | boolean
  | null
  | undefined
  | readonly Fact[]
  | { readonly [key: string]: Fact };

/**
 * Remove what carries no information and round the numbers.
 *
 * A `null`, an empty string, an empty list and an empty object say nothing
 * to a model, so they are removed instead of being paid for. A zero and a
 * `false` are facts and stay. Numbers keep one decimal: the model only
 * explains them, it never computes with them.
 */
export function compactFacts(value: Fact): Fact {
  if (value === null || value === undefined) {
    return undefined;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.round(value * 10) / 10 : undefined;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (Array.isArray(value)) {
    const items = (value as readonly Fact[])
      .map((item) => compactFacts(item))
      .filter((item) => item !== undefined);
    return items.length > 0 ? items : undefined;
  }

  const entries = Object.entries(value as Record<string, Fact>)
    .map(([key, item]) => [key, compactFacts(item)] as const)
    .filter(([, item]) => item !== undefined);

  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/**
 * The facts of a prompt as compact JSON.
 */
export function encodeFacts(value: Fact): string {
  return JSON.stringify(compactFacts(value) ?? {});
}

/**
 * Collapse the whitespace of a text and cut it to a length.
 *
 * A cut text ends with an ellipsis, so the model knows it is incomplete.
 */
export function clampText(text: string, maxChars: number): string {
  const collapsed = text.replace(/\s+/g, " ").trim();

  if (collapsed.length <= maxChars) {
    return collapsed;
  }

  return `${collapsed.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`;
}

/**
 * The turns of a conversation that fit the budget.
 *
 * The most recent turns win: every turn is clamped, then the oldest turns
 * are dropped until the history fits.
 */
export function fitHistory<T extends { content: string }>(
  turns: readonly T[],
  budget: { maxTurns: number; maxTurnChars: number; maxChars: number },
): T[] {
  const recent = turns
    .slice(-budget.maxTurns)
    .map((turn) => ({
      ...turn,
      content: clampText(turn.content, budget.maxTurnChars),
    }))
    .filter((turn) => turn.content.length > 0);

  let total = recent.reduce((sum, turn) => sum + turn.content.length, 0);

  while (recent.length > 0 && total > budget.maxChars) {
    const dropped = recent.shift();
    total -= dropped?.content.length ?? 0;
  }

  return recent;
}

/**
 * The rules every prompt of AIVO carries.
 *
 * They are written once, in one short line, instead of a paragraph in every
 * provider.
 *
 * The rules are the contract of the platform, and they are ordered from the
 * strongest to the weakest so that a small model, which reads the beginning
 * of the prompt more reliably than the end, keeps the most important rule:
 *
 * 1. the facts are the only truth, so a model never invents a number;
 * 2. a missing fact is said to be missing, so a model never guesses;
 * 3. the safety rule, so a model never gives medical advice and never
 *    shames a user.
 *
 * The rules are kept short on purpose. The system message of a prompt of
 * AIVO must stay far below the budget of its task, and every word of it is
 * paid for on every call.
 */
const SHARED_RULES =
  "Use only given facts; never invent or change numbers or times. Missing = unknown.";

const SAFETY_RULES = "No medical advice or supplements; no shaming.";

const LANGUAGES: Record<"vi" | "en", string> = {
  vi: "Vietnamese",
  en: "English",
};

/**
 * Build a compact prompt.
 *
 * The prompt is two messages: a system message that carries the role, the
 * rules of the platform, the rules of the task and the language, and a user
 * message that carries the task and the facts of the deterministic engine.
 *
 * The facts travel as compact JSON, and the task travels as one line, so a
 * prompt of AIVO stays far below the budget of its task.
 *
 * @param input.role Who the model is, in a few words, e.g. `coach`.
 * @param input.task What the model must do with the facts.
 * @param input.rules The rules of the task, each one a few words.
 * @param input.facts The facts of the deterministic engine.
 * @param input.locale The language of the answer.
 * @param input.format The shape of the answer, when the task needs one
 * that is not JSON. The default is JSON, because every task of AIVO that
 * calls a model reads a structured answer.
 */
export function buildCompactPrompt(input: {
  role: string;
  task: string;
  rules?: readonly string[];
  facts: Fact;
  locale: "vi" | "en";
  format?: "json" | "text";
}): { system: string; user: string } {
  const format =
    input.format === "text"
      ? `Reply in ${LANGUAGES[input.locale]}, plain text only.`
      : `Reply in ${LANGUAGES[input.locale]}, JSON only.`;

  const system = [
    `You are the ${input.role} of AIVO, a fitness app in Vietnam.`,
    SHARED_RULES,
    SAFETY_RULES,
    ...(input.rules ?? []),
    format,
  ].join(" ");

  return {
    system,
    user: `${input.task}\n${encodeFacts(input.facts)}`,
  };
}
