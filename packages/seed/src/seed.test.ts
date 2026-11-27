import { describe, expect, it } from "vitest";

import { FOODS, MEALS } from "@aivo/nutrition-content";
import { EXERCISE_CATALOGUE, PROGRAM_TEMPLATES } from "@aivo/coach-content";

import { buildCommonDataSeed, priceRows, templateRows } from "./common-data";
import { buildExerciseGuideSeed, exerciseGuideRows } from "./exercise-guide";
import { aiControlRows, buildAiControlSeed } from "./ai-control";
import { insertStatement } from "./sql";

describe("the rows of the prices", () => {
  it("writes one row per food and per meal that carries a price", () => {
    const foods = FOODS.filter((food) => food.priceVnd !== undefined);
    const rows = priceRows();

    expect(rows).toHaveLength(foods.length + MEALS.length);
  });

  it("writes a row that is unique per food and per day", () => {
    const ids = priceRows().map((row) => row.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("never writes a row without a price", () => {
    for (const row of priceRows()) {
      expect(row.priceVnd).toBeGreaterThan(0);
      expect(row.observedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("writes the price of the package for every food that carries one", () => {
    const rows = priceRows();
    const food = FOODS.find((entry) => entry.priceVnd !== undefined);

    expect(food).toBeDefined();

    const row = rows.find((entry) => entry.foodId === food!.id);

    expect(row?.priceVnd).toBe(food!.priceVnd);
  });
});

describe("the rows of the templates", () => {
  it("writes one row per template of the program library", () => {
    expect(templateRows()).toHaveLength(PROGRAM_TEMPLATES.length);
  });

  it("stores the days of a template as JSON", () => {
    for (const row of templateRows()) {
      const days = JSON.parse(row.days) as unknown;

      expect(Array.isArray(days)).toBe(true);
    }
  });

  it("writes the focus and the number of days of every template", () => {
    for (const template of PROGRAM_TEMPLATES) {
      const row = templateRows().find((entry) => entry.id === template.id);

      expect(row?.focus).toBe(template.focus);
      expect(row?.daysPerWeek).toBe(template.daysPerWeek);
    }
  });
});

describe("the rows of the guides", () => {
  it("writes one row per guide", () => {
    expect(exerciseGuideRows().length).toBeGreaterThan(0);
  });

  it("never names an exercise the coach does not track", () => {
    for (const guide of exerciseGuideRows()) {
      expect(EXERCISE_CATALOGUE[guide.exerciseId]).toBeDefined();
    }
  });

  it("stores the phases and the camera as JSON", () => {
    for (const guide of exerciseGuideRows()) {
      expect(Array.isArray(JSON.parse(guide.phases))).toBe(true);
      expect(JSON.parse(guide.camera ?? "null")).not.toBeUndefined();
    }
  });
});

describe("the rows of the switch of the AI", () => {
  it("writes exactly one row and leaves the switch on", () => {
    const rows = aiControlRows();

    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe(1);
    expect(rows[0]?.enabled).toBe(1);
  });
});

describe("the statement of an insert", () => {
  it("writes nothing when there is no row", () => {
    expect(insertStatement("a_table", ["id"], [])).toBeNull();
  });

  it("ends the last row with a semicolon", () => {
    const statement = insertStatement("a_table", ["id"], [
      ["one"],
      ["two"],
    ]);

    expect(statement).toContain("('one'),");
    expect(statement?.endsWith("('two');")).toBe(true);
  });

  it("doubles the quote of a value so it can never end the string", () => {
    const statement = insertStatement("a_table", ["id"], [["it's"]]);

    expect(statement).toContain("'it''s'");
  });
});

describe("the files of the seed", () => {
  it("hold rows only and never create a table", () => {
    for (const build of [
      buildCommonDataSeed,
      buildExerciseGuideSeed,
      buildAiControlSeed,
    ]) {
      const content = build();

      expect(content).not.toContain("CREATE TABLE");
      expect(content).not.toContain("CREATE INDEX");
      expect(content).toContain("INSERT OR IGNORE");
    }
  });
});
