import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

/**
 * The mobile app never sells a digital subscription: the stores require the
 * in-app purchase and the API refuses the IOS and ANDROID checkout channels.
 */
const SCREEN = "src/features/billing/screens/subscription-screen.tsx";
const API = "src/features/billing/api.ts";

describe("the subscription screen of the mobile app", () => {
  const source = readFileSync(join(process.cwd(), SCREEN), "utf8");
  const api = readFileSync(join(process.cwd(), API), "utf8");

  it("shows no purchase, payment management or restore button", () => {
    expect(source).not.toContain("subscription.action.choose");
    expect(source).not.toContain("subscription.action.manage");
    expect(source).not.toContain("subscription.action.restore");
    expect(source).not.toContain("Alert.alert(");
    expect(source).not.toContain("subscription-choose-");
  });

  it("points to the web for an upgrade", () => {
    expect(source).toContain('"subscription.mobile.webNote"');
    expect(vi["subscription.mobile.webNote"]).toContain("Nâng cấp tại web AIVO");
    expect(en["subscription.mobile.webNote"]).toBeTruthy();
  });

  it("hides cancel and resume for a prepaid SePay plan", () => {
    expect(source).toContain('provider === "sepay"');
    expect(source).toContain('"subscription.payment.prepaid"');
  });

  it("has no checkout, portal or restore call in the api client", () => {
    expect(api).not.toContain("/billing/checkout");
    expect(api).not.toContain("/billing/portal");
    expect(api).not.toContain("/billing/restore");
    expect(api).not.toContain('"MOBILE"');
  });
});
