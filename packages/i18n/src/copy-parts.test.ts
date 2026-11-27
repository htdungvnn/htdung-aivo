import { describe, expect, it } from "vitest";

import { copyParts, copyTextParts, en, vi } from "./index";

describe("the parts of a sentence", () => {
  it("keeps a sentence without a marker as one plain part", () => {
    const parts = copyParts("Hạ hông xuống.");

    expect(parts).toEqual([{ text: "Hạ hông xuống.", highlighted: false }]);
  });

  it("splits a sentence on its markers", () => {
    const parts = copyParts("Hạ hông xuống *ngang 90°* rồi đứng dậy.");

    expect(parts).toEqual([
      { text: "Hạ hông xuống ", highlighted: false },
      { text: "ngang 90°", highlighted: true },
      { text: " rồi đứng dậy.", highlighted: false },
    ]);
  });

  it("highlights several runs of the same sentence", () => {
    const parts = copyParts("*Một* và *hai*.");

    expect(parts).toEqual([
      { text: "Một", highlighted: true },
      { text: " và ", highlighted: false },
      { text: "hai", highlighted: true },
      { text: ".", highlighted: false },
    ]);
  });

  it("never hides the words of a sentence", () => {
    const parts = copyParts("Một câu *không đóng ngoặc");

    expect(parts.map((part) => part.text).join("")).toBe(
      "Một câu không đóng ngoặc",
    );
  });

  it("renders nothing for an empty sentence", () => {
    expect(copyParts("")).toEqual([]);
  });
});

describe("the parts of a copy descriptor", () => {
  it("reads the sentence of the dictionary of the reader", () => {
    const parts = copyTextParts("vi", {
      key: "coach.guide.phase.bottom.body",
    });

    expect(parts.some((part) => part.highlighted)).toBe(true);
  });

  it("reads the English sentence in English", () => {
    const parts = copyTextParts("en", {
      key: "coach.guide.phase.bottom.body",
    });

    expect(parts.map((part) => part.text).join("")).toContain("parallel");
    expect(parts.map((part) => part.text).join("")).not.toContain("*");
  });

  it("renders nothing without a descriptor", () => {
    expect(copyTextParts("vi", null)).toEqual([]);
  });
});

describe("the copy of the guide", () => {
  it("has a sentence in both languages", () => {
    expect(en["coach.guide.camera.title"]).toBe("RECOMMENDED CAMERA ANGLE");
    expect(vi["coach.guide.camera.title"]).toBe("GÓC QUAY CAMERA KHUYẾN NGHỊ");
    expect(en["coach.guide.aiBadge"]).toBe("AI Pose Detection");
    expect(vi["coach.guide.aiBadge"]).toBe("AI Pose Detection");
  });

  it("names the body of every mistake of the catalogue", () => {
    const bodies: Record<string, string> = {
      vi: vi["coach.guide.mistake.squat_excessive_lean.body"],
      en: en["coach.guide.mistake.squat_excessive_lean.body"],
      viTwo: vi["coach.guide.mistake.squat_heel_lift.body"],
      enTwo: en["coach.guide.mistake.squat_heel_lift.body"],
      viThree: vi["coach.guide.mistake.squat_knee_alignment.body"],
      enThree: en["coach.guide.mistake.squat_knee_alignment.body"],
      viFour: vi["coach.guide.mistake.squat_incomplete_lockout.body"],
      enFour: en["coach.guide.mistake.squat_incomplete_lockout.body"],
    };

    for (const [key, sentence] of Object.entries(bodies)) {
      expect(sentence, key).toBeTruthy();
    }
  });
});
