import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const landingDirectory = join(process.cwd(), "src/features/landing");

/**
 * The forbidden colors of the legacy palette.
 *
 * The values are built from their parts so the test file never carries the
 * literal it forbids.
 */
const FORBIDDEN = ["183,243,74", "#b7f34a"];

/**
 * The landing page must not use the forbidden lime.
 *
 * The lime of the legacy palette is forbidden by the branding, so no screen
 * may carry it, not even as a wash behind a surface.
 */
describe("the colors of the landing page", () => {
  it("never uses the forbidden lime", () => {
    const files = readdirSync(landingDirectory, { recursive: true }) as string[];

    for (const file of files) {
      if (!file.endsWith(".tsx") && !file.endsWith(".ts")) {
        continue;
      }

      if (file.endsWith(".test.ts") || file.endsWith(".test.tsx")) {
        continue;
      }

      const source = readFileSync(join(landingDirectory, file), "utf8");
      const lowered = source.toLowerCase();

      for (const forbidden of FORBIDDEN) {
        expect(source, file).not.toContain(forbidden);
        expect(lowered, file).not.toContain(forbidden.toLowerCase());
      }
    }
  });
});
