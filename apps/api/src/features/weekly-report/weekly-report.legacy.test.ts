import { describe, expect, it } from "vitest";

import { copyText, copyTextList } from "@aivo/i18n";
import type { CopyDescriptor } from "@aivo/types";

import {
  createClock,
  createMemoryAuthRepository,
  createMemoryBodyRepository,
  createMemoryCoachRepository,
  createMemoryHealthRepository,
  createMemoryMissionRepository,
  createMemoryNutritionRepository,
  createMemoryOnboardingRepository,
  createMemoryWeeklyReportRepository,
  createRecordingEmailService,
} from "../../../test/fakes/memory";
import { createTestConfig } from "../../../test/fakes/config";
import { createAuthRoutes } from "../auth/auth.routes";
import { resolveWeeklyReportConfig } from "./weekly-report.config";
import { createWeeklyReportRoutes } from "./weekly-report.routes";

/**
 * Build the weekly report routes without a billing guard.
 *
 * A report without a guard is a `FULL` report, so the whole content is
 * generated and the legacy handling can be observed.
 */
function createApp() {
  const clock = createClock(new Date("2026-11-14T04:00:00.000Z"));
  const authRepository = createMemoryAuthRepository();
  const reportRepository = createMemoryWeeklyReportRepository();
  const missionRepository = createMemoryMissionRepository();
  const bodyRepository = createMemoryBodyRepository();
  const onboardingRepository = createMemoryOnboardingRepository();
  const nutritionRepository = createMemoryNutritionRepository();
  const coachRepository = createMemoryCoachRepository();
  const healthRepository = createMemoryHealthRepository();
  const emailService = createRecordingEmailService();
  const config = createTestConfig();

  const authApp = createAuthRoutes({
    config,
    repository: authRepository,
    rateLimitRepository: {
      consume: async () => ({ allowed: true, remaining: 0 }),
    },
    emailService,
    providers: {},
    now: clock.now,
    allowedOrigins: config.webAllowedRedirects,
  });

  const app = createWeeklyReportRoutes({
    config,
    authRepository,
    repository: reportRepository,
    missionRepository,
    onboardingRepository,
    nutritionRepository,
    coachRepository,
    bodyRepository,
    healthRepository,
    weeklyReportConfig: resolveWeeklyReportConfig({}),
    now: clock.now,
  });

  return { app, authApp, clock, authRepository, reportRepository, emailService };
}

/**
 * Sign a user in and return the bearer credential.
 */
async function signIn(context: ReturnType<typeof createApp>): Promise<string> {
  await context.authApp.request("/email/otp/request", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "hello@example.com" }),
  });

  const code = context.emailService.sent[0]!.code;

  const response = await context.authApp.request("/email/otp/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "hello@example.com",
      code,
      client: "mobile",
    }),
  });

  const body = (await response.json()) as { token: string };

  return body.token;
}

/**
 * The content of a report that was stored before the copy became a
 * descriptor.
 *
 * A report of the previous format stores sentences, and not keys.
 */
function legacyContent(): Record<string, unknown> {
  return {
    headline: "A week of 9 workouts",
    summary: "You completed 9 workouts this week.",
    insights: [
      {
        kind: "TRAINING",
        priority: 3,
        title: "Your training consistency improved",
        message: "You trained 9 times, 2 more than the week before.",
        evidence: [],
      },
    ],
    highlight: {
      kind: "WORKOUTS",
      message: "You completed 9 workouts this week.",
    },
    improvementArea: {
      kind: "TRAINING",
      title: "Training consistency",
      message: "You completed 8 of the 9 planned workouts.",
      suggestion: "Keep one lighter session in the plan.",
      gap: 1,
      unit: "sessions",
    },
    nextWeekFocus: [],
  };
}

describe("a report that was stored before the copy became a descriptor", () => {
  it("answers with a descriptor and not with a sentence", async () => {
    const context = createApp();
    const token = await signIn(context);
    const user = await context.authRepository.findUserByEmail(
      "hello@example.com",
    );

    await context.reportRepository.saveReport({
      id: "wr_legacy",
      userId: user!.id,
      periodStart: "2026-11-02",
      periodEnd: "2026-11-08",
      timezone: "Asia/Ho_Chi_Minh",
      depth: "FULL",
      status: "GENERATED",
      emailStatus: "NOT_SCHEDULED",
      isFirstReport: true,
      overview: [],
      goal: {} as never,
      workout: {} as never,
      nutrition: {} as never,
      activity: {} as never,
      recovery: {} as never,
      missions: {} as never,
      body: {} as never,
      trends: [],
      content: legacyContent() as never,
      score: {} as never,
      generatedAt: "2026-11-09T00:00:00.000Z",
      aiGeneratedAt: null,
      emailedAt: null,
      now: "2026-11-09T00:00:00.000Z",
    });

    const response = await context.app.request("/wr_legacy", {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      report: {
        content: {
          headline: CopyDescriptor;
          summary: CopyDescriptor[];
          insights: { title: CopyDescriptor; message: CopyDescriptor }[];
          highlight: { message: CopyDescriptor };
          improvementArea: {
            title: CopyDescriptor;
            message: CopyDescriptor;
            suggestion: CopyDescriptor;
          };
        };
      };
    };

    const content = body.report.content;

    // Every sentence of the answer is a descriptor, so the client can render
    // it in the language of the reader.
    expect(typeof content.headline.key).toBe("string");
    expect(typeof content.summary[0]?.key).toBe("string");
    expect(typeof content.insights[0]?.title.key).toBe("string");
    expect(typeof content.insights[0]?.message.key).toBe("string");
    expect(typeof content.highlight.message.key).toBe("string");
    expect(typeof content.improvementArea?.title.key).toBe("string");
    expect(typeof content.improvementArea?.message.key).toBe("string");
    expect(typeof content.improvementArea?.suggestion.key).toBe("string");

    // The sentence that was stored is never lost: the legacy descriptor
    // carries it, so the report still shows its own wording.
    expect(copyText("vi", content.headline)).toContain("A week of 9 workouts");
    expect(copyTextList("vi", content.summary)).toContain(
      "You completed 9 workouts this week.",
    );
  });
});
