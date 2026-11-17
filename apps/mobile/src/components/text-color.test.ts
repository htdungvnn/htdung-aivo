import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Every text of the app has a color of the theme.
 *
 * `AivoText` and `AivoInput` only added the typeface. A text without a color
 * of its own then took the default of React Native, which is black, so the
 * rows of the settings were black on the navy canvas of the dark theme.
 *
 * The two components now start from the ink of the theme, and a caller
 * still overrides it with its own color.
 */
const COMPONENTS = ["src/components/aivo-text.tsx", "src/components/aivo-input.tsx"];

describe("the default color of a text", () => {
  it.each(COMPONENTS)("%s starts from the ink of the theme", (file) => {
    const source = readFileSync(join(process.cwd(), file), "utf8");

    expect(source).toContain("useThemeMode");
    expect(source).toMatch(/color:\s*colors\.ink/);
  });

  it.each(COMPONENTS)("%s lets the caller override the color", (file) => {
    const source = readFileSync(join(process.cwd(), file), "utf8");

    // The style of the caller comes last, so it wins.
    expect(source).toMatch(/color:\s*colors\.ink[^\]]*\},\s*style\]/s);
  });
});
