import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MealsScreen } from "./meals-screen";

const getRecommendations = vi.fn();
const createMeal = vi.fn();
const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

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

const recommendation = {
  id: "meal-banh-mi",
  name: "Bánh mì thịt",
  nameEn: "Pork bánh mì",
  mealTypes: ["LUNCH"],
  nutrition: {
    calories: 350,
    protein: 18,
    carbohydrates: 42,
    fat: 11,
    fiber: 2,
  },
  prepMinutes: 15,
  price: { amount: 35000, currency: "VND" },
  reasons: ["FITS_BUDGET" as const],
  tags: [],
};

describe("the Meals destination", () => {
  beforeEach(() => {
    getRecommendations.mockReset();
    createMeal.mockReset();
    replace.mockReset();

    getRecommendations.mockResolvedValue({
      recommendations: [recommendation],
      remaining: { calories: 1200, protein: 60 },
      infeasible: false,
      notice: null,
    });
    createMeal.mockResolvedValue({ id: "meal-1" });
  });

  it("answers the question of the day with the AI menu", async () => {
    render(<MealsScreen />);

    await waitFor(() => {
      expect(screen.getByTestId("nutrition-recommendation-list")).toBeInTheDocument();
    });

    expect(screen.getByText("Bánh mì thịt")).toBeInTheDocument();
  });

  it("offers the plan the user already built", () => {
    render(<MealsScreen />);

    expect(screen.getByTestId("meals-open-plan")).toHaveAttribute(
      "href",
      "/plan/nutrition/meal-plan",
    );
  });

  it("asks the server for the dishes that fit the constraints", async () => {
    const user = userEvent.setup();

    render(<MealsScreen />);

    await waitFor(() => {
      expect(getRecommendations).toHaveBeenCalledWith({ mealType: "LUNCH" });
    });

    await user.click(screen.getByTestId("nutrition-recommendation-slot-dinner"));

    await waitFor(() => {
      expect(getRecommendations).toHaveBeenCalledWith({ mealType: "DINNER" });
    });
  });
});
