import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  WeeklyReportApiError,
  deviceTimeZone,
  getLatestWeeklyReport,
  getWeeklyReport,
  getWeeklyReports,
  saveWeeklyReportPreferences,
} from "./api";

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("the weekly report api client", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("reads the history with the bearer credential", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ reports: [] }),
    );

    await getWeeklyReports("session-token");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(url).toContain("/reports?");
    expect(init.headers.authorization).toBe("Bearer session-token");
  });

  it("sends the timezone of the device so a week is a week of the user", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ reports: [] }),
    );

    await getWeeklyReports("session-token");

    const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];

    expect(url).toContain(`tz=${encodeURIComponent(deviceTimeZone())}`);
  });

  it("reads the most recent report", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ report: null }),
    );

    const report = await getLatestWeeklyReport("session-token");

    expect(report).toBeNull();

    const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];

    expect(url).toContain("/reports/latest");
  });

  it("reads one report", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ report: { id: "report-1" } }),
    );

    const report = await getWeeklyReport("session-token", "report-1");

    expect(report.id).toBe("report-1");
  });

  it("stores the preferences of the report", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({
        preferences: {
          enabled: true,
          deliveryDay: 1,
          deliveryHour: 7,
          timezone: "Asia/Ho_Chi_Minh",
          detailLevel: "SUMMARY",
          emailEnabled: true,
        },
      }),
    );

    const preferences = await saveWeeklyReportPreferences("session-token", {
      enabled: true,
      deliveryDay: 1,
      deliveryHour: 7,
      timezone: "Asia/Ho_Chi_Minh",
      detailLevel: "SUMMARY",
      emailEnabled: true,
    });

    expect(preferences.detailLevel).toBe("SUMMARY");

    const [, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];

    expect(init.method).toBe("PUT");
  });

  it("maps a failure onto a typed error", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        { error: { code: "REPORT_NOT_FOUND", message: "No report." } },
        404,
      ),
    );

    const failure = await getWeeklyReport("session-token", "missing").catch(
      (error: unknown) => error,
    );

    expect(failure).toBeInstanceOf(WeeklyReportApiError);
    expect((failure as WeeklyReportApiError).code).toBe("REPORT_NOT_FOUND");
  });

  it("never leaks an internal error to the client", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response("<html>boom</html>", { status: 500 }),
    );

    const failure = await getWeeklyReports("session-token").catch(
      (error: unknown) => error,
    );

    expect((failure as WeeklyReportApiError).code).toBe(
      "REPORT_INTERNAL_ERROR",
    );
    expect((failure as WeeklyReportApiError).message).not.toContain("boom");
  });
});
