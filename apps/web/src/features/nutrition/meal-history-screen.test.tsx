import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MealHistoryScreen } from "./meal-history-screen";

const push = vi.fn();
const replace = vi.fn();

const router = { push, replace };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

const getHistory = vi.fn();

vi.mock("./api", () => ({
  getHistory: (from: string, to: string) => getHistory(from, to),
  ApiError: class ApiError extends Error {
    readonly code: string;

    constructor(code: string, message: string) {
      super(message);
      this.code = code;
    }
  },
}));

const meal = {
  id: "meal-1",
  userId: "user-1",
  type: "LUNCH",
  consumedAt: "2026-11-12T04:00:00.000Z",
  foods: [],
  nutrition: {
    calories: 234,
    protein: 4.9,
    carbohydrates: 51.5,
    fat: 0.4,
    fiber: 0.6,
  },
  source: "SCAN",
  scanId: null,
  createdAt: "2026-11-12T04:00:00.000Z",
};

describe("MealHistoryScreen", () => {
  beforeEach(() => {
    push.mockReset();
    replace.mockReset();
    getHistory.mockReset();
    getHistory.mockResolvedValue({ meals: [meal] });
  });

  it("asks the server for the last seven days", async () => {
    render(<MealHistoryScreen />);

    await waitFor(() => {
      expect(getHistory).toHaveBeenCalled();
    });

    const [from, to] = getHistory.mock.calls[0];
    expect(from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(to).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("groups the meals by day", async () => {
    render(<MealHistoryScreen />);

    expect(
      await screen.findByTestId("nutrition-history-day-2026-11-12"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("nutrition-history-meal-meal-1"),
    ).toHaveTextContent("Bữa trưa");
  });

  it("shows the total of the day", async () => {
    render(<MealHistoryScreen />);

    const day = await screen.findByTestId(
      "nutrition-history-day-2026-11-12",
    );
    expect(day).toHaveTextContent("234");
  });

  it("shows an empty state when the window holds no meal", async () => {
    getHistory.mockResolvedValue({ meals: [] });
    render(<MealHistoryScreen />);

    expect(
      await screen.findByTestId("nutrition-history-empty"),
    ).toBeInTheDocument();
  });

  it("asks for thirty days when the user widens the window", async () => {
    const user = userEvent.setup();
    render(<MealHistoryScreen />);

    await screen.findByTestId("nutrition-history-days");
    await user.click(screen.getByTestId("nutrition-history-span-30"));

    await waitFor(() => {
      expect(getHistory).toHaveBeenCalledTimes(2);
    });

    const [from, to] = getHistory.mock.calls[1];
    const span =
      (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      86_400_000;
    expect(span).toBe(29);
  });

  it("moves the window backwards and forwards", async () => {
    const user = userEvent.setup();
    render(<MealHistoryScreen />);

    await screen.findByTestId("nutrition-history-days");
    await user.click(screen.getByTestId("nutrition-history-previous"));

    await waitFor(() => {
      expect(getHistory).toHaveBeenCalledTimes(2);
    });

    const first = getHistory.mock.calls[0];
    const second = getHistory.mock.calls[1];
    expect(Date.parse(second[0])).toBeLessThan(Date.parse(first[0]));

    await user.click(screen.getByTestId("nutrition-history-next"));

    await waitFor(() => {
      expect(getHistory).toHaveBeenCalledTimes(3);
    });
  });

  it("shows an error when the history cannot be loaded", async () => {
    getHistory.mockRejectedValue(new Error("We couldn't load the history."));
    render(<MealHistoryScreen />);

    expect(
      await screen.findByRole("heading", { level: 2 }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Không tải được lịch sử bữa ăn."),
    ).toBeInTheDocument();
  });

  it("sends an unauthenticated visitor to the login screen", async () => {
    const { ApiError } = await import("./api");
    getHistory.mockRejectedValue(
      new ApiError("SESSION_INVALID", "Session invalid"),
    );
    render(<MealHistoryScreen />);

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });
});
