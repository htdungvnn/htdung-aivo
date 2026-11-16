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
  }): Promise<CoachChatAnswer | null>;
}

/**
 * The instruction the model receives.
 *
 * The instruction forbids the model from producing medical claims, from
 * inventing a number and from contradicting the facts it is given.
 */
const SYSTEM_PROMPT = [
  "You are the coach of AIVO, a fitness and nutrition app for Vietnam.",
  "You answer the questions of the user about their training, their food and their progress.",
  "Rules you must never break:",
  "- Never diagnose, never mention a medical condition and never give medical advice.",
  "- Never invent a number: use only the numbers of the facts you are given, and say that a value is missing when it is.",
  "- Never contradict the facts you are given.",
  "- Never recommend a supplement, a medicine or a weight loss extreme.",
  "- Keep the answer short: at most four sentences, and no list of more than three points.",
  "- Answer in the language of the locale.",
].join("\n");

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
  }): Promise<CoachChatAnswer | null> {
    const messages = [
      { role: "system" as const, content: SYSTEM_PROMPT },
      ...input.history.map((turn) => ({
        role: turn.role === "user" ? ("user" as const) : ("assistant" as const),
        content: turn.content,
      })),
      {
        role: "user" as const,
        content: `These are the facts about the user:\n${JSON.stringify(input.context)}\n\nQuestion: ${input.question}`,
      },
    ];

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
      expectedOutputTokens: 400,
    });

    return result.success ? result.data : null;
  }
}
