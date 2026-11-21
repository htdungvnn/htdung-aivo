import { describe, expect, it } from "vitest";

import { copyText } from "@aivo/i18n";
import type { CopyDescriptor } from "@aivo/types";

import {
  createMemoryCoachRepository,
  createMemoryHealthRepository,
} from "../../../test/fakes/memory";

import { RecommendationService } from "./recommendation.service";

/**
 * The recommendations of the coach.
 *
 * A recommendation never carries a sentence: it carries the key of the
 * sentence and the numbers it is based on, so the client writes the words in
 * the language of the reader. A row of an older release carries a raw
 * sentence instead, and it is normalised on the read.
 */

/**
 * The service of the recommendations, wired to an in-memory repository.
 */
function createService() {
  const repository = createMemoryCoachRepository();
  const healthRepository = createMemoryHealthRepository();
  let counter = 0;

  const service = new RecommendationService({
    repository,
    healthRepository,
    now: () => new Date("2026-11-13T03:00:00.000Z"),
    generateId: () => `rec-${(counter += 1)}`,
  });

  return { service, repository, healthRepository };
}

/**
 * The state the recommendations reason about.
 */
function bodyState() {
  return {
    readiness: "READY",
    muscleGroups: [],
    nutrition: {
      remainingProteinGrams: 40,
      remainingCalories: 100,
    },
  } as never;
}

/**
 * The copy of a recommendation, as the client receives it.
 */
type Copy = { title: CopyDescriptor; reason: CopyDescriptor };

describe("the recommendations of the coach", () => {
  it("answers with a descriptor and not with a sentence", async () => {
    const { service, healthRepository } = createService();

    await healthRepository.saveSnapshot({
      id: "snapshot-1",
      userId: "user-1",
      date: "2026-11-13",
      timezone: "Asia/Ho_Chi_Minh",
      nutritionTarget: null,
      bodyState: bodyState(),
      recovery: null,
      load: null,
      dailySteps: null,
      missingInputs: [],
      computedAt: "2026-11-13T03:00:00.000Z",
    });

    const result = await service.getLatest("user-1");

    expect(result.recommendations.length).toBeGreaterThan(0);

    for (const recommendation of result.recommendations) {
      expect(typeof recommendation.title.key).toBe("string");
      expect(typeof recommendation.reason.key).toBe("string");

      // The client can render the sentence in the language of the reader.
      expect(copyText("vi", recommendation.title).length).toBeGreaterThan(0);
      expect(copyText("en", recommendation.reason).length).toBeGreaterThan(0);
    }
  });

  it("names the exercise with the key of the dictionary", async () => {
    const { service, healthRepository } = createService();

    await healthRepository.saveSnapshot({
      id: "snapshot-1",
      userId: "user-1",
      date: "2026-11-13",
      timezone: "Asia/Ho_Chi_Minh",
      nutritionTarget: null,
      bodyState: bodyState(),
      recovery: null,
      load: null,
      dailySteps: null,
      missingInputs: [],
      computedAt: "2026-11-13T03:00:00.000Z",
    });

    const result = await service.getLatest("user-1");

    const exercise = result.recommendations.find(
      (recommendation) => recommendation.type === "EXERCISE",
    );

    expect(exercise?.title.key).toBe("coach.exercise.SQUAT.name");
    expect(copyText("vi", exercise!.title)).toBe("Squat");
  });

  it("stores the copy of the recommendation with its row", async () => {
    const { service, repository } = createService();

    await repository.createSession({
      id: "session-row-1",
      userId: "user-1",
      sessionId: "session-1",
      startedAt: "2026-11-13T02:00:00.000Z",
      completedAt: "2026-11-13T02:30:00.000Z",
      durationSeconds: 1800,
      perceivedExertion: 7,
      processingMode: "offline_mediapipe",
      devicePlatform: "ios",
      summary: {
        totalReps: 34,
        validReps: 31,
        durationSeconds: 1800,
        completionRate: 0.9,
        exerciseCount: 1,
      },
      exercises: [],
      now: "2026-11-13T03:00:00.000Z",
    });

    await service.recommend("user-1", "session-1", bodyState());

    const row = await repository.findLatestRecommendation("user-1");

    expect(row).not.toBeNull();
    expect(row!.copy).not.toBeNull();

    const copy = JSON.parse(row!.copy!) as Copy;

    expect(copy.title.key.length).toBeGreaterThan(0);
    expect(copy.reason.key.length).toBeGreaterThan(0);
  });

  it("keeps the sentence of a row of an older release", async () => {
    const { repository } = createService();

    // A row of the previous format: a raw sentence, and no copy.
    await repository.createRecommendation({
      id: "legacy-1",
      userId: "user-1",
      sessionId: "session-1",
      type: "EXERCISE",
      title: "Squat",
      reason: "Bài này bổ sung cho nhóm cơ bạn vừa tập.",
      copy: null,
      payload: null,
      now: "2026-11-13T03:00:00.000Z",
    });

    const row = await repository.findLatestRecommendation("user-1");

    expect(row!.copy).toBeNull();

    // The legacy descriptor carries the sentence, so nothing of the history
    // of the user is lost.
    const legacy: CopyDescriptor = {
      key: "engineCopy.coach.legacy",
      vars: { text: row!.reason },
    };

    expect(copyText("vi", legacy)).toBe(
      "Bài này bổ sung cho nhóm cơ bạn vừa tập.",
    );
  });
});
