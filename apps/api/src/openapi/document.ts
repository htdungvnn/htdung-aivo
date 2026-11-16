import { Hono } from "hono";
import { z } from "zod";
import { describeRoute, generateSpecs, resolver } from "hono-openapi";

import { AUTH_ROUTES } from "../features/auth/auth.routes";
import { ANALYSIS_ROUTES } from "../features/analysis/analysis.routes";
import { BILLING_ROUTES } from "../features/billing/billing.routes";
import { BODY_ROUTES } from "../features/body/body.routes";
import { COACH_ROUTES } from "../features/coach/coach.routes";
import { DASHBOARD_ROUTES } from "../features/dashboard/dashboard.routes";
import { MISSIONS_ROUTES } from "../features/missions/missions.routes";
import { NUTRITION_ROUTES } from "../features/nutrition/nutrition.routes";
import { ONBOARDING_ROUTES } from "../features/onboarding/onboarding.routes";
import { PROFILE_ROUTES } from "../features/profile/profile.routes";
import { SCHEDULE_ROUTES } from "../features/schedule/schedule.routes";
import { WEEKLY_REPORT_ROUTES } from "../features/weekly-report/weekly-report.routes";

import { describeRoutes, SESSION_SECURITY_SCHEMES } from "./route-spec";

/**
 * The OpenAPI document of the API.
 *
 * The document is built from the route specifications of the features, the
 * same arrays the runtime app registers its routes from. A route that is not
 * declared in a specification is therefore not in the document, and a route
 * that is declared is always in the document.
 */

/** The mount point of every feature of the API. */
const FEATURE_MOUNTS = [
  { mount: "/auth", routes: AUTH_ROUTES },
  { mount: "/onboarding", routes: ONBOARDING_ROUTES },
  { mount: "/nutrition", routes: NUTRITION_ROUTES },
  { mount: "/coach", routes: COACH_ROUTES },
  { mount: "/body", routes: BODY_ROUTES },
  { mount: "/profile", routes: PROFILE_ROUTES },
  { mount: "/analysis", routes: ANALYSIS_ROUTES },
  { mount: "/dashboard", routes: DASHBOARD_ROUTES },
  { mount: "/missions", routes: MISSIONS_ROUTES },
  { mount: "/schedule", routes: SCHEDULE_ROUTES },
  { mount: "/reports", routes: WEEKLY_REPORT_ROUTES },
  { mount: "/billing", routes: BILLING_ROUTES },
] as const;

/**
 * The description of the API.
 *
 * The description is what a reader of the API reference sees first, so it
 * explains what the API is for and how the authentication works.
 */
const DOCUMENTATION = {
  openapi: "3.1.0",
  info: {
    title: "AIVO API",
    version: "1.0.0",
    description: [
      "The API of AIVO, the Vietnam-first AI fitness, nutrition and wellness platform.",
      "",
      "## Authentication",
      "",
      "Every endpoint except the sign-in endpoints and the health check requires a session.",
      "",
      "The web client sends the session as an HttpOnly cookie, the mobile client sends it as a",
      "bearer token. Both carry the same session, so the two clients are interchangeable.",
      "",
      "## Errors",
      "",
      "Every error has the same shape:",
      "",
      "```json",
      '{ "error": { "code": "INVALID_REQUEST", "message": "..." } }',
      "```",
    ].join("\n"),
    contact: {
      name: "AIVO",
      url: "https://aivo.vn",
    },
  },
  tags: [
    { name: "Authentication", description: "Sign in and session management." },
    {
      name: "Onboarding",
      description: "The questionnaire that builds the initial plan.",
    },
    {
      name: "Nutrition",
      description:
        "The food diary, the scans, the recommendations and the meal plans.",
    },
    {
      name: "Coach",
      description:
        "The workout sessions, the body state and the recommendations of the coach.",
    },
    {
      name: "Body",
      description: "The measurements of the weight of the user.",
    },
    {
      name: "Profile",
      description:
        "The preferences of the user: the goal, the target weight and the unit system.",
    },
    {
      name: "Analysis",
      description:
        "The metrics, the trends, the states and the insights calculated from the data of the user.",
    },
    {
      name: "Dashboard",
      description:
        "The screen a user opens right after they sign in: the cards of the day, the progress and the recommended actions.",
    },
    {
      name: "Missions",
      description:
        "The daily missions, the XP, the daily goal, the streak and the streak calendar.",
    },
    {
      name: "Schedule",
      description:
        "The daily and weekly schedule of the user: the availability, the preferences, the activities of the day and the editing of the plan.",
    },
    {
      name: "Weekly Report",
      description:
        "The weekly report of the user: the metrics of the week, the comparison with the week before, the insights and the preferences of the delivery.",
    },
    {
      name: "Billing",
      description:
        "The subscription of the user: the catalogue of the plans, the entitlements, the usage, the trial and the lifecycle of the subscription.",
    },
    {
      name: "System",
      description: "The endpoints that describe the deployment itself.",
    },
  ],
  components: {
    securitySchemes: SESSION_SECURITY_SCHEMES,
  },
};

/**
 * Build the app that carries the OpenAPI metadata of the API.
 *
 * The app has no handlers: it only exists so that the document can be
 * generated from the same route specifications the runtime app uses.
 */
function createDocumentationApp() {
  const app = new Hono();

  for (const feature of FEATURE_MOUNTS) {
    const featureApp = new Hono();
    describeRoutes(featureApp, feature.routes);
    app.route(feature.mount, featureApp);
  }

  /**
   * The health endpoint.
   *
   * The endpoint lives on the Worker itself and not on a feature, so it is
   * described here.
   */
  app.get(
    "/health",
    describeRoute({
      operationId: "readHealth",
      summary: "Read the health of the deployment",
      description:
        "Reports the status of the deployment and the commit it runs. The endpoint reads no binding other than the optional version variables, so a preview Worker without D1 or email bindings can still answer it.",
      tags: ["System"],
      responses: {
        200: {
          description: "The deployment is healthy.",
          content: {
            "application/json": {
              schema: resolver(
                z.object({
                  status: z.literal("ok"),
                  version: z.string(),
                  environment: z.string(),
                }),
              ),
            },
          },
        },
      },
    }),
    (c) => {
      const env = (c.env ?? {}) as unknown as Record<
        string,
        string | undefined
      >;

      return c.json({
        status: "ok",
        version: env["DEPLOY_VERSION"] ?? "unknown",
        environment: env["DEPLOY_ENVIRONMENT"] ?? "unknown",
      });
    },
  );

  return app;
}

/**
 * Build the OpenAPI document of the API.
 *
 * The document does not carry a server: the caller adds the URL of the
 * deployment it was requested from, so the "Try it" button of the reference
 * always calls the deployment the reader opened.
 */
export async function buildOpenApiDocument(): Promise<Record<string, unknown>> {
  const document = await generateSpecs(createDocumentationApp(), {
    documentation: DOCUMENTATION,
  });

  return document as unknown as Record<string, unknown>;
}

/**
 * Add the server of a deployment to a document.
 */
export function withServer(
  document: Record<string, unknown>,
  origin: string,
): Record<string, unknown> {
  return {
    ...document,
    servers: [{ url: origin, description: "This deployment" }],
  };
}
