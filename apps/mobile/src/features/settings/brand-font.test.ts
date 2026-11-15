import { describe, expect, it } from "vitest";

import { BRAND_FONT_FAMILY } from "@/constants/brand-font";

/**
 * The sources of the Mobile app.
 *
 * The sources are read as text, so the test never loads a screen and never
 * needs the native runtime of React Native.
 */
const sources = import.meta.glob("../../**/*.tsx", {
  query: "?raw",
  "import": "default",
  eager: true,
}) as Record<string, string>;

/**
 * The names that a `react-native` import brings in.
 */
function namesOfTheReactNativeImport(source: string): string[] {
  const block = source.match(
    /import\s*{([^}]*)}\s*from\s*["']react-native["']/,
  )?.[1];

  if (!block) {
    return [];
  }

  return block
    .split(",")
    .map((name) => name.trim().replace(/^type\s+/, ""))
    .filter(Boolean);
}

/**
 * The files that render a text.
 */
function filesThatRenderText(): string[] {
  return Object.entries(sources)
    .filter(([, source]) => /<Text[\s>/]/.test(source))
    .map(([path]) => path);
}

/**
 * The files that render a field.
 */
function filesThatRenderAnInput(): string[] {
  return Object.entries(sources)
    .filter(([, source]) => /<TextInput[\s>/]/.test(source))
    .map(([path]) => path);
}

describe("the typeface of the app", () => {
  it("names the brand typeface", () => {
    expect(BRAND_FONT_FAMILY).toBe("PlusJakartaSans");
  });

  it("never renders a text with the raw element of the platform", () => {
    const offenders = filesThatRenderText().filter(
      (path) =>
        path.endsWith("aivo-text.tsx") === false &&
        namesOfTheReactNativeImport(sources[path]).includes("Text"),
    );

    expect(offenders).toEqual([]);
  });

  it("never renders a field with the raw element of the platform", () => {
    const offenders = filesThatRenderAnInput().filter(
      (path) =>
        path.endsWith("aivo-input.tsx") === false &&
        namesOfTheReactNativeImport(sources[path]).includes("TextInput"),
    );

    expect(offenders).toEqual([]);
  });

  it("never names a typeface of its own", () => {
    const offenders = Object.entries(sources)
      .filter(
        ([path]) =>
          path.endsWith("aivo-text.tsx") === false &&
          path.endsWith("aivo-input.tsx") === false,
      )
      .filter(([, source]) => /fontFamily\s*:/.test(source))
      .map(([path]) => path);

    expect(offenders).toEqual([]);
  });
});
