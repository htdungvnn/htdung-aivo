import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const featuresDirectory = join(process.cwd(), "src/features");

/**
 * The surfaces of the signed-in area share one radius.
 *
 * The radius of a surface is a decision of the design system, so it is
 * named by a variable of the theme instead of being written out in every
 * screen. `rounded-full` stays: a pill is a shape, not a surface.
 */
const RAW_RADII = [
  "rounded-md",
  "rounded-lg",
  "rounded-xl",
  "rounded-2xl",
  "rounded-3xl",
  "rounded-[1.75rem]",
  "rounded-[1.5rem]",
];

describe("the radius of the surfaces", () => {
  it("never uses a raw radius on a surface", () => {
    const files = readdirSync(featuresDirectory, { recursive: true }) as string[];

    for (const file of files) {
      if (!file.endsWith(".tsx")) {
        continue;
      }

      if (file.endsWith(".test.tsx")) {
        continue;
      }

      const source = readFileSync(join(featuresDirectory, file), "utf8");

      for (const radius of RAW_RADII) {
        expect(source, `${file} uses ${radius}`).not.toContain(radius);
      }
    }
  });

  it("names the radius of the surfaces with the theme", () => {
    const theme = readFileSync(
      join(process.cwd(), "app/globals.css"),
      "utf8",
    );

    expect(theme).toContain("--radius-card:");
    expect(theme).toContain("--radius-panel:");
  });
});
