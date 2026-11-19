import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RecommendationPanel } from "./recommendation-panel";

const getToday = vi.fn();
const getRecommendations = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("../api", () => ({
  ApiError: class ApiError extends Error {
    code = "";
  },
  createMeal: vi.fn(),
  getToday: () => getToday(),
  getRecommendations: () => getRecommendations(),
}));

describe("the recommendation panel without a nutrition target", () => {
  beforeEach(() => {
    getToday.mockReset();
    getRecommendations.mockReset();
  });

  it("explains the blocker and never asks for a menu", async () => {
    getToday.mockResolvedValue({ target: null });

    render(<RecommendationPanel />);

    const empty = await screen.findByTestId("nutrition-no-target");

    expect(empty).toHaveTextContent("Chưa có mục tiêu dinh dưỡng");
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/profile/body",
    );
    expect(getRecommendations).not.toHaveBeenCalled();
    expect(
      screen.queryByTestId("nutrition-recommendation-budget"),
    ).toBeNull();
  });

  it("asks for a menu when the target exists", async () => {
    getToday.mockResolvedValue({ target: { calories: 2000 } });
    getRecommendations.mockResolvedValue({
      recommendations: [],
      remaining: { calories: 1, protein: 1 },
      infeasible: false,
      notice: null,
    });

    render(<RecommendationPanel />);

    await waitFor(() => expect(getRecommendations).toHaveBeenCalled());
    expect(screen.queryByTestId("nutrition-no-target")).toBeNull();
  });
});
