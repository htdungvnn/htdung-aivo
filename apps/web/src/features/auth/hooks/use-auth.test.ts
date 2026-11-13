import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AuthApiError } from "../api";
import { useAuth } from "./use-auth";

const getSessionMock = vi.fn();

vi.mock("../api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api")>();
  return {
    ...actual,
    getSession: (...args: unknown[]) => getSessionMock(...args),
  };
});

describe("useAuth", () => {
  beforeEach(() => {
    getSessionMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts in the unknown state", () => {
    getSessionMock.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useAuth());

    expect(result.current.state).toBe("unknown");
  });

  it("becomes unauthenticated without an error when there is no session", async () => {
    getSessionMock.mockRejectedValue(
      new AuthApiError("SESSION_INVALID", "Authentication is required."),
    );

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.state).toBe("unauthenticated");
    });
    expect(result.current.error).toBeNull();
    expect(result.current.errorMessage).toBeNull();
  });

  it("becomes authenticated when the session is valid", async () => {
    getSessionMock.mockResolvedValue({
      user: {
        id: "user_1",
        email: "hello@example.com",
        displayName: "Hello",
        avatarUrl: null,
      },
      session: { id: "session_1", expiresAt: "2026-01-08T00:00:00.000Z" },
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.state).toBe("authenticated");
    });
    expect(result.current.user?.email).toBe("hello@example.com");
  });

  it("surfaces a real failure as an error", async () => {
    getSessionMock.mockRejectedValue(
      new AuthApiError("RATE_LIMITED", "Too many requests."),
    );

    const { result } = renderHook(() => useAuth());

    await waitFor(() => {
      expect(result.current.error).toBe("RATE_LIMITED");
    });
    expect(result.current.errorMessage).toBe("Too many requests.");
  });
});
