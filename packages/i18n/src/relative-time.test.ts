import { describe, expect, it } from "vitest";

import { relativeTimeKey } from "./relative-time";

/**
 * The relative time of AIVO.
 *
 * A list of conversations shows when a conversation happened. The helper
 * names the distance between two moments and never reads a clock of its own,
 * because the caller decides which moment is "now".
 */
const NOW = new Date("2026-11-23T15:08:00.000Z");

describe("the relative time of a moment", () => {
  it("calls a moment of the minute now", () => {
    expect(relativeTimeKey("vi", NOW, NOW).key).toBe("common.time.now");
  });

  it("calls a moment of the future now", () => {
    const later = new Date("2026-11-23T15:30:00.000Z");

    expect(relativeTimeKey("vi", later, NOW).key).toBe("common.time.now");
  });

  it("names the minutes", () => {
    const moment = new Date("2026-11-23T15:03:00.000Z");
    const result = relativeTimeKey("vi", moment, NOW);

    expect(result.key).toBe("common.time.minutesAgo");
    expect(result.vars).toEqual({ minutes: 5 });
  });

  it("names the hours", () => {
    const moment = new Date("2026-11-23T13:08:00.000Z");
    const result = relativeTimeKey("vi", moment, NOW);

    expect(result.key).toBe("common.time.hoursAgo");
    expect(result.vars).toEqual({ hours: 2 });
  });

  it("names the days", () => {
    const moment = new Date("2026-11-21T15:08:00.000Z");
    const result = relativeTimeKey("vi", moment, NOW);

    expect(result.key).toBe("common.time.daysAgo");
    expect(result.vars).toEqual({ days: 2 });
  });

  it("reads a timestamp of the API", () => {
    const result = relativeTimeKey("vi", "2026-11-23T13:08:00.000Z", NOW);

    expect(result.key).toBe("common.time.hoursAgo");
  });

  it("calls a broken moment now instead of failing", () => {
    expect(relativeTimeKey("vi", "not a date", NOW).key).toBe("common.time.now");
  });
});
