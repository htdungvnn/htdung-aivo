import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ANALYSIS_PERIODS,
  AnalysisApiError,
  deviceTimeZone,
  getAnalysisOverview,
  getBodyAnalysis,
} from "./api";

const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("analysis api client", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("reads the overview with the bearer credential", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({ period: "30d", body: {}, goal: {}, nutrition: {} }),
    );

    await getAnalysisOverview("session-token", "30d");

    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(url).toContain("/analysis/overview");
    expect(url).toContain("period=30d");
    expect(init.headers.authorization).toBe("Bearer session-token");
  });

  it("sends the timezone of the device so a day is a day of the user", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse({}),
    );

    await getBodyAnalysis("session-token", "7d");

    const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toContain(`tz=${encodeURIComponent(deviceTimeZone())}`);
  });

  it("offers the named periods of the screen", () => {
    expect(ANALYSIS_PERIODS).toEqual(["7d", "30d", "3m", "6m", "1y"]);
  });

  it("maps a failure onto a typed error", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      jsonResponse(
        { error: { code: "ANALYSIS_INVALID_REQUEST", message: "Bad period." } },
        400,
      ),
    );

    const failure = await getAnalysisOverview("session-token", "30d").catch(
      (error: unknown) => error,
    );

    expect(failure).toBeInstanceOf(AnalysisApiError);
    expect((failure as AnalysisApiError).code).toBe("ANALYSIS_INVALID_REQUEST");
  });

  it("never leaks an internal error to the client", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      new Response("<html>boom</html>", { status: 500 }),
    );

    const failure = await getAnalysisOverview("session-token", "30d").catch(
      (error: unknown) => error,
    );

    expect((failure as AnalysisApiError).code).toBe(
      "ANALYSIS_INTERNAL_ERROR",
    );
    expect((failure as AnalysisApiError).message).not.toContain("boom");
  });
});
