import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { USER_INFO_FIELDS } from "@aivo/settings-content";

/**
 * The information of the user opens from the top right of every page that
 * carries a row of tabs.
 *
 * The button is a shared component, so every page shows the same affordance
 * in the same place, and the user finds the information of their body in the
 * same spot on every page.
 */
const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

const PAGES = [
  "src/app/(tabs)/home/index.tsx",
  "src/app/(tabs)/plan/index.tsx",
  "src/app/(tabs)/meals/index.tsx",
  "src/features/coach/assistant/components/assistant-header.tsx",
] as const;

describe("the button of the information of the user", () => {
  it.each(PAGES)("%s carries it at the right of its tabs", (file) => {
    const source = read(file);

    expect(source, file).toContain("<UserInfoButton />");
    expect(source, file).toContain("trailing={<UserInfoButton />}");
  });

  it("is a shared component", () => {
    expect(
      read("src/components/user-info-button.tsx"),
    ).toContain('router.push("/user-info")');
  });
});

/**
 * The tabs share the line with the button.
 *
 * The header used to stack its children, so the button would have pushed the
 * tabs onto a second row. The header is a row now, and the tabs take the
 * rest of the line.
 */
describe("the header of the tabs", () => {
  it("lays the button and the tabs on the same line", () => {
    const source = read("src/components/page-tabs-header.tsx");

    expect(source).toContain('flexDirection: "row"');
    expect(source).toContain("flex: 1");
    expect(source).toContain("minWidth: 0");
  });

  it("carries the affordance at the end of the bar", () => {
    const source = read("src/components/page-tabs-header.tsx");

    expect(source).toContain("trailing");
    expect(source).not.toContain("leading");
  });
});

/**
 * The rows of the information of the user.
 *
 * The catalog is shared, so the two clients show the same rows in the same
 * order, and every row carries the screen that edits it.
 */
describe("the rows of the information of the user", () => {
  it("covers the body and the goal", () => {
    const ids = USER_INFO_FIELDS.map((field) => field.id);

    expect(ids).toContain("goal");
    expect(ids).toContain("targetWeight");
    expect(ids).toContain("age");
    expect(ids).toContain("physiologicalProfile");
    expect(ids).toContain("height");
    expect(ids).toContain("weight");
  });

  it("never carries a row twice", () => {
    const ids = USER_INFO_FIELDS.map((field) => field.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("points every row at a screen that exists", () => {
    for (const field of USER_INFO_FIELDS) {
      expect(field.href, field.id).toMatch(/^\/profile\/(body|goals)$/);
    }
  });
});
