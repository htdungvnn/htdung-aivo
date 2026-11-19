import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RecommendationsScreen } from "./recommendations-screen";

const replace = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
}));

const getRecommendations = vi.fn();
const createMeal = vi.fn();

vi.mock("./api", () => ({
  getRecommendations: (request: unknown) => getRecommendations(request),
  createMeal: (input: unknown) => createMeal(input),
  getToday: () => Promise.resolve({ target: { calories: 2000 } }),
  ApiError: class ApiError extends Error {
    readonly code: string;

    constructor(code: string, message: string) {
      super(message);
      this.code = code;
    }
  },
}));

const response = {
  remaining: {
    calories: 1200,
    protein: 60,
    carbohydrates: 140,
    fat: 40,
    fiber: 15,
  },
  recommendations: [
    {
      id: "meal-com-ga-xe",
      name: "Cơm tấm gà nướng",
      nameEn: "Grilled chicken rice",
      nutrition: {
        calories: 620,
        protein: 38,
        carbohydrates: 72,
        fat: 18,
        fiber: 3,
      },
      price: {
        amount: 38000,
        currency: "VND",
        source: "CURATED_ESTIMATE",
        observedAt: "2026-11-01",
      },
      prepMinutes: 25,
      reasons: ["HIGH_PROTEIN", "FITS_REMAINING_CALORIES"],
      score: 82.5,
    },
  ],
  infeasible: false,
  notice: null,
};

describe("RecommendationsScreen", () => {
  beforeEach(() => {
    replace.mockReset();
    push.mockReset();
    getRecommendations.mockReset();
    createMeal.mockReset();

    getRecommendations.mockResolvedValue(response);
    createMeal.mockResolvedValue({ id: "meal-1" });
  });

  it("shows what is left for the day", async () => {
    render(<RecommendationsScreen />);

    expect(await screen.findByText("1.200 kcal")).toBeInTheDocument();
  });

  it("shows why a recommendation fits", async () => {
    render(<RecommendationsScreen />);

    const card = await screen.findByTestId(
      "nutrition-recommendation-meal-com-ga-xe",
    );
    expect(card).toHaveTextContent("Cơm tấm gà nướng");
    expect(card).toHaveTextContent("Giàu đạm");
    expect(card).toHaveTextContent("Vừa hết lượng calo còn lại");
  });

  it("sends the filters the user chose", async () => {
    const user = userEvent.setup();
    render(<RecommendationsScreen />);

    await screen.findByTestId("nutrition-recommendation-list");
    await user.click(
      screen.getByTestId("nutrition-recommendation-slot-dinner"),
    );
    await user.type(
      screen.getByTestId("nutrition-recommendation-budget"),
      "50000",
    );

    await waitFor(() => {
      expect(getRecommendations).toHaveBeenCalledWith(
        expect.objectContaining({ mealType: "DINNER", budgetAmount: 50000 }),
      );
    });
  });

  it("explains when nothing fits", async () => {
    getRecommendations.mockResolvedValue({
      ...response,
      recommendations: [],
      infeasible: true,
      notice: "NO_MATCH_WITH_BUDGET",
    });
    render(<RecommendationsScreen />);

    expect(
      await screen.findByTestId("nutrition-recommendation-empty"),
    ).toHaveTextContent("Hãy tăng ngân sách");
  });

  it("logs a recommendation as a meal", async () => {
    const user = userEvent.setup();
    render(<RecommendationsScreen />);

    await user.click(
      await screen.findByTestId(
        "nutrition-recommendation-choose-meal-com-ga-xe",
      ),
    );

    await waitFor(() => {
      expect(createMeal).toHaveBeenCalled();
    });
    expect(push).toHaveBeenCalledWith("/plan/nutrition");
  });

  it("shows the paywall when the plan does not carry the feature", async () => {
    const { ApiError } = await import("./api");
    getRecommendations.mockRejectedValue(
      new ApiError("BILLING_FEATURE_LOCKED", "Locked"),
    );
    const user = userEvent.setup();

    render(<RecommendationsScreen />);

    const paywall = await screen.findByTestId("recommendations-paywall");
    expect(paywall).toHaveTextContent("Tính năng này cần một gói của AIVO.");

    await user.click(
      screen.getByRole("button", { name: "Xem các gói" }),
    );
    expect(push).toHaveBeenCalledWith("/profile/subscription");
  });

  it("sends an unauthenticated visitor to the login screen", async () => {
    const { ApiError } = await import("./api");
    getRecommendations.mockRejectedValue(
      new ApiError("SESSION_INVALID", "Session invalid"),
    );

    render(<RecommendationsScreen />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });
});
