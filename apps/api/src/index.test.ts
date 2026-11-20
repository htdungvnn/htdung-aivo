import { describe, expect, it } from "vitest";

import app from "./index";

/**
 * The `/health` endpoint must answer without any D1 or email binding, so the
 * deployment pipeline can probe a Worker before its bindings are checked. The
 * bindings below are therefore deliberately absent.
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

describe("the removed example route", () => {
  it("no longer answers GET /message", async () => {
    const response = await app.request("/message");

    expect(response.status).toBe(404);
  });
});

/** A password long enough for the reference, used only by the tests. */
const PASSWORD = "test-reference-password";
const ENV = { DOCS_PASSWORD: PASSWORD } as unknown as CloudflareBindings;

function basic(user: string, password: string): RequestInit {
  return {
    headers: { authorization: `Basic ${btoa(`${user}:${password}`)}` },
  };
}

/**
 * The API reference and the document it reads are behind a password, so the
 * description of the API is not public.
 */
describe("the API reference", () => {
  for (const path of ["/docs", "/openapi.json"]) {
    it(`asks for the password of ${path}`, async () => {
      const response = await app.request(path, undefined, ENV);

      expect(response.status).toBe(401);
      // No `charset` parameter: Chrome refuses to answer a challenge that
      // carries one, so the user could never sign in.
      expect(response.headers.get("www-authenticate")).toBe(
        'Basic realm="AIVO API reference"',
      );
    });

    it(`refuses a wrong password for ${path}`, async () => {
      const response = await app.request(path, basic("aivo", "wrong"), ENV);

      expect(response.status).toBe(401);
    });

    it(`hides ${path} when no password is configured`, async () => {
      const response = await app.request(path, basic("aivo", PASSWORD));

      expect(response.status).toBe(404);
    });
  }

  it("serves the OpenAPI document with the password", async () => {
    const response = await app.request("/openapi.json", basic("aivo", PASSWORD), ENV);

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");

    const body = (await response.json()) as {
      openapi: string;
      info: { title: string };
      paths: Record<string, unknown>;
    };

    expect(body.openapi).toBe("3.1.0");
    expect(body.info.title).toBe("AIVO API");
    expect(Object.keys(body.paths)).toContain("/nutrition/scans");
  });

  it("serves the interactive reference with the password, whatever the user name", async () => {
    const response = await app.request("/docs", basic("", PASSWORD), ENV);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");

    const body = await response.text();
    expect(body).toContain("/openapi.json");
  });
});
