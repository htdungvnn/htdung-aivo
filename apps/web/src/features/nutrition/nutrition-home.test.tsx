import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NutritionHome } from "./nutrition-home";

const replace = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
}));

const getToday = vi.fn();
const getHistory = vi.fn();
const deleteMeal = vi.fn();
const createMeal = vi.fn();

vi.mock("./api", () => ({
  getToday: () => getToday(),
  getHistory: (from: string, to: string) => getHistory(from, to),
  deleteMeal: (id: string) => deleteMeal(id),
  createMeal: (input: unknown) => createMeal(input),
  ApiError: class ApiError extends Error {
    readonly code: string;

    constructor(code: string, message: string) {
      super(message);
      this.code = code;
    }
  },
}));

const target = {
  calories: 1840,
  proteinGrams: 120,
  carbohydrateGrams: 210,
  fatGrams: 60,
  fiberGrams: 25,
  effectiveDate: "2026-11-12",
};

const meal = {
  id: "meal-1",
  userId: "user-1",
  type: "LUNCH",
  consumedAt: "2026-11-12T12:00:00.000Z",
  foods: [
    {
      id: "food-1",
      name: "Cơm trắng",
      nameEn: "Steamed rice",
      amount: { value: 180, unit: "GRAM" },
      grams: 180,
      nutrition: {
        calories: 234,
        protein: 4.9,
        carbohydrates: 51.5,
        fat: 0.4,
        fiber: 0.6,
      },
      source: "AIVO_CURATED",
      confidence: "HIGH",
    },
  ],
  nutrition: {
    calories: 234,
    protein: 4.9,
    carbohydrates: 51.5,
    fat: 0.4,
    fiber: 0.6,
  },
  source: "SCAN",
  scanId: "scan-1",
  createdAt: "2026-11-12T12:00:00.000Z",
};

describe("NutritionHome", () => {
  beforeEach(() => {
    replace.mockReset();
    push.mockReset();
    getToday.mockReset();
    getHistory.mockReset();
    deleteMeal.mockReset();
    createMeal.mockReset();

    getToday.mockResolvedValue({
      date: "2026-11-12",
      consumed: meal.nutrition,
      target,
      remaining: {
        calories: 1840 - 234,
        protein: 120 - 4.9,
        carbohydrates: 210 - 51.5,
        fat: 60 - 0.4,
        fiber: 25 - 0.6,
      },
    });
    getHistory.mockResolvedValue({ meals: [meal] });
  });

  it("shows the calories consumed against the target", async () => {
    render(<NutritionHome />);

    expect(
      await screen.findByTestId("nutrition-calorie-headline"),
    ).toHaveTextContent("234");
    expect(screen.getByTestId("nutrition-calorie-headline")).toHaveTextContent(
      "1.840",
    );
  });

  it("shows the macronutrient progress", async () => {
    render(<NutritionHome />);

    const rows = await screen.findByTestId("nutrition-macro-rows");
    expect(rows).toHaveTextContent("Protein");
    expect(rows).toHaveTextContent("5 / 120g");
  });

  it("offers the scan as the main action", async () => {
    render(<NutritionHome />);

    expect(await screen.findByTestId("nutrition-scan-cta")).toHaveTextContent(
      "Quét món ăn của tôi",
    );
  });

  it("lists the meals of the day", async () => {
    render(<NutritionHome />);

    const rows = await screen.findAllByTestId("nutrition-meal-row");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent("Cơm trắng");
    expect(rows[0]).toHaveTextContent("Bữa trưa");
  });

  it("shows an empty state when nothing is logged", async () => {
    getHistory.mockResolvedValue({ meals: [] });
    render(<NutritionHome />);

    expect(await screen.findByTestId("nutrition-empty")).toBeInTheDocument();
  });

  it("says that there is no target yet when the plan is missing", async () => {
    getToday.mockResolvedValue({
      date: "2026-11-12",
      consumed: { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 },
      target: null,
      remaining: null,
    });
    render(<NutritionHome />);

    expect(
      await screen.findByTestId("nutrition-no-target"),
    ).toBeInTheDocument();
  });

  it("removes a meal", async () => {
    const user = userEvent.setup();
    render(<NutritionHome />);

    await user.click(
      await screen.findByRole("button", { name: /Xoá bữa Bữa trưa/ }),
    );

    await waitFor(() => {
      expect(deleteMeal).toHaveBeenCalledWith("meal-1");
    });
  });

  it("sends an unauthenticated visitor to the login screen", async () => {
    const { ApiError } = await import("./api");
    getToday.mockRejectedValue(
      new ApiError("SESSION_INVALID", "Session invalid"),
    );

    render(<NutritionHome />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });

  it("shows an error state when the day cannot be loaded", async () => {
    getToday.mockRejectedValue(new Error("We couldn't load your nutrition."));
    render(<NutritionHome />);

    expect(
      await screen.findByRole("heading", { level: 1 }),
    ).toHaveTextContent(/Không tải được dữ liệu dinh dưỡng của bạn/i);
    expect(
      screen.getByText("Không tải được dữ liệu dinh dưỡng của bạn."),
    ).toBeInTheDocument();
  });
});
