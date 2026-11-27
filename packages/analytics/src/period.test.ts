import { describe, expect, it } from "vitest";

import {
  addDays,
  countDays,
  enumerateDays,
  momentWindow,
  previousRange,
  rangeFromStart,
  resolvePeriod,
  startOfWeek,
  toLocalDateKey,
} from "./period";

describe("the local date of a moment", () => {
  it("places a moment in the day of the timezone of the user", () => {
    // 2026-11-13T18:00:00Z is already the 14th in Ho Chi Minh.
    const moment = new Date("2026-11-13T18:00:00.000Z");

    expect(toLocalDateKey(moment, "Asia/Ho_Chi_Minh")).toBe("2026-11-14");
  });

  it("keeps the day in the timezone that is already past it", () => {
    const moment = new Date("2026-11-13T18:00:00.000Z");

    expect(toLocalDateKey(moment, "UTC")).toBe("2026-11-13");
  });

  it("moves the day back in a timezone behind the server", () => {
    const moment = new Date("2026-11-13T02:00:00.000Z");

    expect(toLocalDateKey(moment, "America/New_York")).toBe("2026-11-12");
  });
});

describe("the days of a range", () => {
  it("counts both ends of the range", () => {
    expect(countDays("2026-11-01", "2026-11-07")).toBe(7);
  });

  it("counts a single day as one day", () => {
    expect(countDays("2026-11-01", "2026-11-01")).toBe(1);
  });

  it("enumerates every day in order", () => {
    expect(enumerateDays("2026-11-01", "2026-11-03")).toEqual([
      "2026-11-01",
      "2026-11-02",
      "2026-11-03",
    ]);
  });

  it("adds days across a month boundary", () => {
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
  });
});

describe("the range of a period", () => {
  it("covers seven days including the day of the moment", () => {
    const range = resolvePeriod(
      "7d",
      new Date("2026-11-14T05:00:00.000Z"),
      "Asia/Ho_Chi_Minh",
    );

    expect(range.to).toBe("2026-11-14");
    expect(range.from).toBe("2026-11-08");
    expect(countDays(range.from, range.to)).toBe(7);
  });

  it("covers thirty days including the day of the moment", () => {
    const range = resolvePeriod(
      "30d",
      new Date("2026-11-14T05:00:00.000Z"),
      "Asia/Ho_Chi_Minh",
    );

    expect(countDays(range.from, range.to)).toBe(30);
  });

  it("uses the day of the timezone of the user", () => {
    const range = resolvePeriod(
      "7d",
      new Date("2026-11-13T20:00:00.000Z"),
      "Asia/Ho_Chi_Minh",
    );

    expect(range.to).toBe("2026-11-14");
  });
});

describe("the previous period", () => {
  it("covers the same number of days", () => {
    const previous = previousRange({ from: "2026-11-08", to: "2026-11-14" });

    expect(countDays(previous.from, previous.to)).toBe(7);
  });

  it("ends the day before the current period starts", () => {
    const previous = previousRange({ from: "2026-11-08", to: "2026-11-14" });

    expect(previous.to).toBe("2026-11-07");
    expect(previous.from).toBe("2026-11-01");
  });
});

describe("the range of the whole history", () => {
  it("starts at the oldest measurement", () => {
    const range = rangeFromStart(
      { from: "2026-11-14", to: "2026-11-14" },
      "2024-03-01",
    );

    expect(range.from).toBe("2024-03-01");
    expect(range.to).toBe("2026-11-14");
  });

  it("keeps the range when the data starts inside it", () => {
    const range = rangeFromStart(
      { from: "2026-11-08", to: "2026-11-14" },
      "2026-11-10",
    );

    expect(range.from).toBe("2026-11-08");
  });
});

describe("the week of a day", () => {
  it("starts the week on a Monday", () => {
    // 2026-11-16 is a Monday.
    expect(startOfWeek("2026-11-16")).toBe("2026-11-16");
  });

  it("moves a Sunday to the Monday before it", () => {
    // 2026-11-15 is a Sunday.
    expect(startOfWeek("2026-11-15")).toBe("2026-11-09");
  });

  it("moves a Wednesday to the Monday of its week", () => {
    expect(startOfWeek("2026-11-18")).toBe("2026-11-16");
  });
});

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
