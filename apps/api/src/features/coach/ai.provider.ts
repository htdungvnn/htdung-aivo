import { z } from "zod";

import type { AiModelRouter } from "../ai/ai.router";

/**
 * The AI provider of the coach.
 *
 * The AI never produces the numbers of the coach. It receives the structured
 * state that the deterministic engine calculated and turns it into a short
 * explanation in the language of the user.
 *
 * The provider never names a model: it asks the router for the task
 * `COACH.SIMPLE_ANSWER`, and the router resolves the cheapest model that
 * can answer it.
 */

/** The context the AI receives. */
export type CoachSummaryContext = {
  /** The readiness category, as the deterministic engine calculated it. */
  readiness: string;
  /** The readiness score, from 0 to 100. */
  readinessScore: number | null;
  /** The factors that shaped the state. */
  factors: string[];
  /** The missing inputs of the estimate. */
  missingInputs: string[];
  /** The movement quality score, from 0 to 100. */
  movementQualityScore: number | null;
  /** The muscle groups the session trained. */
  trainedMuscleGroups: string[];
  /** The number of repetitions of the session. */
  totalReps: number;
  /** The number of repetitions that met the completion rule. */
  validReps: number;
  /** The language the explanation is written in. */
  locale: "vi" | "en";
};

/** The explanation the AI produced. */
export type CoachSummary = {
  /** The short explanation of the session. */
  message: string;
  /** The one thing the user should do next. */
  nextStep: string;
};

/**
 * The schema of the answer of the model.
 *
 * The output of a model is never an application contract: it is validated
 * before it is used, and an invalid answer is treated as no answer at all.
 */
export const coachSummarySchema = z.object({
  message: z.string().trim().min(1).max(400),
  nextStep: z.string().trim().min(1).max(200),
});

/**
 * The provider of the coach explanation.
 */
export interface CoachAiProvider {
  /**
   * Explain the state of the user.
   *
   * @returns The explanation, or `null` when the model is unavailable.
   */
  summarize(context: CoachSummaryContext): Promise<CoachSummary | null>;
}

/**
 * The instruction the model receives.
 *
 * The instruction forbids the model from producing medical claims, from
 * inventing numbers and from contradicting the state it is given.
 */
const SYSTEM_PROMPT = [
  "You are the coach of AIVO, a fitness and nutrition app for Vietnam.",
  "You explain the state of the user in a short, warm and specific way.",
  "Rules you must never break:",
  "- Never diagnose, never mention a medical condition and never give medical advice.",
  "- Never contradict the readiness category and the numbers you are given.",
  "- Never invent a number that is not in the input.",
  "- Never recommend a supplement, a medicine or a weight loss extreme.",
  "- Answer in the language of the locale, in at most two short sentences.",
].join("\n");

/**
 * The JSON schema the model must answer with.
 */
const COACH_JSON_SCHEMA = {
  type: "object",
  properties: {
    message: { type: "string" },
    nextStep: { type: "string" },
  },
  required: ["message", "nextStep"],
  additionalProperties: false,
} as const;

/**
 * The provider of the coach explanation, backed by the router.
 *
 * The provider only calls the model and validates its answer. It never sends
 * landmarks, video or any other biometric data: the context carries the
 * numbers the deterministic engine calculated and nothing else.
 */
export class CloudflareCoachAiProvider implements CoachAiProvider {
  constructor(private readonly router: AiModelRouter) {}

  async summarize(
    context: CoachSummaryContext,
  ): Promise<CoachSummary | null> {
    const payload = {
      readiness: context.readiness,
      readinessScore: context.readinessScore,
      factors: context.factors,
      missingInputs: context.missingInputs,
      movementQualityScore: context.movementQualityScore,
      trainedMuscleGroups: context.trainedMuscleGroups,
      totalReps: context.totalReps,
      validReps: context.validReps,
    };

    const result = await this.router.run<CoachSummary>({
      feature: "COACH",
      task: "SIMPLE_ANSWER",
      complexity: "LOW",
      capabilities: ["TEXT", "JSON"],
      latency: "NORMAL",
      quality: "LOW",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Explain this workout state in ${context.locale}.\n${JSON.stringify(payload)}`,
        },
      ],
      jsonSchema: COACH_JSON_SCHEMA,
      schema: coachSummarySchema,
    });

    return result.success ? result.data : null;
  }
}
