import { Hono } from "hono";
import { resolver } from "hono-openapi";

import {
  entitlementsResponseSchema,
  plansResponseSchema,
  subscriptionCancelSchema,
  subscriptionCheckoutSchema,
  subscriptionResumeSchema,
  subscriptionResponseSchema,
  trialResponseSchema,
  usageResponseSchema,
} from "@aivo/validation";

import type { AuthRepository, SubscriptionRepository } from "../../db/types";
import { getAuthContext, requireAuth } from "../../middleware/auth.middleware";
import type { AuthVariables } from "../../middleware/auth.middleware";
import { errorResponse } from "../../middleware/error.middleware";
import { errorResponses, jsonResponse } from "../../openapi/components";
import {
  registerRoutes,
  SESSION_SECURITY,
  type RouteSpecification,
} from "../../openapi/route-spec";

import type { AuthConfig } from "../auth/auth.config";
import type { BillingConfig } from "./billing.config";
import { resolveBillingConfig } from "./billing.config";
import { SubscriptionError } from "./billing.errors";
import type { PaymentProviderAdapter } from "./billing.provider";
import { UnavailablePaymentProvider } from "./billing.provider";
import { BillingService } from "./billing.service";

/** The environment of the subscription routes. */
type BillingEnv = { Variables: AuthVariables };

/**
 * The dependencies of the subscription routes.
 */
export type BillingRouteDependencies = {
  service: BillingService;
  provider: PaymentProviderAdapter;
  authOptions: {
    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
};

/**
 * The routes of the subscription.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const BILLING_ROUTES: RouteSpecification<
  BillingEnv,
  BillingRouteDependencies
>[] = [
  /**
   * The catalogue of the plans.
   */
  {
    method: "get",
    path: "/plans",
    spec: {
      operationId: "listBillingPlans",
      summary: "Read the catalogue of the plans",
      description:
        "Returns the plans of AIVO with their prices and their entitlements. The clients build their pricing page and their paywall from this answer, so a price is never hardcoded in a client.",
      tags: ["Billing"],
      responses: {
        200: jsonResponse("The catalogue of the plans.", plansResponseSchema),
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      return c.json(deps.service.listPlans());
    },
  },

  /**
   * The subscription of the user.
   */
  {
    method: "get",
    path: "/subscription",
    spec: {
      operationId: "readSubscription",
      summary: "Read the subscription",
      description:
        "Returns the subscription of the signed in user, the plan the user has right now and the entitlements of that plan. A user without a subscription has the Free plan.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The subscription of the user.",
          subscriptionResponseSchema,
        ),
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      const resolved = await deps.service.getSubscription(auth.userId);

      return c.json({
        subscription: resolved.subscription,
        effectivePlan: resolved.plan,
        effectiveStatus: resolved.status,
        entitlements: resolved.entitlements,
        trial: resolved.trial,
      });
    },
  },

  /**
   * The entitlements of the user.
   */
  {
    method: "get",
    path: "/entitlements",
    spec: {
      operationId: "readEntitlements",
      summary: "Read the entitlements",
      description:
        "Returns the features the plan of the user allows and the limits of each of them. The entitlements are resolved on the server: a client never decides on its own what it may use.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The entitlements of the user.",
          entitlementsResponseSchema,
        ),
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      return c.json(await deps.service.getEntitlements(auth.userId));
    },
  },

  /**
   * The usage of the user.
   */
  {
    method: "get",
    path: "/usage",
    spec: {
      operationId: "readBillingUsage",
      summary: "Read the usage",
      description:
        "Returns the number of operations the user consumed for each feature in its current window, and how many are left. The window is owned by the server: a week starts on a Monday and a month is a calendar month.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse("The usage of the user.", usageResponseSchema),
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      return c.json(await deps.service.getUsage(auth.userId));
    },
  },

  /**
   * The trial of the user.
   */
  {
    method: "get",
    path: "/trial",
    spec: {
      operationId: "readTrial",
      summary: "Read the trial",
      description:
        "Returns the state of the trial of the user: whether it may still be started, whether it runs and how many days are left. The trial starts after the onboarding and lasts seven days.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse("The state of the trial.", trialResponseSchema),
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      return c.json(await deps.service.getTrial(auth.userId));
    },
  },

  /**
   * Start the checkout of a plan.
   */
  {
    method: "post",
    path: "/checkout",
    spec: {
      operationId: "createBillingCheckout",
      summary: "Start the checkout of a plan",
      description:
        "Starts the checkout of a plan. AIVO has no payment provider configured yet, so the endpoint reports that the purchase is not available instead of pretending to charge a card.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(subscriptionCheckoutSchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The checkout of the plan.",
          subscriptionResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        501: errorResponses[501],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const body = await c.req.json().catch(() => null);
      const parsed = subscriptionCheckoutSchema.safeParse(body);

      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "The checkout request is invalid.",
          400,
        );
      }

      const auth = getAuthContext(c);

      try {
        await deps.provider.createCheckout({
          userId: auth.userId,
          plan: parsed.data.plan,
          billingInterval: parsed.data.billingInterval,
          channel: parsed.data.channel,
          now: deps.authOptions.now().toISOString(),
        });

        const resolved = await deps.service.getSubscription(auth.userId);

        return c.json({
          subscription: resolved.subscription,
          effectivePlan: resolved.plan,
          effectiveStatus: resolved.status,
          entitlements: resolved.entitlements,
          trial: resolved.trial,
        });
      } catch (error) {
        if (error instanceof SubscriptionError) {
          return errorResponse(error.code, error.message, error.status);
        }

        return errorResponse(
          "BILLING_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },

  /**
   * Open the portal of the subscriber.
   */
  {
    method: "post",
    path: "/portal",
    spec: {
      operationId: "createBillingPortal",
      summary: "Open the portal of the subscriber",
      description:
        "Opens the portal where a subscriber manages the payment method and the invoices of the subscription. AIVO has no payment provider configured yet, so the endpoint reports that the portal is not available.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The portal of the subscriber.",
          subscriptionResponseSchema,
        ),
        401: errorResponses[401],
        501: errorResponses[501],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      try {
        await deps.provider.createPortal({
          userId: auth.userId,
          now: deps.authOptions.now().toISOString(),
        });

        const resolved = await deps.service.getSubscription(auth.userId);

        return c.json({
          subscription: resolved.subscription,
          effectivePlan: resolved.plan,
          effectiveStatus: resolved.status,
          entitlements: resolved.entitlements,
          trial: resolved.trial,
        });
      } catch (error) {
        if (error instanceof SubscriptionError) {
          return errorResponse(error.code, error.message, error.status);
        }

        return errorResponse(
          "BILLING_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },

  /**
   * Cancel the subscription.
   */
  {
    method: "post",
    path: "/cancel",
    spec: {
      operationId: "cancelSubscription",
      summary: "Cancel the subscription",
      description:
        "Cancels the subscription of the user at the end of the paid period. The user keeps what they paid for and the history of the user is never deleted.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: resolver(subscriptionCancelSchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The updated subscription.",
          subscriptionResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        409: errorResponses[409],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      try {
        const resolved = await deps.service.cancel(auth.userId);

        return c.json({
          subscription: resolved.subscription,
          effectivePlan: resolved.plan,
          effectiveStatus: resolved.status,
          entitlements: resolved.entitlements,
          trial: resolved.trial,
        });
      } catch (error) {
        if (error instanceof SubscriptionError) {
          return errorResponse(error.code, error.message, error.status);
        }

        return errorResponse(
          "BILLING_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },

  /**
   * Resume the subscription.
   */
  {
    method: "post",
    path: "/resume",
    spec: {
      operationId: "resumeSubscription",
      summary: "Resume the subscription",
      description:
        "Removes the cancellation of the subscription of the user, so the renewal happens at the end of the period.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: resolver(subscriptionResumeSchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The updated subscription.",
          subscriptionResponseSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        409: errorResponses[409],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      try {
        const resolved = await deps.service.resume(auth.userId);

        return c.json({
          subscription: resolved.subscription,
          effectivePlan: resolved.plan,
          effectiveStatus: resolved.status,
          entitlements: resolved.entitlements,
          trial: resolved.trial,
        });
      } catch (error) {
        if (error instanceof SubscriptionError) {
          return errorResponse(error.code, error.message, error.status);
        }

        return errorResponse(
          "BILLING_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },

  /**
   * Restore the purchases of the user.
   */
  {
    method: "post",
    path: "/restore",
    spec: {
      operationId: "restorePurchases",
      summary: "Restore the purchases",
      description:
        "Restores the purchases of the user on a device that lost them. AIVO has no payment provider configured yet, so the endpoint reports that the restore is not available.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The restored subscription.",
          subscriptionResponseSchema,
        ),
        401: errorResponses[401],
        501: errorResponses[501],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      try {
        await deps.provider.restorePurchases({
          userId: auth.userId,
          now: deps.authOptions.now().toISOString(),
        });

        const resolved = await deps.service.getSubscription(auth.userId);

        return c.json({
          subscription: resolved.subscription,
          effectivePlan: resolved.plan,
          effectiveStatus: resolved.status,
          entitlements: resolved.entitlements,
          trial: resolved.trial,
        });
      } catch (error) {
        if (error instanceof SubscriptionError) {
          return errorResponse(error.code, error.message, error.status);
        }

        return errorResponse(
          "BILLING_INTERNAL_ERROR",
          "Something went wrong. Please try again.",
          500,
        );
      }
    },
  },
];

/**
 * The options of the subscription routes.
 */
export type BillingRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: SubscriptionRepository;
  /** The provider of the payments. It is optional in the MVP. */
  provider?: PaymentProviderAdapter | null;
  now: () => Date;
  billingConfig?: BillingConfig;
};

/**
 * Build the subscription routes.
 *
 * The routes are built per request, because they need the Worker bindings.
 */
export function createBillingRoutes(options: BillingRoutesOptions) {
  const app = new Hono<BillingEnv>();

  app.onError((error) => {
    if (error instanceof SubscriptionError) {
      return errorResponse(error.code, error.message, error.status);
    }

    return errorResponse(
      "BILLING_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  });

  const dependencies: BillingRouteDependencies = {
    service: new BillingService({
      repository: options.repository,
      config: options.billingConfig ?? resolveBillingConfig({}),
      now: options.now,
    }),
    provider: options.provider ?? new UnavailablePaymentProvider(),
    authOptions: {
      repository: options.authRepository,
      sessionSecret: options.config.sessionSecret,
      sessionTtlMinutes: options.config.sessionTtlMinutes,
      cookieName: options.config.sessionCookieName,
      now: options.now,
    },
  };

  registerRoutes(app, BILLING_ROUTES, dependencies);

  return app;
}

export { resolver };
