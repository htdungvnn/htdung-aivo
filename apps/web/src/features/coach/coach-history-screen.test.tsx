import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CoachHistoryScreen } from "./coach-history-screen";

const replace = vi.fn();

const router = { replace, push: vi.fn() };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/coach/history",
}));

const getWorkoutSessions = vi.fn();

vi.mock("./api", () => ({
  getWorkoutSessions: () => getWorkoutSessions(),
  ApiError: class ApiError extends Error {
    readonly code: string;

    constructor(code: string, message: string) {
      super(message);
      this.code = code;
    }
  },
}));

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
  exercises: [
    {
      exerciseId: "SQUAT",
      sets: 4,
      targetReps: 10,
      detectedReps: 10,
      validReps: 9,
      averageRepDurationMs: 2000,
      averageRangeOfMotion: { minimumAngle: 100, maximumAngle: 160 },
      formIssues: [{ ruleId: "squat_knee_alignment", count: 2 }],
    },
  ],
  summary: {
    totalReps: 34,
    validReps: 31,
    durationSeconds: 1800,
    completionRate: 0.91,
    exerciseCount: 1,
  },
  createdAt: "2026-11-13T02:31:00.000Z",
};

describe("the log of the sessions", () => {
  beforeEach(() => {
    replace.mockReset();
    getWorkoutSessions.mockReset();
    getWorkoutSessions.mockResolvedValue([session]);
  });

  it("shows the totals of the sessions", async () => {
    render(<CoachHistoryScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("coach-history-sessions")).toHaveTextContent("1");
    });

    expect(screen.getByTestId("coach-history-minutes")).toHaveTextContent(
      "30 phút",
    );
    expect(screen.getByTestId("coach-history-valid-rate")).toHaveTextContent(
      "91%",
    );
    expect(screen.getByTestId("coach-history-form-issues")).toHaveTextContent(
      "2",
    );
  });

  it("shows the exercises the user trained", async () => {
    render(<CoachHistoryScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("coach-history-exercises")).toHaveTextContent(
        "Squat",
      );
    });

    expect(screen.getByTestId("coach-history-exercises")).toHaveTextContent(
      "1 buổi",
    );
  });

  it("shows the sessions of the user", async () => {
    render(<CoachHistoryScreen />);

    expect(
      await screen.findByTestId("coach-session-row-session-1"),
    ).toHaveTextContent("34 reps · 31 đạt chuẩn");
  });

  it("shows the duration of a session", async () => {
    render(<CoachHistoryScreen />);

    expect(
      await screen.findByTestId("coach-session-row-session-1"),
    ).toHaveTextContent("30 phút");
  });

  it("links every session to its detail", async () => {
    render(<CoachHistoryScreen />);

    const link = await screen.findByTestId("coach-session-row-session-1");
    expect(link).toHaveAttribute(
      "href",
      "/plan/workout/session/session-1",
    );
  });

  it("shows an empty state when the user never trained", async () => {
    getWorkoutSessions.mockResolvedValue([]);

    render(<CoachHistoryScreen />);

    expect(
      await screen.findByText("Bạn chưa có buổi tập nào."),
    ).toBeInTheDocument();
  });

  it("shows an error state when the sessions cannot be loaded", async () => {
    getWorkoutSessions.mockRejectedValue(
      new Error("We couldn't load your training data."),
    );

    render(<CoachHistoryScreen />);

    expect(
      await screen.findByRole("heading", { level: 2 }),
    ).toBeInTheDocument();
  });

  it("sends an unauthenticated visitor to the login screen", async () => {
    const { ApiError } = await import("./api");

    getWorkoutSessions.mockRejectedValue(
      new ApiError("SESSION_INVALID", "Session invalid"),
    );

    render(<CoachHistoryScreen />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });
});
