import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The completion of the onboarding.
 *
 * The bug: the units read "METRIC" on the screen but were never saved, so
 * every user who kept the shown choice was refused with ONBOARDING_INCOMPLETE
 * on the last step, with an error that named nothing. The shared rule lives in
 * `@aivo/onboarding-content` (`withShownDefaults`, `missingAnswers`), tested
 * there; this suite keeps the Mobile client wired to it.
 */
const HOOK = "src/features/onboarding/hooks/use-onboarding.tsx";
const SCREEN = "src/features/onboarding/screens/onboarding-screen.tsx";
const TYPOGRAPHY = "src/features/onboarding/components/typography.tsx";

function read(path: string): string {
  return readFileSync(join(process.cwd(), path), "utf8");
}

describe("the completion of the onboarding on Mobile", () => {
  it("saves the units the screen shows as chosen with every step", () => {
    expect(read(HOOK)).toMatch(/withShownDefaults\(mergeAnswers\(/);
  });

  it("saves the shown units of an older draft before it builds the plan", () => {
    const hook = read(HOOK);
    const complete = hook.slice(hook.indexOf("const complete = useCallback"));

    expect(complete).toMatch(/units === undefined/);
    expect(complete.indexOf("saveOnboardingDraft(")).toBeGreaterThan(-1);
    expect(complete.indexOf("saveOnboardingDraft(")).toBeLessThan(
      complete.indexOf("completeOnboarding("),
    );
  });

  it("names the missing answers on the review and leads to them", () => {
    const screen = read(SCREEN);

    expect(screen).toContain("missingAnswers(withShownDefaults(");
    expect(screen).toContain('testID="onboarding-missing"');
    expect(screen).toContain('testID="onboarding-answer-missing"');
    // The plan cannot be asked for while an answer is missing.
    expect(screen).toMatch(/disabled=\{isBusy \|\| hasMissing\}/);
  });

  it("speaks the language of the user above the explanation", () => {
    const typography = read(TYPOGRAPHY);

    expect(typography).not.toContain("Why AIVO asks");
    expect(typography).toContain('t("onboarding.whyAivoAsks")');
  });

  it("blocks the continue button until the shared rule says the step is complete", () => {
    const screen = read(SCREEN);
    expect(screen).toContain("isStepComplete(step, withShownDefaults(draft))");
    expect(screen).toMatch(/disabled=\{isBusy \|\| !canContinue\}/);
    expect(screen).toContain('testID="onboarding-step-incomplete"');
  });

  it("continues to the next missing answer when the user came from the review", () => {
    const screen = read(SCREEN);
    expect(screen).toContain("continueTarget({ step, fixingFromReview }, draft)");
    expect(read(HOOK)).toContain("fixingFromReview");
  });

  it("starts the steppers from a typical value", () => {
    const screen = read(SCREEN);
    expect(screen).toContain("typical={heightField.typical}");
    expect(screen).toContain("typical={weightField.typical}");
    expect(screen).toContain("typical={field.typical}");
    expect(
      read("src/features/onboarding/components/number-stepper.tsx"),
    ).toContain("placeholder={String(start)}");
  });

  it("steps height and weight in the unit of the user and stores metric", () => {
    const screen = read(SCREEN);
    expect(screen).toContain('measurementField("HEIGHT", draft.units ?? "METRIC")');
    expect(screen).toContain('measurementField("WEIGHT", draft.units ?? "METRIC")');
    expect(screen).toContain("heightField.fromDisplay(value)");
    expect(screen).toContain("weightField.fromDisplay(value)");
    expect(screen).toContain("field.fromDisplay(value)");
    expect(screen).toContain("heightField.toDisplay(draft.heightCm)");
    expect(screen).toContain("weightField.toDisplay(draft.weightKg)");
    expect(screen).toContain("field.toDisplay(draft.targetWeightKg)");
    expect(screen).not.toContain('draft.units === "IMPERIAL" ? "lb"');
  });

  it("tells the user the trial has started on the plan screen", () => {
    expect(read(SCREEN)).toContain('t("onboarding.trialStarted")');
  });
});
