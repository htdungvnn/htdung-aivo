import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SessionHistoryScreen } from "./session-history-screen";

const replace = vi.fn();

const router = { replace, push: vi.fn() };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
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

describe("SessionHistoryScreen", () => {
  beforeEach(() => {
    replace.mockReset();
    getWorkoutSessions.mockReset();
    getWorkoutSessions.mockResolvedValue([session]);
  });

  it("shows the sessions of the user", async () => {
    render(<SessionHistoryScreen />);

    expect(
      await screen.findByTestId("coach-session-row-session-1"),
    ).toHaveTextContent("34 reps · 31 đạt chuẩn");
  });

  it("shows the duration of a session", async () => {
    render(<SessionHistoryScreen />);

    expect(
      await screen.findByTestId("coach-session-row-session-1"),
    ).toHaveTextContent("30 phút");
  });

  it("links every session to its detail", async () => {
    render(<SessionHistoryScreen />);

    const link = await screen.findByTestId("coach-session-row-session-1");
    expect(link).toHaveAttribute(
      "href",
      "/plan/workout/session/session-1",
    );
  });

  it("shows an empty state when the user never trained", async () => {
    getWorkoutSessions.mockResolvedValue([]);
    render(<SessionHistoryScreen />);

    expect(
      await screen.findByText("Bạn chưa có buổi tập nào."),
    ).toBeInTheDocument();
  });

  it("shows an error state when the sessions cannot be loaded", async () => {
    getWorkoutSessions.mockRejectedValue(
      new Error("We couldn't load your training data."),
    );
    render(<SessionHistoryScreen />);

    expect(
      await screen.findByRole("heading", { level: 2 }),
    ).toBeInTheDocument();
  });

  it("sends an unauthenticated visitor to the login screen", async () => {
    const { ApiError } = await import("./api");
    getWorkoutSessions.mockRejectedValue(
      new ApiError("SESSION_INVALID", "Session invalid"),
    );
    render(<SessionHistoryScreen />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });
});
