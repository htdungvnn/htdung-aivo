import { describe, expect, it } from "vitest";

import {
  coversRemainingCalories,
  dayEnergyBalance,
  nextMealOption,
  planDayMeals,
  remainingEnergy,
  slotTargets,
  type MealOption,
} from "./meal-suggestion";

const options: MealOption[] = [
  { id: "pho", mealTypes: ["BREAKFAST", "LUNCH"], calories: 450, protein: 25 },
  { id: "banh-mi", mealTypes: ["BREAKFAST"], calories: 350, protein: 14 },
  { id: "com-ga", mealTypes: ["LUNCH", "DINNER"], calories: 650, protein: 38 },
  { id: "bun-cha", mealTypes: ["LUNCH", "DINNER"], calories: 600, protein: 30 },
  { id: "canh-ca", mealTypes: ["DINNER"], calories: 500, protein: 35 },
  { id: "salad", mealTypes: ["DINNER"], calories: 250, protein: 20 },
];

describe("the energy left for the day", () => {
  it("is the target minus what was eaten", () => {
    expect(
      remainingEnergy({
        targetCalories: 1900,
        targetProteinGrams: 110,
        consumedCalories: 600,
        consumedProteinGrams: 30,
      }),
    ).toEqual({ calories: 1300, proteinGrams: 80 });
  });

  it("never goes below zero", () => {
    expect(
      remainingEnergy({
        targetCalories: 1900,
        targetProteinGrams: 110,
        consumedCalories: 2400,
        consumedProteinGrams: 140,
      }),
    ).toEqual({ calories: 0, proteinGrams: 0 });
  });

  it("is unknown without a target", () => {
    expect(
      remainingEnergy({
        targetCalories: null,
        targetProteinGrams: null,
        consumedCalories: 0,
        consumedProteinGrams: 0,
      }),
    ).toBeNull();
  });
});

describe("the balance of the day", () => {
  it("shows the target, what was eaten, what the activities burn and what is left", () => {
    expect(
      dayEnergyBalance({ targetCalories: 1900, consumedCalories: 600, burnedCalories: 250 }),
    ).toEqual({ targetCalories: 1900, consumedCalories: 600, burnedCalories: 250, remainingCalories: 1300 });
  });

  it("keeps a missing value missing", () => {
    expect(
      dayEnergyBalance({ targetCalories: null, consumedCalories: 0, burnedCalories: null }),
    ).toEqual({ targetCalories: null, consumedCalories: 0, burnedCalories: null, remainingCalories: null });
  });
});

describe("the target of the meal slots", () => {
  it("splits what is left over the slots still to come", () => {
    const targets = slotTargets(["LUNCH", "DINNER"], { calories: 1300, proteinGrams: 80 });

    // Lunch 35 % and dinner 40 % of a day, normalized over the two slots.
    expect(targets.LUNCH!.calories).toBe(607);
    expect(targets.DINNER!.calories).toBe(693);
    expect(targets.LUNCH!.calories + targets.DINNER!.calories).toBe(1300);
  });
});

describe("the meals of the day", () => {
  it("picks for every slot the dish closest to its target", () => {
    const plan = planDayMeals({
      slots: ["LUNCH", "DINNER"],
      remaining: { calories: 1300, proteinGrams: 80 },
      options,
    });

    expect(plan.map((entry) => entry.slot)).toEqual(["LUNCH", "DINNER"]);
    // Lunch aims at 607 kcal and 37 g of protein: the chicken rice (650 kcal,
    // 38 g) is closer than the bun cha (600 kcal, 30 g) once the protein
    // counts. Dinner then gets the closest dish that is left.
    expect(plan[0]!.choice?.id).toBe("com-ga");
    expect(plan[1]!.choice?.id).toBe("bun-cha");
  });

  it("never picks the same dish twice in a day", () => {
    const plan = planDayMeals({
      slots: ["LUNCH", "DINNER"],
      remaining: { calories: 1300, proteinGrams: 80 },
      options,
    });

    expect(new Set(plan.map((entry) => entry.choice?.id)).size).toBe(2);
  });

  it("offers a short list of the best options of each slot", () => {
    const plan = planDayMeals({
      slots: ["DINNER"],
      remaining: { calories: 700, proteinGrams: 40 },
      options,
    });

    expect(plan[0]!.shortlist.length).toBeLessThanOrEqual(3);
    expect(plan[0]!.shortlist[0]!.id).toBe(plan[0]!.choice!.id);
  });

  it("answers no dish for a slot without an option", () => {
    const plan = planDayMeals({
      slots: ["BREAKFAST"],
      remaining: { calories: 400, proteinGrams: 20 },
      options: options.filter((option) => !option.mealTypes.includes("BREAKFAST")),
    });

    expect(plan[0]!.choice).toBeNull();
  });

  it("is the same plan for the same input", () => {
    const input = { slots: ["LUNCH" as const], remaining: { calories: 600, proteinGrams: 30 }, options };
    expect(planDayMeals(input)).toEqual(planDayMeals(input));
  });
});

describe("the next dish of a slot", () => {
  it("picks the best dish the user has not seen yet", () => {
    const next = nextMealOption({
      slot: "DINNER",
      target: { calories: 650, proteinGrams: 38 },
      options,
      exclude: ["com-ga"],
    });

    expect(next?.id).not.toBe("com-ga");
    expect(next?.mealTypes).toContain("DINNER");
  });

  it("answers nothing when every dish was seen", () => {
    expect(
      nextMealOption({
        slot: "BREAKFAST",
        target: { calories: 400, proteinGrams: 20 },
        options,
        exclude: ["pho", "banh-mi"],
      }),
    ).toBeNull();
  });
});

describe("a main meal slot", () => {
  const juice: MealOption = {
    id: "nuoc-cam",
    mealTypes: ["SNACK", "BREAKFAST"],
    calories: 113,
    protein: 1.8,
    drinkOnly: true,
  };
  const fruit: MealOption = {
    id: "chuoi",
    mealTypes: ["SNACK", "BREAKFAST"],
    calories: 120,
    protein: 1.5,
  };

  it("never picks a drink, even when it is the only breakfast option", () => {
    const plan = planDayMeals({
      slots: ["BREAKFAST"],
      remaining: { calories: 120, proteinGrams: 2 },
      options: [juice],
    });

    expect(plan[0]!.choice).toBeNull();
    expect(plan[0]!.shortlist).toEqual([]);
  });

  it("only picks a dish that brings the minimum share of the slot", () => {
    // Breakfast aims at 500 kcal and 30 g: the bread brings more than half of
    // the calories and a quarter of the protein, the fruit does not.
    const plan = planDayMeals({
      slots: ["BREAKFAST"],
      remaining: { calories: 500, proteinGrams: 30 },
      options: [juice, fruit, options[1]!],
    });

    expect(plan[0]!.choice?.id).toBe("banh-mi");
    expect(plan[0]!.shortlist.map((option) => option.id)).toEqual(["banh-mi"]);
  });

  it("leaves the slot empty rather than offering a side as the meal", () => {
    const plan = planDayMeals({
      slots: ["BREAKFAST"],
      remaining: { calories: 500, proteinGrams: 30 },
      options: [juice, fruit],
    });

    expect(plan[0]!.choice).toBeNull();
  });

  it("never swaps to a drink either", () => {
    expect(
      nextMealOption({
        slot: "BREAKFAST",
        target: { calories: 400, proteinGrams: 20 },
        options: [juice],
        exclude: [],
      }),
    ).toBeNull();
  });
});

describe("a dish that uses up the remaining calories", () => {
  it("is within 15 % of what is left", () => {
    expect(coversRemainingCalories(600, 650)).toBe(true);
    expect(coversRemainingCalories(740, 650)).toBe(true);
  });

  it("is not a third of what is left", () => {
    expect(coversRemainingCalories(693, 2265)).toBe(false);
  });

  it("is not a dish far above what is left", () => {
    expect(coversRemainingCalories(900, 650)).toBe(false);
  });

  it("never applies once nothing is left", () => {
    expect(coversRemainingCalories(0, 0)).toBe(false);
  });
});
