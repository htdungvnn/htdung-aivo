import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AppLayout from "@/app/(app)/layout";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/progress/streak",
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

vi.mock("@/src/features/navigation/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="app-shell">{children}</div>
  ),
}));

describe("the layout of the signed-in area", () => {
  beforeEach(() => {
    replace.mockReset();
    getSessionMock.mockReset();
    getOnboardingStateMock.mockReset();
    window.sessionStorage.clear();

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
    getOnboardingStateMock.mockResolvedValue({
      status: "COMPLETED",
      currentStep: "REVIEW",
      profile: {},
      dismissed: false,
      completedAt: "2026-11-12T00:00:00.000Z",
    });
  });

  it("renders the shell around the screen", async () => {
    render(
      <AppLayout>
        <div data-testid="screen" />
      </AppLayout>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("app-shell")).toBeInTheDocument();
    });
    expect(screen.getByTestId("screen")).toBeInTheDocument();
  });

  it("sends a signed-out visitor to the sign-in screen", async () => {
    getSessionMock.mockRejectedValue(new Error("no session"));

    render(
      <AppLayout>
        <div data-testid="screen" />
      </AppLayout>,
    );

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith(
        "/login?redirect=%2Fprogress%2Fstreak",
      );
    });
  });

  it("remembers the screen the visitor was on", async () => {
    getSessionMock.mockRejectedValue(new Error("no session"));

    render(
      <AppLayout>
        <div data-testid="screen" />
      </AppLayout>,
    );

    await waitFor(() => {
      expect(
        window.sessionStorage.getItem("aivo:return-path"),
      ).toBe("/progress/streak");
    });
  });

  it("sends a user whose onboarding is not completed into the onboarding", async () => {
    getOnboardingStateMock.mockResolvedValue({
      status: "NOT_STARTED",
      currentStep: "WELCOME",
      profile: {},
      dismissed: false,
      completedAt: null,
    });

    render(
      <AppLayout>
        <div data-testid="screen" />
      </AppLayout>,
    );

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/onboarding");
    });
  });
});