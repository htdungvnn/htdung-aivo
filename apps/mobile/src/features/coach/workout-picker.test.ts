import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { EXERCISE_CATALOGUE } from "@aivo/coach-content";
import { en, vi } from "@aivo/i18n";

import { EXERCISE_ICONS } from "./exercise-icons";

/**
 * The "Tập luyện" tab of the Plan.
 *
 * The tab answers one question: what do you want to train? The list comes
 * from the catalogue of `@aivo/coach-content`, so the filter of the family
 * can never contradict the exercises it filters.
 */
const VIEW = "src/features/coach/screens/workout-picker-view.tsx";
const LIST = "src/features/coach/components/exercise-picker-list.tsx";
const CHIPS = "src/features/coach/components/exercise-filter-chips.tsx";
const BADGE = "src/features/coach/components/coach-readiness-badge.tsx";
const DOT = "src/features/coach/components/readiness-dot.tsx";
const READINESS = "src/features/coach/hooks/use-coach-readiness.ts";

describe("the workout view of the Plan", () => {
  it("asks the question of the design", () => {
    const view = readFileSync(join(process.cwd(), VIEW), "utf8");

    expect(view).toContain("stitch.workout.eyebrow");
    expect(view).toContain("stitch.workout.question");
  });

  it("shows the readiness of the body, and never a static promise", () => {
    const view = readFileSync(join(process.cwd(), VIEW), "utf8");
    const badge = readFileSync(join(process.cwd(), BADGE), "utf8");
    const readiness = readFileSync(join(process.cwd(), READINESS), "utf8");

    // The badge reads the state the engine of the server calculated.
    expect(readiness).toContain("getBodyState");
    expect(view).toContain("CoachReadinessBadge");
    expect(view).toContain("bodyState?.readiness ?? null");

    // The badge wears the brand and never the accent.
    expect(badge).toContain("colors.brand");

    // The static label of the design is never shown as such.
    expect(view).not.toContain('t("stitch.workout.ready")');
  });

  it("pulses the dot of the readiness, the way the design draws it", () => {
    const badge = readFileSync(join(process.cwd(), BADGE), "utf8");
    const dot = readFileSync(join(process.cwd(), DOT), "utf8");

    expect(badge).toContain("ReadinessDot");
    expect(dot).toContain("withRepeat");
    // The pulse respects the setting of the system for less motion.
    expect(dot).toContain("ReduceMotion.System");
  });

  it("keeps the history of the sessions one tap away", () => {
    const view = readFileSync(join(process.cwd(), VIEW), "utf8");

    expect(view).toContain('router.push("/plan/workout/history")');
  });

  it("reads the exercises from the catalogue", () => {
    const list = readFileSync(join(process.cwd(), LIST), "utf8");

    expect(list).toContain("EXERCISE_CATALOGUE");
    expect(list).toContain("/plan/workout/session");
    expect(list).toContain("/plan/workout/exercise/guide");
  });

  it("filters the exercises by the families of the catalogue", () => {
    const chips = readFileSync(join(process.cwd(), CHIPS), "utf8");

    for (const family of ["LOWER_BODY", "UPPER_BODY", "CORE", "CARDIO"]) {
      expect(chips, family).toContain(family);
    }
  });

  it("gives every exercise an icon", () => {
    for (const metadata of Object.values(EXERCISE_CATALOGUE)) {
      expect(EXERCISE_ICONS[metadata.exerciseId], metadata.exerciseId).toBeTruthy();
    }
  });

  it("has a sentence in both languages", () => {
    for (const key of [
      "stitch.workout.eyebrow",
      "stitch.workout.question",
      "stitch.workout.history",
      "stitch.workout.resting",
      "stitch.workout.camera.side",
      "stitch.workout.camera.front",
      "stitch.workout.empty",
      "stitch.coach.filters.cardio",
    ] as const) {
      expect(vi[key], key).toBeTruthy();
      expect(en[key], key).toBeTruthy();
    }
  });
});
