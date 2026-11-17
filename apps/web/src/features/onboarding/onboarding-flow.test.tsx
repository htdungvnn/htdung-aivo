import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OnboardingFlow } from "./onboarding-flow";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const getOnboardingState = vi.fn();
const saveOnboardingDraft = vi.fn();
const completeOnboarding = vi.fn();
const dismissOnboarding = vi.fn();

vi.mock("./api", () => ({
  getOnboardingState: () => getOnboardingState(),
  saveOnboardingDraft: (profile: unknown, step: unknown) =>
    saveOnboardingDraft(profile, step),
  completeOnboarding: () => completeOnboarding(),
  dismissOnboarding: () => dismissOnboarding(),
  ApiError: class ApiError extends Error {
    readonly code: string;

    constructor(code: string, message: string) {
      super(message);
      this.code = code;
    }
  },
}));

function state(overrides: Record<string, unknown> = {}) {
  return {
    status: "IN_PROGRESS",
    currentStep: "WELCOME",
    profile: {},
    dismissed: false,
    completedAt: null,
    ...overrides,
  };
}

describe("OnboardingFlow", () => {
  beforeEach(() => {
    replace.mockReset();
    getOnboardingState.mockReset();
    saveOnboardingDraft.mockReset();
    completeOnboarding.mockReset();
    dismissOnboarding.mockReset();

    getOnboardingState.mockResolvedValue(state());
    saveOnboardingDraft.mockImplementation(
      async (profile: Record<string, unknown>, step: string) =>
        state({ profile, currentStep: step }),
    );
    completeOnboarding.mockResolvedValue({
      status: "COMPLETED",
      plan: {
        goal: "LOSE_FAT",
        workoutsPerWeek: 4,
        averageSessionMinutes: 45,
        dailySteps: 7500,
        nutrition: {
          dailyCalories: 2100,
          proteinGrams: 125,
          fatGrams: 58,
          carbohydrateGrams: 240,
        },
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    });
    dismissOnboarding.mockResolvedValue(state({ dismissed: true }));
  });

  it("shows the welcome screen for a new user", async () => {
    render(<OnboardingFlow />);

    expect(
      await screen.findByText(/Cùng lập kế hoạch phù hợp với cuộc sống của bạn/),
    ).toBeInTheDocument();
    expect(screen.getByTestId("onboarding-start")).toBeInTheDocument();
  });

  it("resumes from the step the server reports", async () => {
    getOnboardingState.mockResolvedValue(
      state({ currentStep: "ACTIVITY_LEVEL" }),
    );

    render(<OnboardingFlow />);

    expect(
      await screen.findByText("Một ngày bình thường của bạn trông như thế nào?"),
    ).toBeInTheDocument();
  });

  it("sends a completed user back to the app", async () => {
    getOnboardingState.mockResolvedValue(state({ status: "COMPLETED" }));

    render(<OnboardingFlow />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/home");
    });
  });

  it("sends an unauthenticated visitor to the login screen", async () => {
    const { ApiError } = await import("./api");
    getOnboardingState.mockRejectedValue(
      new ApiError("SESSION_INVALID", "Session invalid"),
    );

    render(<OnboardingFlow />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });

  it("saves the answer and moves to the next step", async () => {
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    await user.click(await screen.findByTestId("onboarding-start"));
    await user.click(screen.getByTestId("onboarding-primaryGoal-lose_fat"));
    await user.click(screen.getByTestId("onboarding-continue"));

    await waitFor(() => {
      expect(saveOnboardingDraft).toHaveBeenCalledWith(
        expect.objectContaining({ primaryGoal: "LOSE_FAT" }),
        "BASIC_PROFILE",
      );
    });
    expect(
      await screen.findByText("Một vài thông tin cơ bản về bạn"),
    ).toBeInTheDocument();
  });

  it("keeps the answers when the save fails", async () => {
    saveOnboardingDraft.mockRejectedValue(
      new Error("We couldn't save your answer."),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    await user.click(await screen.findByTestId("onboarding-start"));
    await user.click(screen.getByTestId("onboarding-primaryGoal-lose_fat"));
    await user.click(screen.getByTestId("onboarding-continue"));

    expect(await screen.findByTestId("onboarding-error")).toHaveTextContent(
      "Không lưu được câu trả lời của bạn. Tiến độ của bạn vẫn được giữ.",
    );
  });

  it("lets the user continue later without losing the answers", async () => {
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    await user.click(await screen.findByTestId("onboarding-start"));
    await user.click(screen.getByTestId("onboarding-skip"));

    await waitFor(() => {
      expect(dismissOnboarding).toHaveBeenCalled();
      expect(replace).toHaveBeenCalledWith("/home");
    });
  });

  it("shows the generated plan when the onboarding is completed", async () => {
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "REVIEW",
        profile: {
          primaryGoal: "LOSE_FAT",
          units: "METRIC",
          heightCm: 172,
          weightKg: 78,
          activityLevel: "LIGHTLY_ACTIVE",
          trainingExperience: "REGULAR",
          workoutDaysPerWeek: 4,
          workoutDurationMinutes: 45,
        },
      }),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    await user.click(await screen.findByTestId("onboarding-build-plan"));

    expect(
      await screen.findByText(/Đây là kế hoạch AIVO đã lập cho bạn/),
    ).toBeInTheDocument();
    expect(screen.getByText(/4 buổi tập/)).toBeInTheDocument();
    expect(screen.getByText(/2.100 kcal/)).toBeInTheDocument();
  });

  it("keeps the answers when the plan generation fails", async () => {
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "REVIEW",
        profile: {
          primaryGoal: "LOSE_FAT",
          units: "METRIC",
          heightCm: 172,
          weightKg: 78,
          activityLevel: "LIGHTLY_ACTIVE",
          trainingExperience: "REGULAR",
          workoutDaysPerWeek: 4,
        },
      }),
    );
    completeOnboarding.mockRejectedValue(
      new Error(
        "We couldn't finish your plan yet. Your answers have been saved.",
      ),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    await user.click(await screen.findByTestId("onboarding-build-plan"));

    expect(await screen.findByTestId("onboarding-error")).toHaveTextContent(
      "Chưa hoàn tất được kế hoạch của bạn.",
    );
  });
});
