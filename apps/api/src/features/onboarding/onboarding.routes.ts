import { Hono } from "hono";

import type { OnboardingRepository } from "../../db/types";
import { getAuthContext, requireAuth } from "../../middleware/auth.middleware";
import type { AuthVariables } from "../../middleware/auth.middleware";
import { errorResponse } from "../../middleware/error.middleware";
import { onboardingDraftRequestSchema } from "@aivo/validation";

import type { AuthConfig } from "../auth/auth.config";
import type { AuthRepository } from "../../db/types";
import { OnboardingError } from "./onboarding.errors";
import { OnboardingService } from "./onboarding.service";
import { PlanService } from "./plan.service";

export type OnboardingRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: OnboardingRepository;
  now: () => Date;
};

/**
 * Build the onboarding routes.
 *
 * Routes stay thin: they extract the request, validate the input, call the
 * service layer and map the result onto a response.
 */
export function createOnboardingRoutes(options: OnboardingRoutesOptions) {
  const app = new Hono<{ Variables: AuthVariables }>();

  app.onError((error) => {
    if (error instanceof OnboardingError) {
      return errorResponse(error.code, error.message, error.status);
    }
    return errorResponse("ONBOARDING_INTERNAL_ERROR", "Something went wrong. Please try again.", 500);
  });

  const service = new OnboardingService({
    repository: options.repository,
    planService: new PlanService(),
    now: options.now,
  });

  const authOptions = {
    repository: options.authRepository,
    sessionSecret: options.config.sessionSecret,
    sessionTtlMinutes: options.config.sessionTtlMinutes,
    cookieName: options.config.sessionCookieName,
    now: options.now,
  };

  /**
   * Read the onboarding state of the signed-in user.
   */
  app.get("/", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const auth = getAuthContext(c);
    const state = await service.getState(auth.userId);

    return c.json(state);
  });

  /**
   * Save a draft of the onboarding answers.
   */
  app.put("/", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const parsed = onboardingDraftRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", "Some of your answers are not valid.", 400);
    }

    const auth = getAuthContext(c);

    try {
      const state = await service.saveDraft(auth.userId, parsed.data);
      return c.json(state);
    } catch (error) {
      if (error instanceof OnboardingError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "ONBOARDING_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Let the user continue the onboarding later.
   *
   * The answers stay saved, so the flow can be resumed at any time.
   */
  app.post("/dismiss", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const auth = getAuthContext(c);

    try {
      const state = await service.dismiss(auth.userId);
      return c.json(state);
    } catch (error) {
      if (error instanceof OnboardingError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "ONBOARDING_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  /**
   * Complete the onboarding and generate the initial plan.
   */
  app.post("/complete", async (c) => {
    const unauthenticated = await requireAuth(c, authOptions);
    if (unauthenticated) {
      return unauthenticated;
    }

    const auth = getAuthContext(c);

    try {
      const result = await service.complete(auth.userId);
      return c.json(result);
    } catch (error) {
      if (error instanceof OnboardingError) {
        return errorResponse(error.code, error.message, error.status);
      }
      return errorResponse(
        "ONBOARDING_INTERNAL_ERROR",
        "Something went wrong. Please try again.",
        500,
      );
    }
  });

  return app;
}
