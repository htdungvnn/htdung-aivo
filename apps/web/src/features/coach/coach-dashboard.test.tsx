import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CoachDashboard } from "./coach-dashboard";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const getBodyState = vi.fn();
const getWorkoutSessions = vi.fn();
const getRecommendations = vi.fn();

vi.mock("./api", () => ({
  getBodyState: () => getBodyState(),
  getWorkoutSessions: () => getWorkoutSessions(),
  getRecommendations: () => getRecommendations(),
}));

const bodyState = {
  calculatedAt: "2026-11-13T03:00:00.000Z",
  readinessScore: 88,
  fatigueScore: 12,
  recoveryScore: 88,
  movementQualityScore: 82,
  readiness: "READY" as const,
  message: "Bạn đã hồi phục tốt sau buổi tập hôm qua.",
  factors: ["recent_session_load"],
  muscleGroups: [
    { muscleGroup: "quadriceps", load: 120, hoursSinceLastSession: 48, readiness: 80 },
  ],
  nutrition: { remainingCalories: 300, remainingProteinGrams: 0 },
  confidence: 0.8,
  missingInputs: [],
};

const session = {
  id: "session-1",
  userId: "user-1",
  sessionId: "session-1",
  startedAt: "2026-11-13T02:00:00.000Z",
  completedAt: "2026-11-13T02:30:00.000Z",
  durationSeconds: 1800,
  perceivedExertion: 7,
  processingMode: "offline_mediapipe",
  devicePlatform: "ios",
  exercises: [],
  summary: {
    totalReps: 34,
    validReps: 31,
    durationSeconds: 1800,
    completionRate: 0.91,
    exerciseCount: 1,
  },
  createdAt: "2026-11-13T02:31:00.000Z",
};

describe("the coach dashboard", () => {
  beforeEach(() => {
    getBodyState.mockReset();
    getWorkoutSessions.mockReset();
    getRecommendations.mockReset();

    getBodyState.mockResolvedValue({ bodyState });
    getWorkoutSessions.mockResolvedValue([session]);
    getRecommendations.mockResolvedValue({
      recommendations: [
        {
          id: "rec-1",
          type: "EXERCISE",
          title: { key: "coach.exercise.SQUAT.name" },
          reason: { key: "engineCopy.coach.reason.balance" },
          payload: null,
          createdAt: "2026-11-13T03:00:00.000Z",
        },
      ],
      aiUnavailable: false,
    });
  });

  it("shows the readiness category of the user", async () => {
    render(<CoachDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Sẵn sàng")).toBeTruthy();
    });
  });

  it("shows the metrics of the body state", async () => {
    render(<CoachDashboard />);

    await waitFor(() => {
      expect(screen.getByText("88")).toBeTruthy();
    });

    expect(screen.getByText("82")).toBeTruthy();
    expect(screen.getByText("80%")).toBeTruthy();
  });

  it("shows the recommendations with their reason", async () => {
    render(<CoachDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Squat")).toBeTruthy();
    });

    expect(
      screen.getByText("Bài này bổ sung cho nhóm cơ bạn vừa tập, giúp cân bằng cả tuần."),
    ).toBeTruthy();
  });

  it("shows the recent sessions", async () => {
    render(<CoachDashboard />);

    await waitFor(() => {
      expect(screen.getByText("34 reps · 31 đạt chuẩn")).toBeTruthy();
    });
  });

  it("says when there is no session", async () => {
    getWorkoutSessions.mockResolvedValue([]);

    render(<CoachDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Bạn chưa có buổi tập nào.")).toBeTruthy();
    });
  });

  it("says when there is no recommendation", async () => {
    getRecommendations.mockResolvedValue({
      recommendations: [],
      aiUnavailable: false,
    });

    render(<CoachDashboard />);

    await waitFor(() => {
      expect(
        screen.getByText("Chưa có gợi ý nào. Bạn vẫn có thể tập bất cứ lúc nào."),
      ).toBeTruthy();
    });
  });

  it("says when the AI could not answer", async () => {
    getRecommendations.mockResolvedValue({
      recommendations: [],
      aiUnavailable: true,
    });

    render(<CoachDashboard />);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Trợ lý AI đang bận. Các gợi ý dưới đây vẫn được tính từ dữ liệu của bạn.",
        ),
      ).toBeTruthy();
    });
  });

  it("says when there is no body state", async () => {
    getBodyState.mockResolvedValue({ bodyState: null });

    render(<CoachDashboard />);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Hoàn thành một buổi tập để xem trạng thái cơ thể của bạn.",
        ),
      ).toBeTruthy();
    });
  });
});
