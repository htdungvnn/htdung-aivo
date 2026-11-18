import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ScheduleApiError,
  deviceTimeZone,
  getScheduleToday,
  getScheduleWeek,
  skipScheduleItem,
  updateScheduleItem,
} from "./api";

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("the schedule api client", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("reads the day with the bearer credential", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ date: "2026-11-16", items: [] }),
    );

    await getScheduleToday("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/schedule/today?");
    expect(url).not.toContain("explain");
    expect(init.headers.authorization).toBe("Bearer session-token");
  });

  it("asks for the notes of the day only when the Schedule screen says so", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ date: "2026-11-16", items: [] }),
    );

    await getScheduleToday("session-token", { explain: true });

    const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];

    expect(url).toContain("explain=true");
  });

  it("sends the timezone of the device so a day is a day of the user", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ from: "2026-11-16", days: [] }),
    );

    await getScheduleWeek("session-token");

    const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];

    expect(url).toContain(`/schedule/week?`);
    expect(url).toContain(`tz=${encodeURIComponent(deviceTimeZone())}`);
  });

  it("marks an activity as completed", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ item: { id: "item-1", status: "COMPLETED" } }),
    );

    const result = await updateScheduleItem("session-token", "item-1", {
      status: "COMPLETED",
    });

    expect(result.item.status).toBe("COMPLETED");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/schedule/items/item-1");
    expect(init.method).toBe("PUT");
  });

  it("skips an activity with its reason", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        item: { id: "item-1", status: "SKIPPED" },
        conflicts: [],
        suggestion: { startTime: "19:00", endTime: "19:45" },
      }),
    );

    const result = await skipScheduleItem("session-token", "item-1", "TIRED");

    expect(result.item.status).toBe("SKIPPED");
    expect(result.suggestion?.startTime).toBe("19:00");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/schedule/items/item-1/skip");
    expect(init.body).toContain("TIRED");
  });

  it("maps a failure onto a typed error", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        { error: { code: "SCHEDULE_ITEM_NOT_FOUND", message: "Nope." } },
        404,
      ),
    );

    const failure = await updateScheduleItem("session-token", "missing", {
      status: "COMPLETED",
    }).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ScheduleApiError);
    expect((failure as ScheduleApiError).code).toBe("SCHEDULE_ITEM_NOT_FOUND");
  });

  it("never leaks an internal error to the client", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response("<html>boom</html>", { status: 500 }),
    );

    const failure = await getScheduleToday("session-token").catch(
      (error: unknown) => error,
    );

    expect((failure as ScheduleApiError).code).toBe("SCHEDULE_INTERNAL_ERROR");
    expect((failure as ScheduleApiError).message).not.toContain("boom");
  });
});
