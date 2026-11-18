import { describe, expect, it } from "vitest";

import { momentWindow } from "./weekly-report.service";

describe("the moments of a range of local days", () => {
  it("covers the last local day, which a date bound used to cut off", () => {
    const window = momentWindow("2026-11-09", "2026-11-15");

    // A session at noon of the last day sorts after "2026-11-15", so the
    // old bound `completed_at <= "2026-11-15"` dropped it.
    expect("2026-11-15T12:00:00.000Z" <= window.to).toBe(true);
    expect("2026-11-15T12:00:00.000Z" <= "2026-11-15").toBe(false);
  });

  it("covers every timezone with one day of margin", () => {
    expect(momentWindow("2026-11-09", "2026-11-15")).toEqual({
      from: "2026-11-08T00:00:00.000Z",
      to: "2026-11-16T23:59:59.999Z",
    });
  });
});
