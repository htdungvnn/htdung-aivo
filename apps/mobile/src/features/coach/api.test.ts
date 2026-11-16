import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CoachApiError,
  getWorkoutSession,
  listWorkoutSessions,
} from "./api";

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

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

describe("the coach api client", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("lists the sessions of the user with the bearer credential", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ sessions: [session] }),
    );

    const sessions = await listWorkoutSessions("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/coach/workout-sessions");
    expect(init.headers.authorization).toBe("Bearer session-token");
    expect(sessions).toHaveLength(1);
  });

  it("reads one session with the identifier of the device", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(session),
    );

    const result = await getWorkoutSession("session-token", "session-1");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/coach/workout-sessions/session-1");
    expect(init.headers.authorization).toBe("Bearer session-token");
    expect(result.id).toBe("session-1");
  });

  it("escapes the identifier of the session", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(session),
    );

    await getWorkoutSession("session-token", "session/../other");

    const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toContain("session%2F..%2Fother");
  });

  it("maps a failure onto a typed error", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "COACH_SESSION_NOT_FOUND",
            message: "The workout session was not found.",
          },
        },
        404,
      ),
    );

    const failure = await getWorkoutSession("session-token", "session-1").catch(
      (error: unknown) => error,
    );

    expect(failure).toBeInstanceOf(CoachApiError);
    expect((failure as CoachApiError).code).toBe("COACH_SESSION_NOT_FOUND");
  });

  it("never leaks an internal error to the client", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response("<html>boom</html>", { status: 500 }),
    );

    const failure = await getWorkoutSession("session-token", "session-1").catch(
      (error: unknown) => error,
    );

    expect((failure as CoachApiError).code).toBe("COACH_INTERNAL_ERROR");
    expect((failure as CoachApiError).message).not.toContain("boom");
  });
});
