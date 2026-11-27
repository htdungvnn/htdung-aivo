import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";
import { COACH_CHAT_SAMPLES } from "@aivo/coach-content";

import { COACH_SAMPLE_ICONS } from "./sample-icons";

/**
 * The coach of the mobile app.
 *
 * The coach gained two things: the sample messages the user can send with a
 * single tap, and the guide of the exercise, which tells the user how to set
 * the camera up and how the movement looks.
 */
const CHAT = "src/features/coach/screens/coach-chat-screen.tsx";
const PICKER = "src/features/coach/screens/exercise-picker-screen.tsx";
const PICKER_LIST = "src/features/coach/components/exercise-picker-list.tsx";
const EXERCISE_CARD = "src/features/coach/components/exercise-card.tsx";
const GUIDE_CARD = "src/features/coach/components/exercise-guide-card.tsx";
const GUIDE_SCREEN = "src/features/coach/screens/exercise-guide-screen.tsx";
const ANATOMY_CARD = "src/features/coach/components/exercise-anatomy-card.tsx";
const PHASES_CARD = "src/features/coach/components/exercise-phases-card.tsx";
const GUIDE_HOOK = "src/features/coach/hooks/use-exercise-guide.ts";
const GUIDE_API = "src/features/coach/api.ts";

describe("the sample messages of the coach", () => {
  it("offers a short list of questions", () => {
    expect(COACH_CHAT_SAMPLES.length).toBeGreaterThan(0);
    expect(COACH_CHAT_SAMPLES.length).toBeLessThanOrEqual(8);
  });

  it("sends a sample when the user presses it", () => {
    const chat = readFileSync(join(process.cwd(), CHAT), "utf8");

    expect(chat).toContain("COACH_CHAT_SAMPLES");
    expect(chat).toContain("ask(t(sample.key))");
  });

  it("has a sentence in both languages", () => {
    for (const sample of COACH_CHAT_SAMPLES) {
      expect(vi[sample.key], sample.key).toBeTruthy();
      expect(en[sample.key], sample.key).toBeTruthy();
    }
  });

  it("has an icon for every subject", () => {
    for (const sample of COACH_CHAT_SAMPLES) {
      expect(COACH_SAMPLE_ICONS[sample.subject], sample.subject).toBeTruthy();
    }
  });
});

describe("the guide of an exercise", () => {
  it("is one tap away from the picker", () => {
    const picker = readFileSync(join(process.cwd(), PICKER), "utf8");
    const list = readFileSync(join(process.cwd(), PICKER_LIST), "utf8");
    const card = readFileSync(join(process.cwd(), EXERCISE_CARD), "utf8");

    expect(picker).toContain("ExercisePickerList");
    expect(list).toContain("/plan/workout/exercise/guide");
    expect(card).toContain("guideOf");
  });

  it("shows the camera setup, the movement and the mistakes", () => {
    const card = readFileSync(join(process.cwd(), GUIDE_CARD), "utf8");

    expect(card).toContain("CAMERA_SETUP_STEPS");
    expect(card).toContain("startCueKey");
    expect(card).toContain("bottomCueKey");
    expect(card).toContain("mistakeCueKey");
  });

  it("has a sentence in both languages", () => {
    expect(en["coach.guide.cameraTitle"]).toBe("SET UP THE CAMERA");
    expect(en["coach.guide.mistakesTitle"]).toBe("AVOID THESE MISTAKES");
    expect(vi["coach.guide.cameraTitle"]).toBe("ĐẶT CAMERA");
    expect(vi["coach.guide.mistakesTitle"]).toBe("TRÁNH NHỮNG LỖI SAU");
  });

  it("switches between the camera and the technique of the design", () => {
    const screen = readFileSync(join(process.cwd(), GUIDE_SCREEN), "utf8");

    expect(screen).toContain("stitch.coach.guide.cameraTab");
    expect(screen).toContain("stitch.coach.guide.techniqueTab");
    expect(screen).toContain("ExerciseCameraSection");
    expect(screen).toContain("ExerciseTechniqueSection");
  });

  it("starts the session from the button at the bottom", () => {
    const screen = readFileSync(join(process.cwd(), GUIDE_SCREEN), "utf8");

    expect(screen).toContain("stitch.coach.guide.start");
    expect(screen).toContain("/plan/workout/session");
  });
});

describe("the anatomy of the guide", () => {
  it("is read from the server", () => {
    const api = readFileSync(join(process.cwd(), GUIDE_API), "utf8");
    const hook = readFileSync(join(process.cwd(), GUIDE_HOOK), "utf8");

    expect(api).toContain("getExerciseGuide");
    expect(api).toContain("/coach/exercises/");
    expect(hook).toContain("getExerciseGuide");
  });

  it("shows the picture of R2 and the muscles of the exercise", () => {
    const anatomy = readFileSync(join(process.cwd(), ANATOMY_CARD), "utf8");

    expect(anatomy).toContain("expo-image");
    expect(anatomy).toContain("anatomy.url");
    expect(anatomy).toContain("targetMuscles");
  });

  it("shows the phases of the movement from the server", () => {
    const phases = readFileSync(join(process.cwd(), PHASES_CARD), "utf8");

    expect(phases).toContain("copyText");
    expect(phases).toContain("ExerciseGuidePhase");
  });

  it("has a sentence in both languages", () => {
    expect(en["coach.guide.anatomy.title"]).toBe("MAIN TARGET MUSCLES");
    expect(vi["coach.guide.anatomy.title"]).toBe("NHÓM CƠ TÁC ĐỘNG CHÍNH");
    expect(en["coach.guide.phase.start.title"]).toBeTruthy();
    expect(vi["coach.guide.phase.start.title"]).toBeTruthy();
    expect(en["coach.muscle.quadriceps"]).toBeTruthy();
    expect(vi["coach.muscle.quadriceps"]).toBeTruthy();
  });

  it("never computes a share of the muscle in the client", () => {
    const anatomy = readFileSync(join(process.cwd(), ANATOMY_CARD), "utf8");

    // The share is calculated by the deterministic engine on the server, so
    // the client only reads it.
    expect(anatomy).not.toContain("EXERCISE_CATALOGUE");
    expect(anatomy).not.toContain("exerciseTargetMuscles");
  });
});

describe("the design of the guide", () => {
  it("carries the forest field of the design", () => {
    const screen = readFileSync(join(process.cwd(), GUIDE_SCREEN), "utf8");
    const anatomy = readFileSync(join(process.cwd(), ANATOMY_CARD), "utf8");
    const phases = readFileSync(join(process.cwd(), PHASES_CARD), "utf8");
    const card = readFileSync(join(process.cwd(), GUIDE_CARD), "utf8");

    // Every part of the guide reads the palette of the guide, so the screen
    // never mixes the field of the design with the field of the product.
    for (const source of [screen, anatomy, phases, card]) {
      expect(source).toContain("useGuideColors");
      expect(source).not.toContain("useCoachColors");
      expect(source).not.toContain("paletteFor");
    }
  });

  it("names the muscles, the phases and the mistakes of the design", () => {
    const anatomy = readFileSync(join(process.cwd(), ANATOMY_CARD), "utf8");
    const phases = readFileSync(join(process.cwd(), PHASES_CARD), "utf8");
    const card = readFileSync(join(process.cwd(), GUIDE_CARD), "utf8");

    expect(anatomy).toContain("coach.guide.anatomy.title");
    expect(phases).toContain("stitch.coach.guide.techniqueTitle");
    expect(card).toContain("stitch.coach.guide.mistakesTitle");
  });

  it("shows the body of a phase with the words the copy highlights", () => {
    const phases = readFileSync(join(process.cwd(), PHASES_CARD), "utf8");

    // The emphasis of a sentence travels in the copy itself, so the client
    // never has to know which words are the important ones.
    expect(phases).toContain("copyTextParts");
    expect(phases).toContain("highlighted");
  });

  it("shows the tag of a phase next to its title", () => {
    const phases = readFileSync(join(process.cwd(), PHASES_CARD), "utf8");

    expect(phases).toContain("phase.tag");
  });

  it("shows the mistakes the server read, with their body", () => {
    const card = readFileSync(join(process.cwd(), GUIDE_CARD), "utf8");
    const screen = readFileSync(join(process.cwd(), GUIDE_SCREEN), "utf8");

    expect(card).toContain("ExerciseGuideMistake");
    expect(card).toContain("mistake.body");
    expect(screen).toContain("remoteGuide?.mistakes");
  });
});
