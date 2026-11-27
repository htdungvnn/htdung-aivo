import { describe, expect, it } from "vitest";
import type { z } from "zod";

import {
  rangeDays,
  requireBoundedRange,
  requireBothRangeEnds,
  requireOrderedRange,
} from "./date-range";

/**
 * A context that collects the issues, so a rule can be checked on its own.
 */
function collectIssues() {
  const issues: { message: string; path: (string | number)[] }[] = [];

  const context = {
    value: {},
    issues: [],
    addIssue: (issue: {
      code: "custom";
      path: (string | number)[];
      message: string;
    }) => {
      issues.push({ message: issue.message, path: issue.path });
    },
  } as unknown as z.RefinementCtx;

  return { issues, context };
}

describe("the days of a range", () => {
  it("counts both ends", () => {
    // A range from the 1st to the 1st covers one day, not zero.
    expect(rangeDays("2026-11-01", "2026-11-01")).toBe(1);
    expect(rangeDays("2026-11-01", "2026-11-13")).toBe(13);
  });

  it("returns nothing for a date it cannot read", () => {
    expect(rangeDays("not-a-date", "2026-11-13")).toBeNaN();
  });
});

describe("the ends of a range", () => {
  it("accepts a range with both ends", () => {
    const { issues, context } = collectIssues();

    expect(
      requireBothRangeEnds({ from: "2026-11-01", to: "2026-11-13" }, context),
    ).toBe(true);
    expect(issues).toHaveLength(0);
  });

  it("refuses a range without an end", () => {
    const { issues, context } = collectIssues();

    expect(
      requireBothRangeEnds({ from: "2026-11-01" }, context),
    ).toBe(false);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.path).toEqual(["from"]);
  });

  it("accepts a range without any end", () => {
    const { issues, context } = collectIssues();

    expect(requireBothRangeEnds({}, context)).toBe(true);
    expect(issues).toHaveLength(0);
  });
});

describe("the order of a range", () => {
  it("accepts a range whose start is before its end", () => {
    const { issues, context } = collectIssues();

    expect(
      requireOrderedRange({ from: "2026-11-01", to: "2026-11-13" }, context),
    ).toBe(true);
    expect(issues).toHaveLength(0);
  });

  it("refuses a range whose end is before its start", () => {
    const { issues, context } = collectIssues();

    expect(
      requireOrderedRange({ from: "2026-11-13", to: "2026-11-01" }, context),
    ).toBe(false);
    expect(issues).toHaveLength(1);
  });

  it("refuses a range it cannot read", () => {
    const { issues, context } = collectIssues();

    expect(
      requireOrderedRange({ from: "not-a-date", to: "2026-11-01" }, context),
    ).toBe(false);
    expect(issues).toHaveLength(1);
  });
});

describe("the bound of a range", () => {
  it("accepts a range inside the bound", () => {
    const { issues, context } = collectIssues();

    expect(
      requireBoundedRange(
        { from: "2026-11-01", to: "2026-11-13" },
        context,
        30,
      ),
    ).toBe(true);
    expect(issues).toHaveLength(0);
  });

  it("refuses a range that covers more days than the bound", () => {
    const { issues, context } = collectIssues();

    expect(
      requireBoundedRange(
        { from: "2024-01-01", to: "2026-11-01" },
        context,
        30,
      ),
    ).toBe(false);
    expect(issues).toHaveLength(1);
  });

  it("accepts a range without any end", () => {
    const { issues, context } = collectIssues();

    expect(requireBoundedRange({}, context, 30)).toBe(true);
    expect(issues).toHaveLength(0);
  });
});
