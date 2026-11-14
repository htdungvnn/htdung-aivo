import { z } from "zod";

/**
 * The AI provider of the schedule.
 *
 * The AI never produces a time, a duration or a day of the schedule. It
 * receives the structured state that the deterministic engine calculated and
 * rewrites the wording of the explanations only: the reason why an activity
 * sits where it sits. It never adds an activity, never removes one and
 * never changes a time.
 */

/** The context the AI receives. */
export type ScheduleAiContext = {
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  /** The kind of the activity. */
  type: string;
  /** The start of the activity, as `HH:mm`. */
  startTime: string;
  /** The length of the activity, in minutes. */
  durationMinutes: number;
  /** The code of the reason of the deterministic engine. */
  reason: string;
  /** The number of sessions the user planned in the week. */
  workoutsPerWeek: number;
  /** The state of the recovery of the user. */
  recovery: "GOOD" | "MODERATE" | "LOW";
  /** The preferred moment of the user. */
  preferredWorkoutTime: string;
  /** The language the explanation is written in. */
  locale: "vi" | "en";
};

/** The wording the AI produced. */
export type ScheduleAiContent = {
  /** The rewritten explanation of the activity. */
  explanation: string;
};

/**
 * The schema of the answer of the model.
 *
 * The output of a model is never an application contract: it is validated
 * before it is used, and an invalid answer is treated as no answer at all.
 */
export const scheduleAiContentSchema = z.object({
  explanation: z.string().trim().min(1).max(400),
});

/**
 * The provider of the wording of the schedule.
 */
export interface ScheduleAiProvider {
  /**
   * Rewrite the explanation of an activity.
   *
   * @returns The wording, or `null` when the model is unavailable.
   */
  rewrite(context: ScheduleAiContext): Promise<ScheduleAiContent | null>;
}

/**
 * The instruction the model receives.
 *
 * The instruction forbids the model from producing a medical claim, from
 * inventing a number and from contradicting the state it is given.
 */
const SYSTEM_PROMPT = [
  "You are the writer of the AIVO schedule, a fitness and nutrition app for Vietnam.",
  "You receive the schedule a deterministic engine already calculated.",
  "Rules you must never break:",
  "- Never calculate, change or invent a time, a duration or a number. Use only the input.",
  "- Never add an activity and never remove one: rewrite the explanation of the one you receive.",
  "- Never diagnose, never mention a medical condition and never give medical advice.",
  "- Never shame the user: a light day is a light day, never a failure.",
  "- Answer in the language of the locale.",
  "- Keep the explanation under 2 short sentences.",
].join("\n");

/**
 * The Cloudflare Workers AI adapter.
 *
 * The adapter only calls the model and validates its answer. It never sends a
 * measurement, a weight or any other sensitive datum: the context carries
 * the numbers the deterministic engine calculated and nothing else.
 */
export class CloudflareScheduleAiProvider implements ScheduleAiProvider {
  private readonly ai: Ai;
  private readonly model: string;

  constructor(ai: Ai, model: string) {
    this.ai = ai;
    this.model = model;
  }

  async rewrite(
    context: ScheduleAiContext,
  ): Promise<ScheduleAiContent | null> {
    const payload = {
      date: context.date,
      type: context.type,
      startTime: context.startTime,
      durationMinutes: context.durationMinutes,
      reason: context.reason,
      workoutsPerWeek: context.workoutsPerWeek,
      recovery: context.recovery,
      preferredWorkoutTime: context.preferredWorkoutTime,
    };

    try {
      const response = await this.ai.run(this.model, {
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Explain this activity in ${context.locale}.\n${JSON.stringify(payload)}`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "schedule_explanation",
            strict: true,
            schema: {
              type: "object",
              properties: {
                explanation: { type: "string" },
              },
              required: ["explanation"],
            },
          },
        },
      });

      const text = readResponseText(response);
      const parsed = scheduleAiContentSchema.safeParse(JSON.parse(text));

      return parsed.success ? parsed.data : null;
    } catch {
      // The model is unavailable or answered something invalid: the caller
      // keeps the deterministic explanation.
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
