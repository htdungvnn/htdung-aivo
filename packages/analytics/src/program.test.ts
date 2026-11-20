import { describe, expect, it } from "vitest";

import { PROGRAM_TEMPLATES } from "@aivo/coach-content";
import type { Equipment, ProgramTemplate } from "@aivo/types";

import {
  buildProgram,
  canPerform,
  scoreTemplate,
  selectTemplate,
  sessionFromProgramDay,
  substituteExercise,
} from "./program";

/**
 * The templates of the library.
 */
const templates: ProgramTemplate[] = PROGRAM_TEMPLATES;

/**
 * A user with no equipment at all.
 */
const noEquipment: never[] = [];

describe("the selection of a template", () => {
  it("selects the full body template for a beginner with no equipment", () => {
    const template = selectTemplate(
      {
        goal: "LOSE_FAT",
        daysPerWeek: 3,
        availableEquipment: noEquipment,
        trainingExperience: "BEGINNER",
        recovery: "GOOD",
      },
      templates,
    );

    expect(template).not.toBeNull();
    expect(template!.focus).toBe("FULL_BODY");
  });

  it("never prescribes an exercise the user cannot perform", () => {
    const template = selectTemplate(
      {
        goal: "BUILD_MUSCLE",
        daysPerWeek: 6,
        availableEquipment: noEquipment,
        trainingExperience: "EXPERIENCED",
        recovery: "GOOD",
      },
      templates,
    );

    expect(template).not.toBeNull();

    const days = buildProgram({
      template: template!,
      durationMinutes: 45,
      recovery: "GOOD",
      availableEquipment: noEquipment,
    });

    for (const slot of days.flatMap((day) => day.slots)) {
      expect(canPerform(slot.exerciseId, noEquipment), slot.exerciseId).toBe(
        true,
      );
    }
  });

  it("selects the muscle split for an experienced user with the equipment", () => {
    const template = selectTemplate(
      {
        goal: "BUILD_MUSCLE",
        daysPerWeek: 6,
        availableEquipment: ["DUMBBELLS", "BODYWEIGHT"],
        trainingExperience: "EXPERIENCED",
        recovery: "GOOD",
      },
      templates,
    );

    expect(template).not.toBeNull();
    expect(template!.focus).toBe("PPL");
  });

  it("prefers the conditioning template for the fitness goal", () => {
    const template = selectTemplate(
      {
        goal: "IMPROVE_FITNESS",
        daysPerWeek: 3,
        availableEquipment: noEquipment,
        trainingExperience: "REGULAR",
        recovery: "GOOD",
      },
      templates,
    );

    expect(template).not.toBeNull();
    expect(template!.focus).toBe("CONDITIONING");
  });

  it("returns nothing when there is no template", () => {
    expect(
      selectTemplate(
        {
          goal: "LOSE_FAT",
          daysPerWeek: 3,
          availableEquipment: noEquipment,
          trainingExperience: "BEGINNER",
          recovery: "GOOD",
        },
        [],
      ),
    ).toBeNull();
  });

  it("scores a template that matches nothing below a template that matches", () => {
    const user = {
      goal: "BUILD_MUSCLE" as const,
      daysPerWeek: 6,
      availableEquipment: ["DUMBBELLS", "BODYWEIGHT"] as Equipment[],
      trainingExperience: "EXPERIENCED" as const,
      recovery: "GOOD" as const,
    };

    const ppl = templates.find((template) => template.focus === "PPL")!;
    const mobility = templates.find((template) => template.focus === "MOBILITY")!;

    expect(scoreTemplate(ppl, user)!).toBeGreaterThan(
      scoreTemplate(mobility, user)!,
    );
  });

  it("scores nothing for a template the user cannot perform at all", () => {
    const pull = {
      id: "template-pull",
      focus: "PPL" as const,
      daysPerWeek: 1,
      version: "test",
      days: [
        {
          label: "Pull",
          slots: [
            {
              pattern: "PULL" as const,
              exerciseId: "BICEP_CURL" as const,
              sets: 3,
              reps: 12,
              holdSeconds: null,
              targetDifficulty: 0.6,
            },
          ],
        },
      ],
    };

    expect(
      scoreTemplate(pull, {
        goal: "BUILD_MUSCLE",
        daysPerWeek: 1,
        availableEquipment: noEquipment,
        trainingExperience: "EXPERIENCED",
        recovery: "GOOD",
      }),
    ).toBeNull();
  });
});

describe("the build of a program", () => {
  const fullBody = templates.find((template) => template.focus === "FULL_BODY")!;

  it("keeps every day of the template", () => {
    const days = buildProgram({
      template: fullBody,
      durationMinutes: 45,
      recovery: "GOOD",
    });

    expect(days).toHaveLength(fullBody.days.length);
  });

  it("keeps the label of the day", () => {
    const days = buildProgram({
      template: fullBody,
      durationMinutes: 45,
      recovery: "GOOD",
    });

    expect(days[0]!.label).toBe(fullBody.days[0]!.label);
  });

  it("drops the last slot of the day when the recovery is low", () => {
    const good = buildProgram({
      template: fullBody,
      durationMinutes: 60,
      recovery: "GOOD",
    });

    const low = buildProgram({
      template: fullBody,
      durationMinutes: 60,
      recovery: "LOW",
    });

    expect(low[0]!.slots.length).toBeLessThan(good[0]!.slots.length);
  });

  it("keeps fewer slots for a short session", () => {
    const short = buildProgram({
      template: fullBody,
      durationMinutes: 20,
      recovery: "GOOD",
    });

    const long = buildProgram({
      template: fullBody,
      durationMinutes: 60,
      recovery: "GOOD",
    });

    expect(short[0]!.slots.length).toBeLessThan(long[0]!.slots.length);
  });

  it("replaces an exercise the user cannot perform", () => {
    const days = buildProgram({
      template: fullBody,
      durationMinutes: 45,
      recovery: "GOOD",
      availableEquipment: [],
    });

    for (const slot of days[0]!.slots) {
      expect(canPerform(slot.exerciseId, []), slot.exerciseId).toBe(true);
    }
  });

  it("never prescribes the same exercise twice in a day", () => {
    const days = buildProgram({
      template: fullBody,
      durationMinutes: 45,
      recovery: "GOOD",
    });

    for (const day of days) {
      const exercises = day.slots.map((slot) => slot.exerciseId);

      expect(new Set(exercises).size, day.label).toBe(exercises.length);
    }
  });

  it("never prescribes a pattern the user avoids", () => {
    const days = buildProgram({
      template: fullBody,
      durationMinutes: 45,
      recovery: "GOOD",
      avoidPatterns: ["CORE"],
    });

    for (const day of days) {
      for (const slot of day.slots) {
        expect(slot.pattern, slot.exerciseId).not.toBe("CORE");
      }
    }
  });

  it("keeps the dose of the slot when it substitutes the exercise", () => {
    const days = buildProgram({
      template: fullBody,
      durationMinutes: 45,
      recovery: "GOOD",
      availableEquipment: [],
    });

    const original = fullBody.days[0]!.slots[0]!;
    const built = days[0]!.slots[0]!;

    expect(built.sets).toBe(original.sets);
    expect(built.reps).toBe(original.reps);
    expect(built.holdSeconds).toBe(original.holdSeconds);
  });
});

describe("the substitution of an exercise", () => {
  it("keeps the exercise when the user can perform it", () => {
    const slot = {
      pattern: "PUSH" as const,
      exerciseId: "PUSH_UP" as const,
      sets: 3,
      reps: 10,
      holdSeconds: null,
      targetDifficulty: 0.4,
    };

    expect(substituteExercise(slot, [], [])?.exerciseId).toBe("PUSH_UP");
  });

  it("finds another exercise of the same pattern", () => {
    const slot = {
      pattern: "PUSH" as const,
      exerciseId: "SHOULDER_PRESS" as const,
      sets: 3,
      reps: 12,
      holdSeconds: null,
      targetDifficulty: 0.6,
    };

    const replacement = substituteExercise(slot, [], []);

    expect(replacement).not.toBeNull();
    expect(replacement!.exerciseId).not.toBe("SHOULDER_PRESS");
    expect(canPerform(replacement!.exerciseId, [])).toBe(true);
  });

  it("finds the bodyweight pull when the dumbbells are missing", () => {
    const slot = {
      pattern: "PULL" as const,
      exerciseId: "BICEP_CURL" as const,
      sets: 3,
      reps: 12,
      holdSeconds: null,
      targetDifficulty: 0.6,
    };

    const replacement = substituteExercise(slot, [], []);

    expect(replacement?.exerciseId).toBe("INVERTED_ROW");
  });

  it("keeps the slot when there is no replacement", () => {
    const slot = {
      pattern: "PULL" as const,
      exerciseId: "BICEP_CURL" as const,
      sets: 3,
      reps: 12,
      holdSeconds: null,
      targetDifficulty: 0.6,
    };

    // Every other exercise of the pattern is excluded, so the pattern has
    // nothing left for the user.
    expect(substituteExercise(slot, [], ["INVERTED_ROW"])).toBeNull();
  });
});

describe("the session of a day of a program", () => {
  const fullBody = templates.find((template) => template.focus === "FULL_BODY")!;

  it("keeps the exercise of every slot of the day", () => {
    const session = sessionFromProgramDay({
      day: fullBody.days[0]!,
      durationMinutes: 45,
      recovery: "GOOD",
    });

    expect(session).not.toBeNull();
    expect(session!.exercises.map((block) => block.exerciseId)).toEqual(
      fullBody.days[0]!.slots.map((slot) => slot.exerciseId),
    );
  });

  it("keeps the dose of the slot", () => {
    const session = sessionFromProgramDay({
      day: fullBody.days[0]!,
      durationMinutes: 45,
      recovery: "GOOD",
    });

    const slot = fullBody.days[0]!.slots[0]!;
    const block = session!.exercises[0]!;

    expect(block.sets).toBe(slot.sets);
    expect(block.reps).toBe(slot.reps);
    expect(block.holdSeconds).toBe(slot.holdSeconds);
  });

  it("adds a warm-up to a long session", () => {
    const long = sessionFromProgramDay({
      day: fullBody.days[0]!,
      durationMinutes: 45,
      recovery: "GOOD",
    });

    const short = sessionFromProgramDay({
      day: fullBody.days[0]!,
      durationMinutes: 15,
      recovery: "GOOD",
    });

    expect(long!.warmUp).not.toBeNull();
    expect(short!.warmUp).toBeNull();
  });

  it("fills the duration of the session exactly", () => {
    const session = sessionFromProgramDay({
      day: fullBody.days[0]!,
      durationMinutes: 45,
      recovery: "GOOD",
    });

    const minutes =
      (session!.warmUp?.minutes ?? 0) +
      session!.exercises.reduce((sum, block) => sum + block.minutes, 0);

    expect(minutes).toBe(45);
  });

  it("returns nothing for a day without exercise", () => {
    expect(
      sessionFromProgramDay({
        day: { label: "Empty", slots: [] },
        durationMinutes: 45,
        recovery: "GOOD",
      }),
    ).toBeNull();
  });
});
