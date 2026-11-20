import { Hono } from "hono";
import { resolver } from "hono-openapi";
import { z } from "zod";

import {
  checkoutResponseSchema,
  entitlementsResponseSchema,
  plansResponseSchema,
  referralRedeemSchema,
  referralSummarySchema,
  subscriptionCancelSchema,
  subscriptionCheckoutSchema,
  subscriptionResumeSchema,
  subscriptionResponseSchema,
  trialResponseSchema,
  usageResponseSchema,
} from "@aivo/validation";

import type { ReferralRepository } from "../../db/repositories/referral.repository";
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
import { SubscriptionError, subscriptionErrors } from "./billing.errors";
import type { PaymentProviderAdapter } from "./billing.provider";
import { UnavailablePaymentProvider } from "./billing.provider";
import { handleSePayIpn, SePayPaymentProvider } from "./billing.sepay.provider";
import {
  BillingService,
  type BillingServiceDependencies,
} from "./billing.service";
import { ReferralService } from "./referral.service";
import type { SePayConfig } from "./sepay";

/** The acknowledgement of a notification of the gateway. */
const webhookAckSchema = z.object({ success: z.boolean() });

/** The environment of the subscription routes. */
type BillingEnv = { Variables: AuthVariables };

/**
 * The dependencies of the subscription routes.
 */
export type BillingRouteDependencies = {
  service: BillingService;
  provider: PaymentProviderAdapter;
  repository: SubscriptionRepository;
  sepay: SePayConfig | null;
  /** The referral program, `null` when it has no storage. */
  referrals: ReferralService | null;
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
      return c.json({
        ...deps.service.listPlans(),
        checkoutAvailable: deps.sepay !== null,
      });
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
        "Starts the checkout of a prepaid period of a plan on the web. The answer is a signed form the browser submits to the SePay gateway. The plan is granted when SePay confirms the payment to the IPN endpoint, never by the client. The mobile channels and a Worker without SePay credentials answer BILLING_PROVIDER_UNAVAILABLE.",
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
        200: jsonResponse("The checkout of the plan.", checkoutResponseSchema),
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
        const session = await deps.provider.createCheckout({
          userId: auth.userId,
          plan: parsed.data.plan,
          billingInterval: parsed.data.billingInterval,
          channel: parsed.data.channel,
          now: deps.authOptions.now().toISOString(),
        });

        return c.json({
          checkout: {
            id: session.id,
            url: session.url,
            method: session.method,
            fields: session.fields,
            expiresAt: session.expiresAt,
          },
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

  /**
   * The referral program of the user.
   */
  {
    method: "get",
    path: "/referral",
    spec: {
      operationId: "readReferral",
      summary: "Read the referral program",
      description:
        "Returns the invite code of the signed in user, the rules of the referral program and how many friends redeemed the code. The code is created the first time it is read.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse("The referral program of the user.", referralSummarySchema),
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

      if (!deps.referrals) {
        throw subscriptionErrors.internal();
      }

      return c.json(await deps.referrals.summary(auth.userId));
    },
  },

  /**
   * Redeem the invite code of a friend.
   */
  {
    method: "post",
    path: "/referral/redeem",
    spec: {
      operationId: "redeemReferral",
      summary: "Redeem an invite code",
      description:
        "Redeems the invite code of a friend. The user gets more days of the trial and the friend gets a day of access. A code can only be redeemed once per user, never by its owner, and only in the first days after the trial of AIVO Pro started.",
      tags: ["Billing"],
      security: SESSION_SECURITY,
      requestBody: {
        content: {
          "application/json": { schema: resolver(referralRedeemSchema) },
        },
      },
      responses: {
        200: jsonResponse("The referral program of the user.", referralSummarySchema),
        400: errorResponses[400],
        401: errorResponses[401],
        404: errorResponses[404],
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
      const parsed = referralRedeemSchema.safeParse(
        await c.req.json().catch(() => null),
      );

      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "An invite code has eight letters and digits.",
          400,
        );
      }

      if (!deps.referrals) {
        throw subscriptionErrors.internal();
      }

      return c.json(await deps.referrals.redeem(auth.userId, parsed.data.code));
    },
  },

  /**
   * The payment notification of SePay.
   */
  {
    method: "post",
    path: "/webhooks/sepay",
    spec: {
      operationId: "receiveSePayNotification",
      summary: "Receive a payment notification of SePay",
      description:
        "The IPN endpoint of the SePay gateway. It is called by SePay, never by a client, and is authenticated by the X-Secret-Key header. A paid order grants its plan once; a repeated notification is acknowledged without being applied twice.",
      tags: ["Billing"],
      responses: {
        200: jsonResponse(
          "The notification was received.",
          webhookAckSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const body = await c.req.json().catch(() => null);

      const result = await handleSePayIpn({
        secretHeader: c.req.header("x-secret-key") ?? null,
        body,
        config: deps.sepay,
        repository: deps.repository,
        billing: deps.service,
        now: deps.authOptions.now,
      });

      return c.json(result.body, result.status);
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
  /**
   * The provider of the payments. When it is not given, SePay is used when
   * `sepay` is configured, and the unavailable provider otherwise.
   */
  provider?: PaymentProviderAdapter | null;
  /** The configuration of SePay, `null` when it has no credentials. */
  sepay?: SePayConfig | null;
  now: () => Date;
  billingConfig?: BillingConfig;
  /** The identity the trial is bound to. */
  trialIdentity?: BillingServiceDependencies["trialIdentity"];
  claimSecret?: string;
  /** The storage of the referral program. */
  referralRepository?: ReferralRepository;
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

  const sepay = options.sepay ?? null;

  const dependencies: BillingRouteDependencies = {
    service: new BillingService({
      repository: options.repository,
      config: options.billingConfig ?? resolveBillingConfig({}),
      now: options.now,
      trialIdentity: options.trialIdentity,
      claimSecret: options.claimSecret,
    }),
    repository: options.repository,
    sepay,
    referrals: options.referralRepository
      ? new ReferralService({
          repository: options.referralRepository,
          now: options.now,
        })
      : null,
    provider:
      options.provider ??
      (sepay
        ? new SePayPaymentProvider(sepay, options.repository, options.now)
        : new UnavailablePaymentProvider()),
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
