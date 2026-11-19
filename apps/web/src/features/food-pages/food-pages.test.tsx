import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FOOD_PAGES, findFoodPage } from "@aivo/nutrition-content";

import { FoodDetail } from "./food-detail";
import { FoodIndex } from "./food-index";

function pho() {
  const page = findFoodPage("pho-bo");
  if (!page) {
    throw new Error("The library has no phở bò.");
  }
  return page;
}

describe("FoodDetail", () => {
  it("answers the question of the page in its first sentence", () => {
    render(<FoodDetail page={pho()} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Phở bò bao nhiêu calo?" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("food-answer")).toHaveTextContent(
      "Một phần Phở bò thông thường nặng khoảng 700 g và có khoảng 455 kcal.",
    );
  });

  it("shows the nutrition of a serving and of 100 grams", () => {
    render(<FoodDetail page={pho()} />);

    const energy = screen.getByRole("row", { name: /năng lượng/i });
    expect(within(energy).getByText("455 kcal")).toBeInTheDocument();
    expect(within(energy).getByText("65 kcal")).toBeInTheDocument();
  });

  it("says where the numbers come from", () => {
    render(<FoodDetail page={pho()} />);

    expect(screen.getByText(/USDA FoodData Central/)).toBeInTheDocument();
  });

  it("sends the visitor to the sign-up", () => {
    render(<FoodDetail page={pho()} />);

    expect(screen.getByTestId("food-page-cta")).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("links to other dishes of the same group", () => {
    render(<FoodDetail page={pho()} />);

    const related = screen.getByRole("region", { name: "Món cùng nhóm" });
    expect(within(related).getAllByRole("link").length).toBeGreaterThan(0);
  });
});

describe("FoodIndex", () => {
  it("links to the page of every food of the library", () => {
    render(<FoodIndex />);

    for (const page of FOOD_PAGES) {
      expect(screen.getByTestId(`food-link-${page.slug}`)).toHaveAttribute(
        "href",
        `/calo/${page.slug}`,
      );
    }
  });
});
