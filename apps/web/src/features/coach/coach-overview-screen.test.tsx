import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CoachOverviewScreen } from "./coach-overview-screen";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/coach",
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
  message: { key: "engineCopy.bodyState.ready" },
  factors: ["recent_session_load"],
  muscleGroups: [
    {
      muscleGroup: "quadriceps",
      load: 120,
      hoursSinceLastSession: 48,
      readiness: 80,
    },
  ],
  nutrition: { remainingCalories: 300, remainingProteinGrams: 98 },
  confidence: 0.63,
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

describe("the overview of the coach", () => {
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
          payload: { exerciseId: "SQUAT", intensity: 2, durationMinutes: 12 },
          createdAt: "2026-11-13T03:00:00.000Z",
        },
      ],
      aiUnavailable: false,
    });
  });

  it("shows the readiness category of the user", async () => {
    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("coach-readiness")).toHaveTextContent("Sẵn sàng");
    });
  });

  it("shows the readiness score in the ring", async () => {
    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("coach-readiness-ring")).toBeInTheDocument();
    });

    expect(screen.getByTestId("coach-readiness-ring")).toHaveTextContent("88");
  });

  it("shows the metrics of the body state", async () => {
    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("coach-metrics")).toBeInTheDocument();
    });

    expect(screen.getByTestId("coach-metric-recovery")).toHaveTextContent("88");
    expect(screen.getByTestId("coach-metric-quality")).toHaveTextContent("82");
    expect(screen.getByTestId("coach-metric-confidence")).toHaveTextContent(
      "63%",
    );
  });

  it("shows the factors of the state", async () => {
    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("coach-body-state-factors")).toHaveTextContent(
        "Vừa tập gần đây",
      );
    });
  });

  it("shows the nutrition the user has left", async () => {
    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("coach-remaining-protein")).toHaveTextContent(
        "98 g",
      );
    });

    expect(screen.getByTestId("coach-remaining-calories")).toHaveTextContent(
      "300 kcal",
    );
  });

  it("shows the recommendations with their reason", async () => {
    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(screen.getByText("Squat")).toBeInTheDocument();
    });

    expect(
      screen.getByText(
        "Bài này bổ sung cho nhóm cơ bạn vừa tập, giúp cân bằng cả tuần.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the duration and the intensity of a suggestion", async () => {
    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(screen.getByText("12 phút")).toBeInTheDocument();
    });

    expect(screen.getByText("Cường độ Vừa")).toBeInTheDocument();
  });

  it("shows the recent sessions", async () => {
    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(screen.getByText("34 reps · 31 đạt chuẩn")).toBeInTheDocument();
    });
  });

  it("says when there is no session", async () => {
    getWorkoutSessions.mockResolvedValue([]);

    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(screen.getByText("Bạn chưa có buổi tập nào.")).toBeInTheDocument();
    });
  });

  it("says when there is no recommendation", async () => {
    getRecommendations.mockResolvedValue({
      recommendations: [],
      aiUnavailable: false,
    });

    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(
        screen.getByText("Chưa có gợi ý nào. Bạn vẫn có thể tập bất cứ lúc nào."),
      ).toBeInTheDocument();
    });
  });

  it("says when the AI could not answer", async () => {
    getRecommendations.mockResolvedValue({
      recommendations: [],
      aiUnavailable: true,
    });

    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Trợ lý AI đang bận. Các gợi ý dưới đây vẫn được tính từ dữ liệu của bạn.",
        ),
      ).toBeInTheDocument();
    });
  });

  it("says when there is no body state", async () => {
    getBodyState.mockResolvedValue({ bodyState: null });

    render(<CoachOverviewScreen />);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Hoàn thành một buổi tập để xem trạng thái cơ thể của bạn.",
        ),
      ).toBeInTheDocument();
    });
  });
});
