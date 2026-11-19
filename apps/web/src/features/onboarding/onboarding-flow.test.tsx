import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
          age: 30,
          physiologicalProfile: "FEMALE",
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

  it("builds the plan of a user who kept the metric units shown as chosen", async () => {
    // The bug: the units read "METRIC" but were never saved, so the server
    // answered ONBOARDING_INCOMPLETE at the last step.
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "REVIEW",
        profile: {
          primaryGoal: "IMPROVE_FITNESS",
          age: 30,
          physiologicalProfile: "MALE",
          heightCm: 186,
          weightKg: 86,
          activityLevel: "LIGHTLY_ACTIVE",
          trainingExperience: "OCCASIONAL",
          workoutDaysPerWeek: 3,
          workoutDurationMinutes: 30,
        },
      }),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    await user.click(await screen.findByTestId("onboarding-build-plan"));

    await waitFor(() => {
      expect(completeOnboarding).toHaveBeenCalled();
    });
    // The shown units are saved first, then the plan is built.
    expect(saveOnboardingDraft).toHaveBeenCalledWith(
      expect.objectContaining({ units: "METRIC", heightCm: 186 }),
      "REVIEW",
    );
    expect(saveOnboardingDraft.mock.invocationCallOrder[0]).toBeLessThan(
      completeOnboarding.mock.invocationCallOrder[0]!,
    );
  });

  it("saves the units shown as chosen when the user continues", async () => {
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "BASIC_PROFILE",
        profile: { age: 30, physiologicalProfile: "FEMALE" },
      }),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    await user.click(await screen.findByTestId("onboarding-continue"));

    await waitFor(() => {
      expect(saveOnboardingDraft).toHaveBeenCalledWith(
        expect.objectContaining({ units: "METRIC" }),
        "BODY_PROFILE",
      );
    });
  });

  it("names a missing answer and leads to it instead of failing at the end", async () => {
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "REVIEW",
        profile: {
          primaryGoal: "IMPROVE_FITNESS",
          units: "METRIC",
          age: 30,
          physiologicalProfile: "MALE",
          heightCm: 186,
          weightKg: 86,
          trainingExperience: "OCCASIONAL",
          workoutDaysPerWeek: 3,
        },
      }),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    const notice = await screen.findByTestId("onboarding-missing");
    expect(notice).toHaveTextContent("Một ngày bình thường của bạn trông như thế nào?");
    expect(screen.getByTestId("onboarding-build-plan")).toBeDisabled();

    await user.click(screen.getByTestId("onboarding-answer-missing"));

    expect(
      await screen.findByRole("heading", {
        name: "Một ngày bình thường của bạn trông như thế nào?",
      }),
    ).toBeInTheDocument();
    expect(completeOnboarding).not.toHaveBeenCalled();
  });

  it("keeps the answers when the plan generation fails", async () => {
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "REVIEW",
        profile: {
          primaryGoal: "LOSE_FAT",
          units: "METRIC",
          age: 30,
          physiologicalProfile: "FEMALE",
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

  it("keeps the continue button disabled until the required answers are given", async () => {
    getOnboardingState.mockResolvedValue(state({ currentStep: "BASIC_PROFILE" }));
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    const next = await screen.findByTestId("onboarding-continue");
    expect(next).toBeDisabled();
    expect(screen.getByTestId("onboarding-step-incomplete")).toBeInTheDocument();

    await user.click(screen.getByTestId("onboarding-physiological-male"));
    expect(next).toBeDisabled();

    await user.click(
      screen.getByRole("button", { name: /tăng/i }),
    );
    await waitFor(() => expect(next).toBeEnabled());
  });

  it("starts the height from a typical value instead of the minimum", async () => {
    getOnboardingState.mockResolvedValue(state({ currentStep: "BODY_PROFILE" }));
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    const height = await screen.findByTestId("onboarding-height");
    expect(height).toHaveValue(null);
    expect(height).toHaveAttribute("placeholder", "165");
    expect(screen.getByTestId("onboarding-continue")).toBeDisabled();

    await user.click(screen.getAllByRole("button", { name: /tăng/i })[0]!);

    expect(height).toHaveValue(166);
  });

  it("steps the weight in pounds and stores kilograms for an imperial user", async () => {
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "BODY_PROFILE",
        profile: { units: "IMPERIAL", heightCm: 170 },
      }),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    const weight = await screen.findByTestId("onboarding-weight");
    expect(weight).toHaveAttribute("placeholder", "132");

    // The first press starts from the typical value and steps once.
    await user.click(screen.getAllByRole("button", { name: /tăng/i })[1]!);
    expect(weight).toHaveValue(133);
    fireEvent.change(weight, { target: { value: "132" } });
    expect(weight).toHaveValue(132);

    await user.click(screen.getByTestId("onboarding-continue"));
    await waitFor(() => expect(saveOnboardingDraft).toHaveBeenCalled());
    const first = saveOnboardingDraft.mock.calls[0]![0] as { weightKg: number };
    expect(first.weightKg).toBeCloseTo(59.87, 2);
  });

  it("stores 68.04 kg for 150 lb and keeps the stored value on a unit switch", async () => {
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "BODY_PROFILE",
        profile: { units: "IMPERIAL", heightCm: 170, weightKg: 60 },
      }),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    const weight = await screen.findByTestId("onboarding-weight");
    expect(weight).toHaveValue(132);
    fireEvent.change(weight, { target: { value: "150" } });
    expect(weight).toHaveValue(150);

    await user.click(screen.getByTestId("onboarding-continue"));
    await waitFor(() => expect(saveOnboardingDraft).toHaveBeenCalled());
    const saved = saveOnboardingDraft.mock.calls[0]![0] as { weightKg: number };
    expect(saved.weightKg).toBe(68.04);
  });

  it("keeps the metric weight as entered", async () => {
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "BODY_PROFILE",
        profile: { units: "METRIC", heightCm: 170 },
      }),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    const weight = await screen.findByTestId("onboarding-weight");
    expect(weight).toHaveAttribute("placeholder", "60");
    await user.click(screen.getAllByRole("button", { name: /tăng/i })[1]!);
    expect(weight).toHaveValue(61);
    fireEvent.change(weight, { target: { value: "60" } });
    expect(weight).toHaveValue(60);

    await user.click(screen.getByTestId("onboarding-continue"));
    await waitFor(() => expect(saveOnboardingDraft).toHaveBeenCalled());
    const saved = saveOnboardingDraft.mock.calls[0]![0] as { weightKg: number };
    expect(saved.weightKg).toBe(60);
  });

  it("returns to the next missing answer, then to the review", async () => {
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "REVIEW",
        profile: {
          primaryGoal: "LOSE_FAT",
          units: "METRIC",
          heightCm: 172,
          weightKg: 78,
          trainingExperience: "REGULAR",
          workoutDaysPerWeek: 4,
          workoutDurationMinutes: 45,
        },
      }),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    await user.click(await screen.findByTestId("onboarding-answer-missing"));
    // The first missing answers are the age and the sex.
    await user.click(screen.getByTestId("onboarding-physiological-female"));
    await user.click(screen.getByRole("button", { name: /tăng/i }));
    await user.click(screen.getByTestId("onboarding-continue"));

    // Not the body step: the next missing answer is the activity level.
    expect(
      await screen.findByRole("heading", {
        name: "Một ngày bình thường của bạn trông như thế nào?",
      }),
    ).toBeInTheDocument();
    expect(saveOnboardingDraft).toHaveBeenLastCalledWith(
      expect.anything(),
      "ACTIVITY_LEVEL",
    );

    await user.click(screen.getByTestId("onboarding-activityLevel-active"));
    await user.click(screen.getByTestId("onboarding-continue"));

    await waitFor(() =>
      expect(saveOnboardingDraft).toHaveBeenLastCalledWith(
        expect.anything(),
        "REVIEW",
      ),
    );
    expect(await screen.findByTestId("onboarding-build-plan")).toBeEnabled();
  });

  it("shows the targets, the trial and a main landmark on the plan screen", async () => {
    getOnboardingState.mockResolvedValue(
      state({
        currentStep: "REVIEW",
        profile: {
          primaryGoal: "LOSE_FAT",
          units: "METRIC",
          age: 30,
          physiologicalProfile: "FEMALE",
          heightCm: 172,
          weightKg: 78,
          activityLevel: "LIGHTLY_ACTIVE",
          trainingExperience: "REGULAR",
          workoutDaysPerWeek: 4,
        },
      }),
    );
    const user = userEvent.setup();
    render(<OnboardingFlow />);

    await user.click(await screen.findByTestId("onboarding-build-plan"));

    expect(await screen.findByRole("main")).toBeInTheDocument();
    expect(screen.getByText(/2.100 kcal/)).toBeInTheDocument();
    expect(screen.getByText(/125 g protein/)).toBeInTheDocument();
    expect(screen.getByTestId("onboarding-trial-started")).toHaveTextContent(
      "Bạn được dùng thử AIVO Pro 7 ngày, không cần thẻ.",
    );
  });
});
