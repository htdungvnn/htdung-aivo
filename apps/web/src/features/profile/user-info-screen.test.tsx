import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { UserInfoScreen } from "./user-info-screen";

const getProfileBody = vi.fn();
const getProfilePreferences = vi.fn();

vi.mock("./api", () => ({
  getProfileBody: () => getProfileBody(),
  getProfilePreferences: () => getProfilePreferences(),
}));

const body = {
  age: 28,
  physiologicalProfile: "FEMALE",
  heightCm: 165,
  weightKg: 58,
  units: "METRIC",
  nutrition: {
    dailyCalories: 1850,
    proteinGrams: 110,
    fatGrams: 60,
    carbohydrateGrams: 200,
  },
  hasPlan: true,
};

const preferences = {
  primaryGoal: "LOSE_WEIGHT",
  targetWeightKg: 52,
  units: "METRIC",
};

describe("the information of the user", () => {
  beforeEach(() => {
    getProfileBody.mockReset();
    getProfilePreferences.mockReset();
  });

  it("shows every value of the body and of the goal", async () => {
    getProfileBody.mockResolvedValue(body);
    getProfilePreferences.mockResolvedValue(preferences);

    render(<UserInfoScreen />);

    expect(await screen.findByTestId("user-info-age")).toHaveTextContent("28");
    expect(screen.getByTestId("user-info-height")).toHaveTextContent("165 cm");
    expect(screen.getByTestId("user-info-weight")).toHaveTextContent("58 kg");
    expect(screen.getByTestId("user-info-targetWeight")).toHaveTextContent(
      "52 kg",
    );
    expect(screen.getByTestId("user-info-physiologicalProfile")).toHaveTextContent(
      "Nữ",
    );
  });

  it("shows the target the server computed", async () => {
    getProfileBody.mockResolvedValue(body);
    getProfilePreferences.mockResolvedValue(preferences);

    render(<UserInfoScreen />);

    expect(await screen.findByTestId("user-info-target")).toHaveTextContent(
      /1\.850 kcal · 110 g protein/,
    );
  });

  it("says a value is missing instead of showing a zero", async () => {
    getProfileBody.mockResolvedValue({
      ...body,
      age: null,
      weightKg: null,
    });
    getProfilePreferences.mockResolvedValue({
      ...preferences,
      targetWeightKg: null,
    });

    render(<UserInfoScreen />);

    expect(await screen.findByTestId("user-info-age")).toHaveTextContent(
      "Chưa đặt",
    );
    expect(screen.getByTestId("user-info-weight")).toHaveTextContent("Chưa đặt");
    expect(screen.getByTestId("user-info-targetWeight")).toHaveTextContent(
      "Chưa đặt",
    );
  });

  it("sends every row to the screen that edits it", async () => {
    getProfileBody.mockResolvedValue(body);
    getProfilePreferences.mockResolvedValue(preferences);

    render(<UserInfoScreen />);

    const goal = await screen.findByTestId("user-info-goal");
    const age = screen.getByTestId("user-info-age");

    expect(goal.closest("a")).toHaveAttribute("href", "/profile/goals");
    expect(age.closest("a")).toHaveAttribute("href", "/profile/body");
  });

  it("shows an error state when the load fails", async () => {
    getProfileBody.mockRejectedValue(new Error("boom"));
    getProfilePreferences.mockResolvedValue(preferences);

    render(<UserInfoScreen />);

    expect(
      await screen.findByText("Không tải được thông tin của bạn."),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("boom");
  });
});
