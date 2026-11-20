import { describe, expect, it } from "vitest";

import {
  changePickedPortion,
  dayRangeOf,
  foodDisplayName,
  historyDays,
  mealDayKey,
  mealDisplayName,
  mealFoodInputs,
  parsePortion,
  pickFood,
  pickedNutrition,
  shiftDayKey,
  utcDayKey,
} from "./index";

const rice = {
  id: "food-1",
  name: "Cơm trắng",
  nameEn: "Steamed rice",
  amount: { value: 180, unit: "GRAM" as const },
  grams: 180,
  nutrition: {
    calories: 234,
    protein: 4.9,
    carbohydrates: 51.5,
    fat: 0.4,
    fiber: 0.6,
  },
  source: "AIVO_CURATED" as const,
  confidence: null,
};

const pork = {
  ...rice,
  id: "food-2",
  name: "Thịt lợn nướng",
  nameEn: "Grilled pork",
  nutrition: {
    calories: 288,
    protein: 26.4,
    carbohydrates: 0,
    fat: 18.2,
    fiber: 0,
  },
};

/** A food of the curated library, as the search returns it. */
const riceOption = {
  id: "food-1",
  name: "Cơm trắng",
  nameEn: "Steamed rice",
  category: "RICE" as const,
  typicalServingGrams: 180,
  nutritionPer100g: rice.nutrition,
  price: null,
};

const porkOption = {
  ...riceOption,
  id: "food-2",
  name: "Thịt lợn nướng",
  nameEn: "Grilled pork",
  nutritionPer100g: pork.nutrition,
};

const meal = (
  id: string,
  consumedAt: string,
  foods: typeof rice[] = [rice],
  nutrition = foods[0]?.nutrition ?? {
    calories: 0,
    protein: 0,
    carbohydrates: 0,
    fat: 0,
    fiber: 0,
  },
) => ({
  id,
  userId: "user-1",
  type: "LUNCH" as const,
  consumedAt,
  foods,
  nutrition,
  source: "MANUAL" as const,
  scanId: null,
  hasPhoto: false,
  aiNutrition: null,
  createdAt: consumedAt,
});

describe("utcDayKey", () => {
  it("reads the day of a moment in UTC", () => {
    expect(utcDayKey(new Date("2026-11-16T23:30:00.000Z"))).toBe(
      "2026-11-16",
    );
  });
});

describe("mealDayKey", () => {
  it("puts a late meal in the day it was eaten", () => {
    expect(mealDayKey(meal("meal-1", "2026-11-16T23:30:00.000Z"))).toBe(
      "2026-11-16",
    );
  });

  it("keeps an unreadable timestamp as it is", () => {
    expect(mealDayKey(meal("meal-1", "not-a-date"))).toBe("not-a-date");
  });
});

describe("shiftDayKey", () => {
  it("moves a day backwards", () => {
    expect(shiftDayKey("2026-11-16", -1)).toBe("2026-11-15");
  });

  it("moves a day forwards across a month boundary", () => {
    expect(shiftDayKey("2026-11-30", 1)).toBe("2026-12-01");
  });

  it("keeps a day that is not a date", () => {
    expect(shiftDayKey("not-a-date", 1)).toBe("not-a-date");
  });
});

describe("dayRangeOf", () => {
  it("covers the last day and the days before it", () => {
    expect(dayRangeOf(7, "2026-11-16")).toEqual({
      from: "2026-11-10",
      to: "2026-11-16",
    });
  });

  it("covers a single day", () => {
    expect(dayRangeOf(1, "2026-11-16")).toEqual({
      from: "2026-11-16",
      to: "2026-11-16",
    });
  });
});

describe("foodDisplayName", () => {
  it("shows the Vietnamese name to a Vietnamese reader", () => {
    expect(foodDisplayName(rice, "vi")).toBe("Cơm trắng");
  });

  it("shows the English name to an English reader", () => {
    expect(foodDisplayName(rice, "en")).toBe("Steamed rice");
  });

  it("falls back to the Vietnamese name when there is no English one", () => {
    expect(
      foodDisplayName({ name: "Món lạ", nameEn: null }, "en"),
    ).toBe("Món lạ");
  });
});

describe("mealDisplayName", () => {
  it("joins the names of the foods", () => {
    expect(mealDisplayName(meal("meal-1", "2026-11-16T12:00:00.000Z", [rice, pork]), "vi")).toBe(
      "Cơm trắng, Thịt lợn nướng",
    );
  });
});

describe("historyDays", () => {
  it("groups the meals by day, newest day first", () => {
    const days = historyDays([
      meal("meal-1", "2026-11-15T12:00:00.000Z"),
      meal("meal-2", "2026-11-16T12:00:00.000Z"),
      meal("meal-3", "2026-11-16T19:00:00.000Z"),
    ]);

    expect(days.map((day) => day.date)).toEqual(["2026-11-16", "2026-11-15"]);
    expect(days[0]?.meals).toHaveLength(2);
  });

  it("sums the nutrition of the meals of a day", () => {
    const days = historyDays([
      meal("meal-1", "2026-11-16T12:00:00.000Z"),
      meal("meal-2", "2026-11-16T19:00:00.000Z", [pork], pork.nutrition),
    ]);

    expect(days[0]?.totals.calories).toBe(234 + 288);
  });

  it("returns no day for no meal", () => {
    expect(historyDays([])).toEqual([]);
  });
});

describe("parsePortion", () => {
  it("reads the grams of a typed portion", () => {
    expect(parsePortion("90", 180)).toEqual({ text: "90", grams: 90 });
  });

  it("keeps only the digits of the text", () => {
    expect(parsePortion("1 2 0g", 180)).toEqual({ text: "120", grams: 120 });
  });

  it("keeps the previous portion when the text is empty", () => {
    expect(parsePortion("", 180)).toEqual({ text: "", grams: 180 });
  });

  it("keeps the previous portion when the text is zero", () => {
    expect(parsePortion("0", 180)).toEqual({ text: "0", grams: 180 });
  });
});

describe("pickedNutrition", () => {
  it("sums the nutrition of the picked portions", () => {
    const totals = pickedNutrition([
      { food: { nutritionPer100g: rice.nutrition }, grams: 100 },
      { food: { nutritionPer100g: pork.nutrition }, grams: 100 },
    ]);

    expect(totals.calories).toBe(234 + 288);
  });

  it("scales the nutrition to the portion", () => {
    const totals = pickedNutrition([
      { food: { nutritionPer100g: rice.nutrition }, grams: 50 },
    ]);

    expect(totals.calories).toBe(117);
  });

  it("returns an empty summary when nothing is picked", () => {
    expect(pickedNutrition([]).calories).toBe(0);
  });
});

describe("pickFood", () => {
  it("adds a food with its typical serving", () => {
    const picked = pickFood([], riceOption);

    expect(picked).toHaveLength(1);
    expect(picked[0]?.grams).toBe(180);
    expect(picked[0]?.text).toBe("180");
  });

  it("keeps a second copy of the same food out of the meal", () => {
    const picked = pickFood(pickFood([], riceOption), riceOption);

    expect(picked).toHaveLength(1);
  });
});

describe("mealFoodInputs", () => {
  it("maps the foods of a meal onto the body the diary accepts", () => {
    const inputs = mealFoodInputs({ foods: [rice] });

    expect(inputs).toEqual([
      {
        name: "Cơm trắng",
        amount: { value: 180, unit: "GRAM" },
        grams: 180,
      },
    ]);
  });

  it("maps every food of the meal", () => {
    const inputs = mealFoodInputs({ foods: [rice, pork] });

    expect(inputs).toHaveLength(2);
    expect(inputs[1]?.grams).toBe(180);
    expect(inputs[1]?.name).toBe("Thịt lợn nướng");
  });

  it("never invents a food", () => {
    expect(mealFoodInputs({ foods: [] })).toEqual([]);
  });
});

describe("changePickedPortion", () => {  it("changes the grams of the food", () => {
    const picked = changePickedPortion(
      pickFood([], riceOption),
      riceOption.id,
      "90",
    );

    expect(picked[0]?.grams).toBe(90);
    expect(picked[0]?.text).toBe("90");
  });

  it("leaves the other foods alone", () => {
    const picked = changePickedPortion(
      pickFood(pickFood([], riceOption), porkOption),
      riceOption.id,
      "90",
    );

    expect(picked.find((entry) => entry.food.id === porkOption.id)?.grams).toBe(
      180,
    );
  });
});
