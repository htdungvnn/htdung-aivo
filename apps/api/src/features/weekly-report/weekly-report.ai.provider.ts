import { z } from "zod";

import type {
  WeeklyImprovementKind,
  WeeklyInsightKind,
} from "@aivo/types";

/**
 * The AI provider of the weekly report.
 *
 * The AI never produces a number of the report. It receives the structured
 * state that the deterministic engine calculated and rewrites the wording of
 * the content only: the headline, the summary, the explanations and the
 * suggestion. It never adds an insight, never removes one and never changes
 * a figure.
 */

/** The context the AI receives. */
export type WeeklyReportAiContext = {
  /** The first day of the week, as `YYYY-MM-DD`. */
  periodStart: string;
  /** The last day of the week, as `YYYY-MM-DD`. */
  periodEnd: string;
  /** The number of sessions that were completed. */
  completedSessions: number;
  /** The number of sessions that were planned. */
  plannedSessions: number | null;
  /** The number of sessions of the week before. */
  previousCompletedSessions: number | null;
  /** The average calories of the days that carry data. */
  averageCalories: number | null;
  /** The daily calorie target. */
  targetCalories: number | null;
  /** The average protein of the days that carry data, in grams. */
  averageProteinGrams: number | null;
  /** The daily protein target, in grams. */
  targetProteinGrams: number | null;
  /** The number of days that carry nutrition data. */
  loggedDays: number;
  /** The number of missions that were completed. */
  completedMissions: number;
  /** The number of missions the week offered. */
  totalMissions: number;
  /** The current streak, in days. */
  currentStreak: number;
  /** The share of the goal that was reached, from 0 to 1. */
  goalProgressPercent: number | null;
  /** The consistency score of the week, from 0 to 100. */
  score: number | null;
  /** The kinds of the insights the engine selected. */
  insightKinds: WeeklyInsightKind[];
  /** The kind of the improvement area the engine selected. */
  improvementKind: WeeklyImprovementKind | null;
  /** The language the report is written in. */
  locale: "vi" | "en";
};

/** The wording the AI produced. */
export type WeeklyReportAiContent = {
  /** The headline of the report. */
  headline: string;
  /** The summary of the week. */
  summary: string;
  /** The rewritten explanation of every insight, keyed by its kind. */
  insights: { kind: WeeklyInsightKind; title: string; message: string }[];
  /** The rewritten explanation of the improvement area. */
  improvement: {
    title: string;
    message: string;
    suggestion: string;
  } | null;
};

/**
 * The schema of the answer of the model.
 *
 * The output of a model is never an application contract: it is validated
 * before it is used, and an invalid answer is treated as no answer at all.
 */
export const weeklyReportAiContentSchema = z.object({
  headline: z.string().trim().min(1).max(160),
  summary: z.string().trim().min(1).max(1200),
  insights: z
    .array(
      z.object({
        kind: z.enum([
          "TRAINING",
          "NUTRITION",
          "RECOVERY",
          "ACTIVITY",
          "BODY",
          "GOAL",
          "MISSIONS",
        ]),
        title: z.string().trim().min(1).max(160),
        message: z.string().trim().min(1).max(600),
      }),
    )
    .max(7),
  improvement: z
    .object({
      title: z.string().trim().min(1).max(160),
      message: z.string().trim().min(1).max(600),
      suggestion: z.string().trim().min(1).max(400),
    })
    .nullable(),
});

/**
 * The provider of the wording of the weekly report.
 */
export interface WeeklyReportAiProvider {
  /**
   * Rewrite the wording of the report.
   *
   * @returns The wording, or `null` when the model is unavailable.
   */
  rewrite(context: WeeklyReportAiContext): Promise<WeeklyReportAiContent | null>;
}

/**
 * The instruction the model receives.
 *
 * The instruction forbids the model from producing medical claims, from
 * inventing numbers and from contradicting the state it is given.
 */
const SYSTEM_PROMPT = [
  "You are the writer of the AIVO weekly report, a fitness and nutrition app for Vietnam.",
  "You receive the numbers a deterministic engine already calculated.",
  "Rules you must never break:",
  "- Never calculate, change or invent a number. Use only the numbers of the input.",
  "- Never add an insight and never remove one: rewrite the ones you receive.",
  "- Never diagnose, never mention a medical condition and never give medical advice.",
  "- Never shame the user: a light week is a light week, never a failure.",
  "- Answer in the language of the locale.",
  "- Keep the headline under 12 words and every message under 3 short sentences.",
].join("\n");

/**
 * The Cloudflare Workers AI adapter.
 *
 * The adapter only calls the model and validates its answer. It never sends
 * a measurement, a weight or any other sensitive datum: the context carries
 * the numbers the deterministic engine calculated and nothing else.
 */
export class CloudflareWeeklyReportAiProvider implements WeeklyReportAiProvider {
  private readonly ai: Ai;
  private readonly model: string;

  constructor(ai: Ai, model: string) {
    this.ai = ai;
    this.model = model;
  }

  async rewrite(
    context: WeeklyReportAiContext,
  ): Promise<WeeklyReportAiContent | null> {
    const payload = {
      period: { start: context.periodStart, end: context.periodEnd },
      workout: {
        completed: context.completedSessions,
        planned: context.plannedSessions,
        previousCompleted: context.previousCompletedSessions,
      },
      nutrition: {
        averageCalories: context.averageCalories,
        targetCalories: context.targetCalories,
        averageProteinGrams: context.averageProteinGrams,
        targetProteinGrams: context.targetProteinGrams,
        loggedDays: context.loggedDays,
      },
      missions: {
        completed: context.completedMissions,
        total: context.totalMissions,
      },
      streak: { current: context.currentStreak },
      goal: { progressPercent: context.goalProgressPercent },
      score: context.score,
      insightKinds: context.insightKinds,
      improvementKind: context.improvementKind,
    };

    try {
      const response = await this.ai.run(this.model, {
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Rewrite this weekly report in ${context.locale}.\n${JSON.stringify(payload)}`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "weekly_report_content",
            strict: true,
            schema: {
              type: "object",
              properties: {
                headline: { type: "string" },
                summary: { type: "string" },
                insights: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      kind: {
                        type: "string",
                        enum: [
                          "TRAINING",
                          "NUTRITION",
                          "RECOVERY",
                          "ACTIVITY",
                          "BODY",
                          "GOAL",
                          "MISSIONS",
                        ],
                      },
                      title: { type: "string" },
                      message: { type: "string" },
                    },
                    required: ["kind", "title", "message"],
                  },
                },
                improvement: {
                  type: ["object", "null"],
                  properties: {
                    title: { type: "string" },
                    message: { type: "string" },
                    suggestion: { type: "string" },
                  },
                  required: ["title", "message", "suggestion"],
                },
              },
              required: ["headline", "summary", "insights", "improvement"],
            },
          },
        },
      });

      const text = readResponseText(response);
      const parsed = weeklyReportAiContentSchema.safeParse(JSON.parse(text));

      return parsed.success ? parsed.data : null;
    } catch {
      // The model is unavailable or answered something invalid: the caller
      // keeps the deterministic wording.
      return null;
    }
  }
}

/**
 * Read the text of a Workers AI response.
 *
 * The shape of the response depends on the model, so every known shape is
 * tried and an unknown one is treated as an unusable answer.
 */
function readResponseText(response: unknown): string {
  const record = response as {
    response?: string;
    result?: { response?: string };
  };

  const text =
    typeof record?.response === "string"
      ? record.response
      : typeof record?.result?.response === "string"
        ? record.result.response
        : "";

  return text;
}
