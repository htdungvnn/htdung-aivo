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
const GUIDE_CARD = "src/features/coach/components/exercise-guide-card.tsx";
const GUIDE_SCREEN = "src/features/coach/screens/exercise-guide-screen.tsx";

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

    expect(picker).toContain("guideOf");
    expect(picker).toContain("/plan/workout/exercise/guide");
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
