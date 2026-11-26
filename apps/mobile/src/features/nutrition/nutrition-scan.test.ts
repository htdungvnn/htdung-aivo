import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

/**
 * The scan of the food of the mobile app.
 *
 * The screen was rebuilt on the viewfinder of the design. The rule of the
 * screen is the rule of the product: the frame of the photo and the card of
 * the retention come from the server, and the screen never promises a photo
 * the plan of the user drops.
 */
const SCAN = "src/features/nutrition/screens/nutrition-scan-screen.tsx";
const HOOK = "src/features/nutrition/hooks/use-food-scan.ts";
const API = "src/features/nutrition/api.ts";

describe("the viewfinder of the scan", () => {
  it("draws the frame of the meal", () => {
    const scan = readFileSync(join(process.cwd(), SCAN), "utf8");

    expect(scan).toContain("nutrition-viewfinder-corner");
    expect(scan).toContain("stitch.nutrition.scan.aiBadge");
    expect(scan).toContain("stitch.nutrition.scan.instant");
  });

  it("offers the camera and the library side by side", () => {
    const scan = readFileSync(join(process.cwd(), SCAN), "utf8");

    expect(scan).toContain("stitch.nutrition.scan.camera");
    expect(scan).toContain("stitch.nutrition.scan.library");
    expect(scan).toContain("stitch.nutrition.scan.analyze");
  });
});

describe("the retention of the photo", () => {
  it("reads the policy of the plan from the server", () => {
    const hook = readFileSync(join(process.cwd(), HOOK), "utf8");
    const api = readFileSync(join(process.cwd(), API), "utf8");

    expect(api).toContain("/nutrition/scans/policy");
    expect(hook).toContain("getScanPolicy");
  });

  it("shows what the plan of the user does with the photo", () => {
    const scan = readFileSync(join(process.cwd(), SCAN), "utf8");

    expect(scan).toContain("nutrition-retention-card");
    expect(scan).toContain("stitch.nutrition.scan.retentionKept");
    expect(scan).toContain("stitch.nutrition.scan.retentionDropped");
  });

  it("never invents a number of days", () => {
    const scan = readFileSync(join(process.cwd(), SCAN), "utf8");

    // The duration comes from the policy of the server. A hardcoded one would
    // promise 30 days on a plan that drops the photo right away.
    expect(scan).toContain("policy.photoRetentionDays");
    expect(scan).not.toContain("photoRetentionDays: 30");
    expect(scan).not.toContain("30 days");
  });
});

describe("the copy of the scan", () => {
  it("has an English sentence", () => {
    expect(en["stitch.nutrition.scan.title"]).toBe("Scan my food");
    expect(en["stitch.nutrition.scan.analyze"]).toBe("Analyze my meal");
  });

  it("has a Vietnamese sentence", () => {
    expect(vi["stitch.nutrition.scan.title"]).toBe("Quét món ăn của tôi");
    expect(vi["stitch.nutrition.scan.analyze"]).toBe("Phân tích bữa ăn");
  });
});
