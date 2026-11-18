import { beforeEach, describe, expect, it } from "vitest";

import {
  createMemoryAiControlRepository,
  createMemoryAiUsageRepository,
} from "../../../test/fakes/memory";
import { createAiControlRoutes } from "./ai-control.routes";
import { AiGate, resetAiGateCache } from "./ai-gate";

const TOKEN = "a-long-random-operator-token-0123456789";

function createApp(adminToken: string | null = TOKEN) {
  const control = createMemoryAiControlRepository();
  const gate = new AiGate({
    controlRepository: control,
    usageRepository: createMemoryAiUsageRepository(),
    dailyBudgetUsd: 0.11,
    now: () => new Date("2026-11-17T12:00:00.000Z"),
  });

  return { app: createAiControlRoutes({ gate, adminToken }), control };
}

function call(
  app: ReturnType<typeof createApp>["app"],
  path: string,
  init: { method?: string; token?: string | null; body?: unknown } = {},
) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (init.token !== null) {
    headers["authorization"] = `Bearer ${init.token ?? TOKEN}`;
  }

  return app.request(path, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

describe("the switch of the AI", () => {
  beforeEach(() => resetAiGateCache());

  it("reports the state of the AI", async () => {
    const { app } = createApp();

    const response = await call(app, "/status");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      enabled: true,
      reason: null,
      updatedAt: null,
      blockedBy: null,
      spentTodayUsd: 0,
      dailyBudgetUsd: 0.11,
    });
  });

  it("stops the AI with a reason", async () => {
    const { app, control } = createApp();

    const response = await call(app, "/disable", {
      method: "POST",
      body: { reason: "FREE_QUOTA_EXCEEDED" },
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body["enabled"]).toBe(false);
    expect(body["blockedBy"]).toBe("MANUAL");
    expect((await control.findControl())?.reason).toBe("FREE_QUOTA_EXCEEDED");
  });

  it("starts the AI again", async () => {
    const { app } = createApp();
    await call(app, "/disable", { method: "POST", body: {} });

    const response = await call(app, "/enable", { method: "POST", body: {} });

    expect(response.status).toBe(200);
    expect(((await response.json()) as { enabled: boolean }).enabled).toBe(true);
  });

  it("accepts a request without a body", async () => {
    const { app } = createApp();

    const response = await call(app, "/disable", { method: "POST" });

    expect(response.status).toBe(200);
  });

  it("refuses a reason that is too long", async () => {
    const { app, control } = createApp();

    const response = await call(app, "/disable", {
      method: "POST",
      body: { reason: "x".repeat(200) },
    });

    expect(response.status).toBe(400);
    expect(control.writes).toBe(0);
  });

  it("hides the endpoints from a caller without the token", async () => {
    const { app, control } = createApp();

    expect((await call(app, "/status", { token: null })).status).toBe(404);
    expect(
      (await call(app, "/disable", { method: "POST", token: null })).status,
    ).toBe(404);
    expect(control.writes).toBe(0);
  });

  it("hides the endpoints from a caller with a wrong token", async () => {
    const { app, control } = createApp();

    const response = await call(app, "/disable", {
      method: "POST",
      token: "wrong",
    });

    expect(response.status).toBe(404);
    expect(control.writes).toBe(0);
  });

  it("hides the endpoints when no token is configured", async () => {
    const { app } = createApp(null);

    expect((await call(app, "/status", { token: "" })).status).toBe(404);
  });
});
