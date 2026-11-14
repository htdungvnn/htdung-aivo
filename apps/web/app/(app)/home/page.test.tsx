import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import HomePage from "@/app/(app)/home/page";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/home",
}));

const getSessionMock = vi.fn();
const getOnboardingStateMock = vi.fn();

vi.mock("@/src/features/auth/api", () => ({
  getSession: () => getSessionMock(),
  logout: vi.fn(),
  requestOtp: vi.fn(),
  verifyOtp: vi.fn(),
  AuthApiError: class AuthApiError extends Error {},
}));

vi.mock("@/src/features/onboarding/api", () => ({
  getOnboardingState: () => getOnboardingStateMock(),
  ApiError: class ApiError extends Error {},
}));

vi.mock("@/src/features/dashboard/dashboard-screen", () => ({
  Dashboard: () => <div data-testid="dashboard" />,
}));

function onboardingState(overrides: Record<string, unknown> = {}) {
  return {
    status: "COMPLETED",
    currentStep: "REVIEW",
    profile: {},
    dismissed: false,
    completedAt: "2026-11-12T00:00:00.000Z",
    ...overrides,
  };
}

describe("the Home destination", () => {
  beforeEach(() => {
    replace.mockReset();
    getSessionMock.mockReset();
    getOnboardingStateMock.mockReset();

    getSessionMock.mockResolvedValue({
      user: {
        id: "user-1",
        email: "hello@example.com",
        displayName: "Hello",
        avatarUrl: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      session: { id: "session-1", expiresAt: "2026-12-01T00:00:00.000Z" },
    });
    getOnboardingStateMock.mockResolvedValue(onboardingState());
  });

  it("shows the dashboard to a signed-in user", async () => {
    render(<HomePage />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard")).toBeInTheDocument();
    });
  });

  it("keeps the dashboard for a user who dismissed the onboarding", async () => {
    getOnboardingStateMock.mockResolvedValue(
      onboardingState({
        status: "IN_PROGRESS",
        completedAt: null,
        dismissed: true,
      }),
    );

    render(<HomePage />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard")).toBeInTheDocument();
    });
    expect(replace).not.toHaveBeenCalledWith("/onboarding");
  });
});