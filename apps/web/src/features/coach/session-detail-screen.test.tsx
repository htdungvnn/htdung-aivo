import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SessionDetailScreen } from "./session-detail-screen";

const replace = vi.fn();

const router = { replace, push: vi.fn() };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

const getWorkoutSession = vi.fn();

vi.mock("./api", () => ({
  getWorkoutSession: (sessionId: string) => getWorkoutSession(sessionId),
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
      sets: 3,
      targetReps: 10,
      detectedReps: 12,
      validReps: 10,
      averageRepDurationMs: 2500,
      averageRangeOfMotion: { minimumAngle: 82, maximumAngle: 165 },
      formIssues: [
        { ruleId: "squat_heel_lift", count: 2 },
        { ruleId: "squat_excessive_lean", count: 5 },
      ],
    },
  ],
  summary: {
    totalReps: 12,
    validReps: 10,
    durationSeconds: 1800,
    completionRate: 0.83,
    exerciseCount: 1,
  },
  createdAt: "2026-11-13T02:31:00.000Z",
};

describe("SessionDetailScreen", () => {
  beforeEach(() => {
    replace.mockReset();
    getWorkoutSession.mockReset();
    getWorkoutSession.mockResolvedValue(session);
  });

  it("asks the server for the session of the route", async () => {
    render(<SessionDetailScreen sessionId="session-1" />);

    await waitFor(() => {
      expect(getWorkoutSession).toHaveBeenCalledWith("session-1");
    });
  });

  it("shows the metrics of the session", async () => {
    render(<SessionDetailScreen sessionId="session-1" />);

    const metrics = await screen.findByTestId("coach-session-metrics");
    expect(metrics).toHaveTextContent("30 phút");
    expect(metrics).toHaveTextContent("12");
    expect(metrics).toHaveTextContent("10");
  });

  it("shows the perceived exertion of the session", async () => {
    render(<SessionDetailScreen sessionId="session-1" />);

    expect(await screen.findByTestId("coach-session-metrics")).toHaveTextContent(
      "7",
    );
  });

  it("says when the exertion was not recorded", async () => {
    getWorkoutSession.mockResolvedValue({ ...session, perceivedExertion: null });
    render(<SessionDetailScreen sessionId="session-1" />);

    expect(await screen.findByTestId("coach-session-metrics")).toHaveTextContent(
      "Chưa ghi nhận",
    );
  });

  it("lists the exercises of the session", async () => {
    render(<SessionDetailScreen sessionId="session-1" />);

    expect(
      await screen.findByTestId("coach-session-exercise-SQUAT"),
    ).toHaveTextContent("Squat");
  });

  it("names the form issues of an exercise", async () => {
    render(<SessionDetailScreen sessionId="session-1" />);

    expect(
      await screen.findByTestId("coach-session-issue-squat_excessive_lean"),
    ).toHaveTextContent("Ngả người về phía trước quá nhiều.");
  });

  it("counts how often a form issue happened", async () => {
    render(<SessionDetailScreen sessionId="session-1" />);

    expect(
      await screen.findByTestId("coach-session-issue-squat_excessive_lean"),
    ).toHaveTextContent("5 lần");
  });

  it("shows an error state when the session cannot be loaded", async () => {
    getWorkoutSession.mockRejectedValue(
      new Error("We couldn't load this session."),
    );
    render(<SessionDetailScreen sessionId="session-1" />);

    expect(
      await screen.findByRole("heading", { level: 1 }),
    ).toBeInTheDocument();
  });

  it("sends an unauthenticated visitor to the login screen", async () => {
    const { ApiError } = await import("./api");
    getWorkoutSession.mockRejectedValue(
      new ApiError("SESSION_INVALID", "Session invalid"),
    );
    render(<SessionDetailScreen sessionId="session-1" />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });
});
