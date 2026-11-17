import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

/**
 * AIVO is a beta: a payment action of the subscription screen opens the beta
 * notice, the native alert of the platform, and never starts a payment.
 */
const SCREEN = "src/features/billing/screens/subscription-screen.tsx";

describe("the beta notice of the subscription", () => {
  const source = readFileSync(join(process.cwd(), SCREEN), "utf8");

  it("opens the native alert with the beta copy", () => {
    expect(source).toContain("Alert.alert(");
    expect(source).toContain('"subscription.beta.title"');
    expect(source).toContain('"subscription.beta.body"');
    expect(source).toContain('"subscription.beta.close"');
  });

  it("never starts a payment from the screen", () => {
    // Choosing a plan, managing the payment and restoring a purchase all open
    // the notice instead.
    expect(source).not.toMatch(/onPress=\{\(\) => choosePlan\(/);
    expect(source).not.toMatch(/onPress=\{\(\) => managePayment\(/);
    expect(source).not.toMatch(/onPress=\{\(\) => restore\(/);
    expect(source.match(/onPress=\{showBetaNotice\}/g)?.length).toBe(3);
  });

  it("has the beta copy in both languages", () => {
    for (const copy of [vi, en]) {
      expect(copy["subscription.beta.title"]).toBeTruthy();
      expect(copy["subscription.beta.body"]).toBeTruthy();
      expect(copy["subscription.beta.close"]).toBeTruthy();
    }
    expect(vi["subscription.beta.title"]).toBe("Phiên bản beta");
  });
});
