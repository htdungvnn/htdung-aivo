import { describe, expect, it } from "vitest";

import { AUTH_ROUTES } from "../features/auth/auth.routes";
import { ANALYSIS_ROUTES } from "../features/analysis/analysis.routes";
import { BILLING_ROUTES } from "../features/billing/billing.routes";
import { BODY_ROUTES } from "../features/body/body.routes";
import { PROFILE_ROUTES } from "../features/profile/profile.routes";
import { COACH_ROUTES } from "../features/coach/coach.routes";
import { DASHBOARD_ROUTES } from "../features/dashboard/dashboard.routes";
import { MISSIONS_ROUTES } from "../features/missions/missions.routes";
import { NUTRITION_ROUTES } from "../features/nutrition/nutrition.routes";
import { ONBOARDING_ROUTES } from "../features/onboarding/onboarding.routes";
import { SCHEDULE_ROUTES } from "../features/schedule/schedule.routes";
import { WEEKLY_REPORT_ROUTES } from "../features/weekly-report/weekly-report.routes";

import { buildOpenApiDocument, withServer } from "./document";

/**
 * The OpenAPI document is the contract of the API.
 *
 * These tests check that the document describes the routes the API serves,
 * that the protected routes require a session, and that the document and the
 * route specifications can never drift apart.
 */

type Operation = {
  operationId?: string;
  summary?: string;
  tags?: string[];
  security?: { [scheme: string]: string[] }[];
  parameters?: { name: string; in: string; required: boolean }[];
  requestBody?: { required?: boolean; content?: Record<string, unknown> };
  responses?: Record<string, unknown>;
};

type Document = {
  openapi: string;
  info: { title: string; version: string; description: string };
  tags?: { name: string }[];
  components?: { securitySchemes?: Record<string, unknown> };
  paths: Record<string, Record<string, Operation | undefined>>;
};

let cached: Document | undefined;

async function document(): Promise<Document> {
  cached ??= (await buildOpenApiDocument()) as unknown as Document;
  return cached;
}

/**
 * The path of a route, in the OpenAPI notation.
 *
 * Hono writes the path parameters as `:id` and the mount point of a feature as
 * a trailing slash, OpenAPI writes the parameters as `{id}` and never carries
 * a trailing slash.
 */
function toOpenApiPath(path: string): string {
  const withoutTrailingSlash =
    path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;

  return withoutTrailingSlash.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
}

/** The operation of a path and a method. */
async function operation(path: string, method: string): Promise<Operation> {
  const doc = await document();
  const found = doc.paths[toOpenApiPath(path)]?.[method];

  if (!found) {
    throw new Error(`The document has no ${method.toUpperCase()} ${path}.`);
  }

  return found;
}

describe("the OpenAPI document", () => {
  it("declares OpenAPI 3.1 and the metadata of the API", async () => {
    const doc = await document();

    expect(doc.openapi).toBe("3.1.0");
    expect(doc.info.title).toBe("AIVO API");
    expect(doc.info.version).toBe("1.0.0");
    expect(doc.info.description).toContain("Authentication");
  });

  it("declares the session cookie and the session bearer token", async () => {
    const doc = await document();

    expect(doc.components?.securitySchemes).toHaveProperty("sessionCookie");
    expect(doc.components?.securitySchemes).toHaveProperty("sessionBearer");
  });

  it("describes every route of every feature", async () => {
    const doc = await document();

    const declared = [
      ...AUTH_ROUTES.map((route) => toOpenApiPath(`/auth${route.path}`)),
      ...ONBOARDING_ROUTES.map((route) =>
        toOpenApiPath(`/onboarding${route.path}`),
      ),
      ...NUTRITION_ROUTES.map((route) =>
        toOpenApiPath(`/nutrition${route.path}`),
      ),
      ...COACH_ROUTES.map((route) => toOpenApiPath(`/coach${route.path}`)),
      ...BODY_ROUTES.map((route) => toOpenApiPath(`/body${route.path}`)),
      ...PROFILE_ROUTES.map((route) =>
        toOpenApiPath(`/profile${route.path}`),
      ),
      ...ANALYSIS_ROUTES.map((route) =>
        toOpenApiPath(`/analysis${route.path}`),
      ),
      ...DASHBOARD_ROUTES.map((route) =>
        toOpenApiPath(`/dashboard${route.path}`),
      ),
      ...MISSIONS_ROUTES.map((route) =>
        toOpenApiPath(`/missions${route.path}`),
      ),
      ...SCHEDULE_ROUTES.map((route) =>
        toOpenApiPath(`/schedule${route.path}`),
      ),
      ...WEEKLY_REPORT_ROUTES.map((route) =>
        toOpenApiPath(`/reports${route.path}`),
      ),
      ...BILLING_ROUTES.map((route) =>
        toOpenApiPath(`/billing${route.path}`),
      ),
    ];

    for (const path of declared) {
      expect(Object.keys(doc.paths)).toContain(path);
    }
  });

  it("describes no route that the API does not serve", async () => {
    const doc = await document();

    const declared = new Set([
      ...AUTH_ROUTES.map((route) => toOpenApiPath(`/auth${route.path}`)),
      ...ONBOARDING_ROUTES.map((route) =>
        toOpenApiPath(`/onboarding${route.path}`),
      ),
      ...NUTRITION_ROUTES.map((route) =>
        toOpenApiPath(`/nutrition${route.path}`),
      ),
      ...COACH_ROUTES.map((route) => toOpenApiPath(`/coach${route.path}`)),
      ...BODY_ROUTES.map((route) => toOpenApiPath(`/body${route.path}`)),
      ...PROFILE_ROUTES.map((route) =>
        toOpenApiPath(`/profile${route.path}`),
      ),
      ...ANALYSIS_ROUTES.map((route) =>
        toOpenApiPath(`/analysis${route.path}`),
      ),
      ...DASHBOARD_ROUTES.map((route) =>
        toOpenApiPath(`/dashboard${route.path}`),
      ),
      ...MISSIONS_ROUTES.map((route) =>
        toOpenApiPath(`/missions${route.path}`),
      ),
      ...SCHEDULE_ROUTES.map((route) =>
        toOpenApiPath(`/schedule${route.path}`),
      ),
      ...WEEKLY_REPORT_ROUTES.map((route) =>
        toOpenApiPath(`/reports${route.path}`),
      ),
      ...BILLING_ROUTES.map((route) =>
        toOpenApiPath(`/billing${route.path}`),
      ),
      "/health",
    ]);

    for (const path of Object.keys(doc.paths)) {
      expect(declared).toContain(path);
    }
  });

  it("gives every operation a unique identifier", async () => {
    const doc = await document();

    const ids = Object.values(doc.paths).flatMap((path) =>
      Object.values(path)
        .map((item) => item?.operationId)
        .filter((id): id is string => typeof id === "string"),
    );

    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("requires a session on the protected routes", async () => {
    const protectedRoutes: [string, string][] = [
      ["/onboarding", "get"],
      ["/nutrition/today", "get"],
      ["/nutrition/meals", "post"],
      ["/nutrition/meal-plans", "get"],
      ["/coach/workout-sessions", "post"],
      ["/coach/body-state", "get"],
    ];

    for (const [path, method] of protectedRoutes) {
      const found = await operation(path, method);

      expect(found.security).toEqual([
        { sessionCookie: [] },
        { sessionBearer: [] },
      ]);
    }
  });

  it("does not require a session on the sign-in routes", async () => {
    for (const path of [
      "/auth/email/otp/request",
      "/auth/email/otp/verify",
      "/auth/session/exchange",
    ]) {
      const found = await operation(path, "post");

      expect(found.security).toBeUndefined();
    }
  });

  it("declares the error response of every endpoint", async () => {
    const doc = await document();

    for (const [path, pathItem] of Object.entries(doc.paths)) {
      for (const [method, found] of Object.entries(pathItem)) {
        if (!found) {
          continue;
        }

        expect(
          found.responses,
          `${method.toUpperCase()} ${path}`,
        ).toBeDefined();
      }
    }
  });

  it("describes the path parameters of the routes that have one", async () => {
    const found = await operation("/nutrition/meals/:id", "put");

    expect(found.parameters).toEqual([
      { name: "id", in: "path", required: true, schema: { type: "string" } },
    ]);
  });

  it("describes the query parameters of the routes that have one", async () => {
    const found = await operation("/nutrition/history", "get");

    expect(found.parameters?.map((parameter) => parameter.name)).toEqual([
      "from",
      "to",
    ]);
    expect(
      found.parameters?.every((parameter) => parameter.in === "query"),
    ).toBe(true);
  });

  it("describes the request body of the routes that accept one", async () => {
    const found = await operation("/nutrition/meals", "post");

    expect(found.requestBody?.required).toBe(true);
    expect(Object.keys(found.requestBody?.content ?? {})).toEqual([
      "application/json",
    ]);
  });

  it("describes the multipart body of the scan endpoint", async () => {
    const found = await operation("/nutrition/scans", "post");

    expect(Object.keys(found.requestBody?.content ?? {})).toEqual([
      "multipart/form-data",
    ]);
  });

  it("describes the health endpoint", async () => {
    const found = await operation("/health", "get");

    expect(found.summary).toBeTruthy();
    expect(found.responses?.[200]).toBeDefined();
  });

  it("declares the deployment the request came from as the server", async () => {
    const doc = withServer(
      await buildOpenApiDocument(),
      "https://api.example.test",
    );

    expect(doc.servers).toEqual([
      { url: "https://api.example.test", description: "This deployment" },
    ]);
  });
});
