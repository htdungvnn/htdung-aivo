import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MealPlanScreen } from "./meal-plan-screen";

const replace = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
}));

const createMealPlan = vi.fn();
const listMealPlans = vi.fn();
const replacePlannedMeal = vi.fn();
const completePlannedMeal = vi.fn();

vi.mock("./api", () => ({
  createMealPlan: (input: unknown) => createMealPlan(input),
  listMealPlans: () => listMealPlans(),
  replacePlannedMeal: (planId: string, mealId: string, reason: string) =>
    replacePlannedMeal(planId, mealId, reason),
  completePlannedMeal: (planId: string, mealId: string) =>
    completePlannedMeal(planId, mealId),
  ApiError: class ApiError extends Error {
    readonly code: string;

    constructor(code: string, message: string) {
      super(message);
      this.code = code;
    }
  },
}));

const plan = {
  id: "plan-1",
  userId: "user-1",
  period: "WEEK",
  budgetAmount: 700000,
  currency: "VND",
  days: [
    {
      date: "2026-11-12",
      dayIndex: 0,
      nutrition: {
        calories: 1800,
        protein: 110,
        carbohydrates: 200,
        fat: 55,
        fiber: 20,
      },
      estimatedCost: 95000,
      prepMinutes: 60,
      meals: [
        {
          id: "plan-meal-1",
          mealType: "BREAKFAST",
          dayIndex: 0,
          name: "Bánh mì ốp la",
          nameEn: "Fried egg baguette",
          nutrition: {
            calories: 420,
            protein: 18,
            carbohydrates: 46,
            fat: 16,
            fiber: 2,
          },
          price: {
            amount: 25000,
            currency: "VND",
            source: "CURATED_ESTIMATE",
            observedAt: "2026-11-01",
          },
          prepMinutes: 10,
          completed: false,
          completedMealId: null,
          image: null,
        },
      ],
    },
  ],
  createdAt: "2026-11-12T09:00:00.000Z",
};

describe("MealPlanScreen", () => {
  beforeEach(() => {
    replace.mockReset();
    push.mockReset();
    createMealPlan.mockReset();
    listMealPlans.mockReset();
    replacePlannedMeal.mockReset();
    completePlannedMeal.mockReset();

    listMealPlans.mockResolvedValue([]);
    createMealPlan.mockResolvedValue(plan);
    replacePlannedMeal.mockResolvedValue(plan);
    completePlannedMeal.mockResolvedValue({
      ...plan,
      days: [
        {
          ...plan.days[0]!,
          meals: [
            {
              ...plan.days[0]!.meals[0]!,
              completed: true,
              completedMealId: null,
              image: null,
            },
          ],
        },
      ],
    });
  });

  it("builds a plan for the chosen period", async () => {
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.click(screen.getByTestId("nutrition-plan-period-day"));
    await user.click(screen.getByTestId("nutrition-plan-build"));

    await waitFor(() => {
      expect(createMealPlan).toHaveBeenCalledWith(
        expect.objectContaining({ period: "DAY" }),
      );
    });
  });

  it("shows the plan it built", async () => {
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.click(screen.getByTestId("nutrition-plan-build"));

    expect(await screen.findByTestId("nutrition-plan")).toHaveTextContent(
      "Bánh mì ốp la",
    );
  });

  it("sends the budget the user chose", async () => {
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.type(screen.getByTestId("nutrition-plan-budget"), "500000");
    await user.click(screen.getByTestId("nutrition-plan-build"));

    await waitFor(() => {
      expect(createMealPlan).toHaveBeenCalledWith(
        expect.objectContaining({ budgetAmount: 500000 }),
      );
    });
  });

  it("swaps a planned meal", async () => {
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.click(screen.getByTestId("nutrition-plan-build"));
    await user.click(await screen.findByRole("button", { name: "Đổi món" }));

    await waitFor(() => {
      expect(replacePlannedMeal).toHaveBeenCalledWith(
        "plan-1",
        "plan-meal-1",
        "SOMETHING_ELSE",
      );
    });
  });

  it("asks for an upgrade when the swaps of the period are used up", async () => {
    // The swap is metered (MEAL_REPLACEMENT): a refusal is a paywall, not
    // an error.
    const { ApiError } = await import("./api");
    replacePlannedMeal.mockRejectedValue(
      new ApiError("BILLING_QUOTA_EXCEEDED", "Quota"),
    );
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.click(screen.getByTestId("nutrition-plan-build"));
    await user.click(await screen.findByRole("button", { name: "Đổi món" }));

    expect(
      await screen.findByTestId("nutrition-plan-paywall"),
    ).toHaveTextContent("Bạn đã dùng hết mức của tính năng này trong chu kỳ này.");
    expect(screen.queryByText("Quota")).toBeNull();
  });

  it("marks a planned meal as eaten", async () => {
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.click(screen.getByTestId("nutrition-plan-build"));
    await user.click(await screen.findByRole("button", { name: "Tôi đã ăn món này" }));

    await waitFor(() => {
      expect(completePlannedMeal).toHaveBeenCalledWith("plan-1", "plan-meal-1");
    });
    expect(
      await screen.findByTestId("nutrition-plan-done"),
    ).toBeInTheDocument();
  });

  it("shows an error when the plan cannot be built", async () => {
    createMealPlan.mockRejectedValue(
      new Error("Your budget doesn't cover this week."),
    );
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.click(screen.getByTestId("nutrition-plan-build"));

    expect(await screen.findByTestId("nutrition-plan-error")).toHaveTextContent(
      "Không tạo được kế hoạch của bạn.",
    );
  });

  it("asks for an upgrade when the plan does not carry the feature", async () => {
    const { ApiError } = await import("./api");
    createMealPlan.mockRejectedValue(
      new ApiError("BILLING_FEATURE_LOCKED", "Locked"),
    );
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.click(screen.getByTestId("nutrition-plan-build"));

    expect(
      await screen.findByTestId("nutrition-plan-paywall"),
    ).toHaveTextContent("Tính năng này cần một gói của AIVO.");
  });

  it("asks for an upgrade when the quota of the period is exhausted", async () => {
    const { ApiError } = await import("./api");
    createMealPlan.mockRejectedValue(
      new ApiError("BILLING_QUOTA_EXCEEDED", "Quota"),
    );
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.click(screen.getByTestId("nutrition-plan-build"));

    expect(
      await screen.findByTestId("nutrition-plan-paywall"),
    ).toHaveTextContent("Bạn đã dùng hết mức của tính năng này trong chu kỳ này.");
  });

  it("opens the plans from the paywall", async () => {
    const { ApiError } = await import("./api");
    createMealPlan.mockRejectedValue(
      new ApiError("BILLING_FEATURE_LOCKED", "Locked"),
    );
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.click(screen.getByTestId("nutrition-plan-build"));

    await user.click(
      await screen.findByRole("button", { name: "Xem các gói" }),
    );

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/profile/subscription");
    });
  });

  it("sends an unauthenticated visitor to the login screen", async () => {
    const { ApiError } = await import("./api");
    createMealPlan.mockRejectedValue(
      new ApiError("SESSION_INVALID", "Session invalid"),
    );
    const user = userEvent.setup();
    render(<MealPlanScreen />);

    await user.click(screen.getByTestId("nutrition-plan-build"));

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });
});
