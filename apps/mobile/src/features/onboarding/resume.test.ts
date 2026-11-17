import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { canResumeOnboarding } from "./resume";

describe("canResumeOnboarding", () => {
  it("reopens a dismissed onboarding", () => {
    expect(canResumeOnboarding({ status: "IN_PROGRESS" })).toBe(true);
    expect(canResumeOnboarding({ status: "NOT_STARTED" })).toBe(true);
  });

  it("keeps a completed onboarding closed", () => {
    expect(canResumeOnboarding({ status: "COMPLETED" })).toBe(false);
  });

  it("never opens the onboarding before the state is known", () => {
    expect(canResumeOnboarding(null)).toBe(false);
  });
});

describe("the onboarding area of the root navigator", () => {
  // A dismissed onboarding is not "needed", so guarding the area with
  // `needsOnboarding` sent the user who tapped "continue the setup" back to
  // the Home.
  it("is guarded by the resume rule, not by the need", () => {
    const source = readFileSync(
      resolve(__dirname, "../../app/_layout.tsx"),
      "utf8",
    );
    const area = source.slice(
      source.lastIndexOf("<Stack.Protected", source.indexOf('name="(onboarding)"')),
      source.indexOf('name="(onboarding)"'),
    );

    expect(area).toContain("canResumeOnboarding");
    expect(area).not.toContain("guard={needsOnboarding}");
  });
});
