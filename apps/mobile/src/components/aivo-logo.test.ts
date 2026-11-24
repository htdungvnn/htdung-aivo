import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { AIVO_MARK_PATH, AIVO_MARK_VIEW_BOX } from "@aivo/theme";

/**
 * The logo of AIVO in the two clients.
 *
 * The Web app draws the mark as an inline SVG and the Mobile app draws it
 * with `react-native-svg`. The two renderers are allowed to differ, the
 * shape is not: both read the geometry from `@aivo/theme`, so neither client
 * can drift away from the other.
 */
const WEB_LOGO = "../../apps/web/src/features/landing/components/logo.tsx";
const MOBILE_LOGO = "src/components/aivo-logo.tsx";

describe("the logo of AIVO", () => {
  it("is drawn from the shared geometry in the Web app", () => {
    const logo = readFileSync(join(process.cwd(), WEB_LOGO), "utf8");

    expect(logo).toContain("AIVO_MARK_VIEW_BOX");
    expect(logo).toContain("AIVO_MARK_PATH");
  });

  it("is drawn from the shared geometry in the Mobile app", () => {
    const logo = readFileSync(join(process.cwd(), MOBILE_LOGO), "utf8");

    expect(logo).toContain("AIVO_MARK_VIEW_BOX");
    expect(logo).toContain("AIVO_MARK_PATH");
  });

  it("keeps the same shape in the two clients", () => {
    expect(AIVO_MARK_VIEW_BOX).toBe("0 0 60 60");
    expect(AIVO_MARK_PATH.length).toBeGreaterThan(100);
  });
});
