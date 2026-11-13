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

/**
 * The API reference and the document it reads must always be reachable, even
 * on a preview Worker without any binding.
 */
describe("the API reference", () => {
  it("serves the OpenAPI document", async () => {
    const response = await app.request("/openapi.json");

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      openapi: string;
      info: { title: string };
      paths: Record<string, unknown>;
    };

    expect(body.openapi).toBe("3.1.0");
    expect(body.info.title).toBe("AIVO API");
    expect(Object.keys(body.paths)).toContain("/nutrition/scans");
  });

  it("serves the interactive reference", async () => {
    const response = await app.request("/docs");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");

    const body = await response.text();
    expect(body).toContain("/openapi.json");
  });
});
