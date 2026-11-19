import { describe, expect, it } from "vitest";

import {
  FOOD_PAGES,
  findFoodPage,
  foodSlug,
  relatedFoodPages,
} from "./food-pages";
import { FOODS } from "./foods";

describe("foodSlug", () => {
  it("writes the Vietnamese name without its diacritics", () => {
    expect(foodSlug({ name: "Phở bò" })).toBe("pho-bo");
    expect(foodSlug({ name: "Bún bò Huế" })).toBe("bun-bo-hue");
  });

  it("writes the letter đ as d", () => {
    // NFD does not decompose "đ", so it needs its own rule.
    expect(foodSlug({ name: "Đậu phụ" })).toBe("dau-phu");
  });

  it("keeps only letters, digits and single dashes", () => {
    expect(foodSlug({ name: "Bánh mì (thịt) / pate" })).toBe(
      "banh-mi-thit-pate",
    );
  });
});

describe("FOOD_PAGES", () => {
  it("gives every food of the library one page", () => {
    expect(FOOD_PAGES).toHaveLength(FOODS.length);
  });

  it("never gives two foods the same address", () => {
    const slugs = FOOD_PAGES.map((page) => page.slug);

    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("states the nutrition of a typical serving from the library", () => {
    const pho = findFoodPage("pho-bo");

    expect(pho?.food.id).toBe("pho-beef");
    expect(pho?.servingGrams).toBe(700);
    // 65 kcal per 100 g × 700 g.
    expect(pho?.serving.calories).toBe(455);
    expect(pho?.per100g.calories).toBe(65);
  });
});

describe("findFoodPage", () => {
  it("returns nothing for an unknown address", () => {
    expect(findFoodPage("not-a-dish")).toBeNull();
  });
});

describe("relatedFoodPages", () => {
  it("offers other foods of the same category", () => {
    const pho = findFoodPage("pho-bo");
    if (!pho) {
      throw new Error("The library has no phở bò.");
    }

    const related = relatedFoodPages(pho, 4);

    expect(related.length).toBeGreaterThan(0);
    expect(related.length).toBeLessThanOrEqual(4);
    expect(related.every((page) => page.slug !== pho.slug)).toBe(true);
    expect(
      related.every((page) => page.food.category === pho.food.category),
    ).toBe(true);
  });
});
