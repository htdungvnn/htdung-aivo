import { describe, expect, it } from "vitest";

import { MEASUREMENT_DAYS, measurementMoment } from "./measurement-moment";

/**
 * The moment of a measurement.
 *
 * The form used to ask for a `datetime-local` string typed by hand, so the
 * field showed "2026-11-17T11:37" and a user had to type that format to log
 * yesterday's weight. The form now offers the days, and the moment keeps the
 * time of day of the device.
 */
describe("measurementMoment", () => {
  const now = new Date(2026, 10, 17, 7, 45);

  it("is now for today", () => {
    expect(measurementMoment(now, 0).getTime()).toBe(now.getTime());
  });

  it("keeps the time of day for an earlier day", () => {
    const moment = measurementMoment(now, 1);

    expect(moment.getDate()).toBe(16);
    expect(moment.getMonth()).toBe(10);
    expect(moment.getHours()).toBe(7);
    expect(moment.getMinutes()).toBe(45);
  });

  it("crosses the start of a month", () => {
    const moment = measurementMoment(new Date(2026, 11, 1, 8, 0), 1);

    expect(moment.getMonth()).toBe(10);
    expect(moment.getDate()).toBe(30);
  });

  it("offers today first and never a day in the future", () => {
    expect(MEASUREMENT_DAYS[0]).toBe(0);
    expect(MEASUREMENT_DAYS.every((days) => days >= 0)).toBe(true);
  });
});
