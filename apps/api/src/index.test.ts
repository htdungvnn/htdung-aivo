import { describe, expect, it } from "vitest";

import app from "./index";

/**
 * The `/health` endpoint must answer without any D1 or email binding, because
 * preview Workers are deployed without them. The bindings below are therefore
 * deliberately absent.
 */
describe("GET /health", () => {
  it("reports ok without touching the database or email bindings", async () => {
    const response = await app.request("/health");

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      status: string;
      version: string;
      environment: string;
    };

    expect(body.status).toBe("ok");
    expect(body.version).toBe("unknown");
    expect(body.environment).toBe("unknown");
  });

  it("reports the deployed version and environment when they are provided", async () => {
    const response = await app.request("/health", undefined, {
      DEPLOY_VERSION: "abc1234",
      DEPLOY_ENVIRONMENT: "production",
    } as unknown as CloudflareBindings);

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      status: string;
      version: string;
      environment: string;
    };

    expect(body.status).toBe("ok");
    expect(body.version).toBe("abc1234");
    expect(body.environment).toBe("production");
  });
});
