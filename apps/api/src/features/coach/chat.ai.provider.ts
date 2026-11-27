import {
  buildCompactPrompt,
  clampText,
  fitHistory,
  resolveAiPromptBudget,
} from "@aivo/ai";
import { z } from "zod";

import type { AiModelRouter } from "../ai/ai.router";

/**
 * The AI provider of the chat of the coach.
 *
 * The chat is a conversation. The model receives the recent messages of the
 * conversation and the facts the deterministic engine calculated about the
 * user, and it writes the answer.
 *
 * The rule of the feature is the rule of the whole platform: the model never
 * produces a number. Every number of the answer comes from the context, and
 * the context is built by the server from the owning domains.
 */

/**
 * The facts the coach knows about the user.
 *
 * The context carries the numbers the deterministic engine calculated and
 * nothing else. It never carries a landmark, a video, a heart rate or any
 * other biometric signal.
 */
export type CoachChatContext = {
  /** The goal the user is training for. */
  goal: string | null;
  /** The weight of the user, in kilograms, when it was measured. */
  weightKg: number | null;
  /** The height of the user, in centimeters, when it was measured. */
  heightCm: number | null;
  /** The category of the readiness of the user. */
  readiness: string | null;
  /** The readiness score, from 0 to 100. */
  readinessScore: number | null;
  /** The number of the sessions of the last seven days. */
  sessionsLastWeek: number | null;
  /** The minutes trained during the last seven days. */
  minutesLastWeek: number | null;
  /** The calories the user consumed today. */
  consumedCalories: number | null;
  /** The calorie target of the day. */
  calorieTarget: number | null;
  /** The protein the user consumed today, in grams. */
  consumedProteinGrams: number | null;
  /** The protein target of the day, in grams. */
  proteinTargetGrams: number | null;
  /** The language the answer is written in. */
  locale: "vi" | "en";
};

/**
 * One turn of the conversation.
 */
export type CoachChatTurn = {
  role: "user" | "coach";
  content: string;
};

/** The answer the AI produced. */
export type CoachChatAnswer = {
  /** The answer of the coach. */
  content: string;
  /**
   * The feature the answer leads to.
   *
   * It is a fact about the answer, never a route the client guesses: the
   * client renders the destination the server names.
   */
  action: "none" | "plan" | "nutrition" | "progress" | "profile";
};

/**
 * The schema of the answer of the model.
 *
 * The output of a model is never an application contract: it is validated
 * before it is used, and an invalid answer is treated as no answer at all.
 */
export const coachChatAnswerSchema = z.object({
  content: z.string().trim().min(1).max(1200),
  action: z
    .enum(["none", "plan", "nutrition", "progress", "profile"])
    .default("none"),
});

/**
 * The provider of the chat of the coach.
 */
export interface CoachChatAiProvider {
  /**
   * Answer a question of the user.
   *
   * @returns The answer, or `null` when the model is unavailable.
   */
  answer(input: {
    question: string;
    history: CoachChatTurn[];
    context: CoachChatContext;
    /** The owner of the request, for the usage log. Never sent to a model. */
    userId?: string | null;
  }): Promise<CoachChatAnswer | null>;
}

/** The version of the prompt, recorded with the usage. */
export const COACH_CHAT_PROMPT_VERSION = "coach-chat-v2";

/** The longest question the model reads, in characters. */
const MAX_QUESTION_CHARS = 600;

/**
 * Build the messages of a turn of the chat.
 *
 * The conversation is the expensive part of a chat: every turn is paid for
 * again on every question. Only the most recent turns travel, each one
 * clamped, and the facts travel once, compacted, with the question.
 *
 * The answer is read by the interface, so it asks for a shape the interface
 * can render: the sentence first, then the action, and nothing else. A model
 * that answers with a paragraph and a trailing remark is a model whose
 * answer has to be cut again on the client.
 */
export function buildCoachChatMessages(input: {
  question: string;
  history: CoachChatTurn[];
  context: CoachChatContext;
}): { role: "system" | "user" | "assistant"; content: string }[] {
  const budget = resolveAiPromptBudget("COACH", "CHAT");
  const { locale, ...facts } = input.context;

  const prompt = buildCompactPrompt({
    role: "coach",
    task: `Q: ${clampText(input.question, MAX_QUESTION_CHARS)}`,
    rules: [
      "Answer Q first, then 1 concrete step using the user's numbers. Max 4 short sentences.",
      "A fact not listed is unknown: say so. action: the app section the answer leads to.",
    ],
    facts,
    locale,
  });

  const history = fitHistory(input.history, {
    maxTurns: budget?.maxHistoryTurns ?? 6,
    maxTurnChars: budget?.maxTurnChars ?? 400,
    maxChars: budget?.maxHistoryChars ?? 1600,
  });

  return [
    { role: "system", content: prompt.system },
    ...history.map((turn) => ({
      role: turn.role === "user" ? ("user" as const) : ("assistant" as const),
      content: turn.content,
    })),
    { role: "user", content: prompt.user },
  ];
}

/**
 * The JSON schema the model must answer with.
 */
const COACH_CHAT_JSON_SCHEMA = {
  type: "object",
  properties: {
    content: { type: "string" },
    action: {
      type: "string",
      enum: ["none", "plan", "nutrition", "progress", "profile"],
    },
  },
  required: ["content", "action"],
  additionalProperties: false,
} as const;

/**
 * The provider of the chat of the coach, backed by the router.
 *
 * The provider only calls the model and validates its answer. It never sends
 * a landmark, a video or any other biometric data: the context carries the
 * numbers the deterministic engine calculated and nothing else.
 */
export class CloudflareCoachChatAiProvider implements CoachChatAiProvider {
  constructor(private readonly router: AiModelRouter) {}

  async answer(input: {
    question: string;
    history: CoachChatTurn[];
    context: CoachChatContext;
    userId?: string | null;
  }): Promise<CoachChatAnswer | null> {
    const messages = buildCoachChatMessages(input);

    const result = await this.router.run<CoachChatAnswer>({
      feature: "COACH",
      task: "CHAT",
      complexity: "MEDIUM",
      capabilities: ["TEXT", "JSON"],
      latency: "NORMAL",
      quality: "NORMAL",
      messages,
      jsonSchema: COACH_CHAT_JSON_SCHEMA,
      schema: coachChatAnswerSchema,
      promptVersion: COACH_CHAT_PROMPT_VERSION,
      userId: input.userId ?? null,
    });

    return result.success ? result.data : null;
  }
}
