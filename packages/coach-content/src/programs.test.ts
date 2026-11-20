import { describe, expect, it } from "vitest";

import type { ExerciseId } from "@aivo/types";

import { EXERCISE_CATALOGUE } from "./catalogue";
import { PROGRAM_TEMPLATES, PROGRAM_TEMPLATE_VERSION } from "./programs";
describe("the program templates", () => {
  it("carries five templates", () => {
    expect(PROGRAM_TEMPLATES).toHaveLength(5);
  });

  it("gives every template a unique identifier", () => {
    const ids = PROGRAM_TEMPLATES.map((template) => template.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every template the version of the library", () => {
    for (const template of PROGRAM_TEMPLATES) {
      expect(template.version, template.id).toBe(PROGRAM_TEMPLATE_VERSION);
    }
  });

  it("gives every template as many days as it trains", () => {
    for (const template of PROGRAM_TEMPLATES) {
      expect(template.days, template.id).toHaveLength(template.daysPerWeek);
    }
  });

  it("never prescribes an exercise the catalogue does not know", () => {
    for (const template of PROGRAM_TEMPLATES) {
      for (const day of template.days) {
        for (const slot of day.slots) {
          expect(EXERCISE_CATALOGUE[slot.exerciseId], slot.exerciseId).toBeDefined();
        }
      }
    }
  });

  it("gives every slot the pattern of its exercise", () => {
    for (const template of PROGRAM_TEMPLATES) {
      for (const day of template.days) {
        for (const slot of day.slots) {
          expect(slot.pattern, slot.exerciseId).toBe(
            EXERCISE_CATALOGUE[slot.exerciseId].pattern,
          );
        }
      }
    }
  });

  it("never prescribes the same exercise twice in a day", () => {
    for (const template of PROGRAM_TEMPLATES) {
      for (const day of template.days) {
        const exercises = day.slots.map((slot) => slot.exerciseId);

        expect(new Set(exercises).size, day.label).toBe(exercises.length);
      }
    }
  });

  it("never trains the same main muscle twice in a day", () => {
    const mainMuscleOf = (exerciseId: string) => {
      const metadata = EXERCISE_CATALOGUE[exerciseId as keyof typeof EXERCISE_CATALOGUE];

      return Object.entries(metadata.muscles).reduce((best, current) =>
        current[1] > best[1] ? current : best,
      )[0];
    };

    for (const template of PROGRAM_TEMPLATES) {
      for (const day of template.days) {
        const muscles = day.slots.map((slot) => mainMuscleOf(slot.exerciseId));

        expect(new Set(muscles).size, `${day.label} repeats a muscle`).toBe(
          muscles.length,
        );
      }
    }
  });

  it("prescribes a set and either repetitions or a hold", () => {
    for (const template of PROGRAM_TEMPLATES) {
      for (const day of template.days) {
        for (const slot of day.slots) {
          expect(slot.sets, slot.exerciseId).toBeGreaterThan(0);

          const hasReps = slot.reps !== null;
          const hasHold = slot.holdSeconds !== null;

          expect(hasReps !== hasHold, slot.exerciseId).toBe(true);
        }
      }
    }
  });

  it("aims every slot at a difficulty between zero and one", () => {
    for (const template of PROGRAM_TEMPLATES) {
      for (const day of template.days) {
        for (const slot of day.slots) {
          expect(slot.targetDifficulty, slot.exerciseId).toBeGreaterThan(0);
          expect(slot.targetDifficulty, slot.exerciseId).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("prescribes every exercise of the catalogue", () => {
    const prescribed = new Set(
      PROGRAM_TEMPLATES.flatMap((template) =>
        template.days.flatMap((day) => day.slots.map((slot) => slot.exerciseId)),
      ),
    );

    for (const exerciseId of Object.keys(EXERCISE_CATALOGUE) as ExerciseId[]) {
      expect(prescribed.has(exerciseId), exerciseId).toBe(true);
    }
  });

  it("prescribes the eight exercises of the second phase", () => {
    const prescribed = new Set(
      PROGRAM_TEMPLATES.flatMap((template) =>
        template.days.flatMap((day) => day.slots.map((slot) => slot.exerciseId)),
      ),
    );

    for (const exerciseId of [
      "TRICEP_DIP",
      "INVERTED_ROW",
      "SINGLE_LEG_GLUTE_BRIDGE",
      "FARMER_CARRY",
      "TORSO_TWIST",
      "JUMPING_JACK",
      "HIGH_KNEES",
      "PLANK_SHOULDER_TAP",
    ] as ExerciseId[]) {
      expect(prescribed.has(exerciseId), exerciseId).toBe(true);
    }
  });

  it("prescribes the cardio in the conditioning template", () => {
    const conditioning = PROGRAM_TEMPLATES.find(
      (template) => template.focus === "CONDITIONING",
    )!;

    const prescribed = conditioning.days.flatMap((day) =>
      day.slots.map((slot) => slot.exerciseId),
    );

    expect(prescribed).toContain("JUMPING_JACK");
    expect(prescribed).toContain("HIGH_KNEES");
  });
});
