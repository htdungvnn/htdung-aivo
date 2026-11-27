import { Hono } from "hono";
import { resolver } from "hono-openapi";
import {
  coachChatMessageSchema,
  coachConversationQuerySchema,
  workoutSessionQuerySchema,
  workoutSessionUploadSchema,
} from "@aivo/validation";

import type {
  BodyRepository,
  CatalogRepository,
  CoachChatRepository,
  CoachRepository,
  HealthRepository,
  NutritionRepository,
  OnboardingRepository,
} from "../../db/types";
import type { ExerciseId } from "@aivo/types";
import { getAuthContext, requireAuth } from "../../middleware/auth.middleware";
import type { AuthVariables } from "../../middleware/auth.middleware";
import { errorResponse } from "../../middleware/error.middleware";
import {
  consumeRateLimit,
  type RateLimitContext,
} from "../../middleware/rate-limit";
import { errorResponses, jsonResponse } from "../../openapi/components";
import { pathParameters, queryParameters } from "../../openapi/parameters";
import {
  pathParameter,
  registerRoutes,
  SESSION_SECURITY,
  type RouteSpecification,
} from "../../openapi/route-spec";

import type { AuthConfig } from "../auth/auth.config";
import type { AuthRepository } from "../../db/types";
import type { FeatureGuard } from "../billing/billing.guard";
import { SubscriptionError } from "../billing/billing.errors";
import type { HealthSnapshotService } from "../health/health-snapshot.service";
import type { CoachChatAiProvider } from "./chat.ai.provider";
import { CoachChatContextBuilder } from "./chat.context";
import { CoachChatService } from "./chat.service";
import { CoachError } from "./coach.errors";
import {
  coachBodyStateResponseSchema,
  coachChatResponseSchema,
  coachConversationDetailSchema,
  coachConversationListSchema,
  coachRecommendationsResponseSchema,
  coachWorkoutSessionListSchema,
  coachWorkoutSessionSchema,
  exerciseGuideResponseSchema,
} from "./coach.schemas";
import { ExerciseGuideService, GuideError } from "./exercise-guide.service";
import { RecommendationService } from "./recommendation.service";
import { SessionService } from "./session.service";

/** The environment of the coach routes. */
type CoachEnv = { Variables: AuthVariables };

/**
 * The rate limit of the chat of the coach.
 *
 * One question costs one inference, so the number of the questions of a user
 * is bounded to a small number per minute.
 */
const CHAT_RATE_LIMIT = {
  bucket: "coach-chat",
  limit: 10,
  windowMs: 60_000,
} as const;

/**
 * The dependencies of the coach routes.
 *
 * The services are built per request, because they need the Worker bindings.
 */
export type CoachRouteDependencies = {
  repository: CoachRepository;
  /**
   * The repository of the materialized health state.
   *
   * The body state and the readiness of the user are read from the latest
   * snapshot, so the screen and the report never disagree.
   */
  healthRepository?: HealthRepository | null;
  /**
   * The recomputer of the materialized health state.
   *
   * It is optional so that the routes stay usable without the health
   * feature.
   */
  healthSnapshotService?: HealthSnapshotService | null;
  authOptions: {    repository: AuthRepository;
    sessionSecret: string;
    sessionTtlMinutes: number;
    cookieName: string;
    now: () => Date;
  };
  /**
   * The provider of the answer of the chat.
   *
   * It is optional: without it the coach answers with the deterministic
   * fallback and reports that the AI was unavailable.
   */
  chatAiProvider: CoachChatAiProvider | null;
  /**
   * The repository of the conversations of the coach.
   */
  chatRepository: CoachChatRepository;
  /**
   * The repository of the catalogue of the product.
   *
   * It holds the guide of the exercises: the picture of the anatomy and the
   * text of the phases and of the camera setup.
   */
  catalogRepository: CatalogRepository;
  /**
   * The builder of the facts the coach may talk about.
   *
   * The builder reads the owning domains, so the chat never stores a second
   * copy of the data of the user.
   */
  contextBuilder: CoachChatContextBuilder;
  /**
   * The rate limit of the chat.
   *
   * The chat costs an inference per question, so the number of the questions
   * of a user is bounded.
   */
  rateLimitContext: RateLimitContext;
  now: () => Date;
  generateId: () => string;
  /**
   * The guard of the paid features.
   *
   * The guard meters the answers of the chat. It is optional so that the
   * routes stay usable without billing.
   */
  guard?: FeatureGuard | null;
};

/**
 * The routes of the coach feature.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it.
 */
export const COACH_ROUTES: RouteSpecification<
  CoachEnv,
  CoachRouteDependencies
>[] = [
  /**
   * Upload a workout session.
   */
  {
    method: "post",
    path: "/workout-sessions",
    spec: {
      operationId: "uploadWorkoutSession",
      summary: "Upload a workout session",
      description:
        "Stores the metrics of a workout session that the device measured. The upload is idempotent on the session identifier: the same session uploaded twice returns the session that already exists instead of creating a second one.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(workoutSessionUploadSchema),
          },
        },
      },
      responses: {
        200: jsonResponse(
          "The session that already existed.",
          coachWorkoutSessionSchema,
        ),
        201: jsonResponse("The stored session.", coachWorkoutSessionSchema),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const body = await c.req.json().catch(() => null);
      const parsed = workoutSessionUploadSchema.safeParse(body);

      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "The workout session is invalid.",
          400,
        );
      }

      const auth = getAuthContext(c);

      const service = new SessionService({
        repository: deps.repository,
        now: deps.now,
        generateId: deps.generateId,
        healthSnapshot: deps.healthSnapshotService ?? null,
        recommendation: {
          generateQuietly: async (userId: string, sessionId: string) => {
            const recommendations = new RecommendationService({
              repository: deps.repository,
              healthRepository: deps.healthRepository,
              healthSnapshot: deps.healthSnapshotService ?? null,
              now: deps.now,
              generateId: deps.generateId,
            });

            await recommendations.generateQuietly(userId, sessionId);
          },
        },
      });

      const { session, created } = await service.upload(
        auth.userId,
        parsed.data,
      );

      return c.json(session, created ? 201 : 200);
    },
  },

  /**
   * The workout sessions of the user.
   */
  {
    method: "get",
    path: "/workout-sessions",
    spec: {
      operationId: "listWorkoutSessions",
      summary: "List the workout sessions",
      description: "Lists the workout sessions of the user, most recent first.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      parameters: queryParameters(workoutSessionQuerySchema),
      responses: {
        200: jsonResponse(
          "The workout sessions of the user.",
          coachWorkoutSessionListSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const parsed = workoutSessionQuerySchema.safeParse(c.req.query());

      if (!parsed.success) {
        return errorResponse("INVALID_REQUEST", "The query is invalid.", 400);
      }

      const auth = getAuthContext(c);

      const service = new SessionService({
        repository: deps.repository,
        now: deps.now,
        generateId: deps.generateId,
      });

      const sessions = await service.list(
        auth.userId,
        parsed.data.from ?? null,
        parsed.data.to ?? null,
      );

      return c.json({ sessions });
    },
  },

  /**
   * One workout session.
   */
  {
    method: "get",
    path: "/workout-sessions/:sessionId",
    spec: {
      operationId: "readWorkoutSession",
      summary: "Read a workout session",
      description:
        "Returns one workout session of the user. A session of another user is not found.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["sessionId"]),
      responses: {
        200: jsonResponse("The workout session.", coachWorkoutSessionSchema),
        401: errorResponses[401],
        404: errorResponses[404],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      const service = new SessionService({
        repository: deps.repository,
        now: deps.now,
        generateId: deps.generateId,
      });

      const session = await service.get(
        auth.userId,
        pathParameter(c, "sessionId"),
      );

      return c.json(session);
    },
  },

  /**
   * The body state of the user.
   */
  {
    method: "get",
    path: "/body-state",
    spec: {
      operationId: "readBodyState",
      summary: "Read the body state",
      description:
        "Returns the estimated state of the body after the latest workout session. The state is a fitness estimate, never a medical assessment.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The body state of the user.",
          coachBodyStateResponseSchema,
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

      // The body state is the conclusion of the engine at the moment of the
      // last event. A user whose sessions predate the last write has no
      // state, so it is computed on the spot: the screen must show what the
      // user actually did.
      //
      // The health service is optional, so the route falls back to the plain
      // read of the repository when it is absent.
      const snapshot = deps.healthSnapshotService
        ? await deps.healthSnapshotService.ensureLatest(auth.userId)
        : (await deps.healthRepository?.findLatestSnapshot(auth.userId)) ?? null;

      return c.json({ bodyState: snapshot?.bodyState ?? null });
    },
  },

  /**
   * The recommendations of the coach.
   */
  {
    method: "get",
    path: "/recommendations",
    spec: {
      operationId: "readCoachRecommendations",
      summary: "Read the recommendations",
      description:
        "Returns the recommendations of the coach for the latest workout session. The recommendations are filtered by deterministic rules before the explanation is written.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      responses: {
        200: jsonResponse(
          "The recommendations of the coach.",
          coachRecommendationsResponseSchema,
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

      const service = new RecommendationService({
        repository: deps.repository,
        healthRepository: deps.healthRepository,
        healthSnapshot: deps.healthSnapshotService ?? null,
        now: deps.now,
        generateId: deps.generateId,
      });

      const { recommendations, aiUnavailable } = await service.getLatest(
        auth.userId,
      );

      return c.json({ recommendations, aiUnavailable });
    },
  },

  /**
   * The guide of one exercise.
   */
  {
    method: "get",
    path: "/exercises/:exerciseId/guide",
    spec: {
      operationId: "readExerciseGuide",
      summary: "Read the guide of an exercise",
      description:
        "Returns the guide of an exercise: the picture of the anatomy, the muscle groups the exercise trains with their share, the phases of the movement and the setup of the camera. The guide is an asset of the product, so the same guide is shown to every user. The API never returns a sentence: it returns the key of the sentence and the numbers it is based on, and the client writes the words.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["exerciseId"]),
      responses: {
        200: jsonResponse("The guide of the exercise.", exerciseGuideResponseSchema),
        401: errorResponses[401],
        404: errorResponses[404],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const exerciseId = pathParameter(c, "exerciseId") as ExerciseId;

      const service = new ExerciseGuideService({
        repository: deps.catalogRepository,
      });

      try {
        const guide = await service.get(exerciseId);

        return c.json({ guide });
      } catch (caught) {
        if (caught instanceof GuideError) {
          return errorResponse(caught.code, caught.message, caught.status);
        }

        throw caught;
      }
    },
  },

  /**
   * Ask the coach a question.
   */
  {
    method: "post",
    path: "/chat",
    spec: {
      operationId: "askCoach",
      summary: "Ask the coach a question",
      description:
        "Asks the coach a question. The question and the answer are stored in a conversation, so the client can continue it. The facts the coach talks about are calculated by the deterministic engine of the server: the model never produces a number.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: resolver(coachChatMessageSchema),
          },
        },
      },
      responses: {
        200: jsonResponse("The answer of the coach.", coachChatResponseSchema),
        400: errorResponses[400],
        401: errorResponses[401],
        404: errorResponses[404],
        429: errorResponses[429],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const body = await c.req.json().catch(() => null);
      const parsed = coachChatMessageSchema.safeParse(body);

      if (!parsed.success) {
        return errorResponse(
          "INVALID_REQUEST",
          "The question is invalid.",
          400,
        );
      }

      const auth = getAuthContext(c);

      const rateLimit = await consumeRateLimit(
        deps.rateLimitContext,
        CHAT_RATE_LIMIT,
        auth.userId,
      );

      if (!rateLimit.allowed) {
        return errorResponse(
          "COACH_RATE_LIMITED",
          "You are sending questions too quickly. Please wait a moment.",
          429,
        );
      }

      const service = new CoachChatService({
        repository: deps.chatRepository,
        contextBuilder: deps.contextBuilder,
        aiProvider: deps.chatAiProvider,
        now: deps.now,
        generateId: deps.generateId,
        guard: deps.guard,
      });

      const result = await service.ask({
        userId: auth.userId,
        conversationId: parsed.data.conversationId,
        message: parsed.data.message,
        locale: parsed.data.locale,
      });

      return c.json(result);
    },
  },

  /**
   * The conversations of the user.
   */
  {
    method: "get",
    path: "/chat/conversations",
    spec: {
      operationId: "listCoachConversations",
      summary: "List the conversations with the coach",
      description:
        "Lists the conversations of the user with the coach, most recent first.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      parameters: queryParameters(coachConversationQuerySchema),
      responses: {
        200: jsonResponse(
          "The conversations of the user.",
          coachConversationListSchema,
        ),
        400: errorResponses[400],
        401: errorResponses[401],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const parsed = coachConversationQuerySchema.safeParse(c.req.query());

      if (!parsed.success) {
        return errorResponse("INVALID_REQUEST", "The query is invalid.", 400);
      }

      const auth = getAuthContext(c);

      const service = new CoachChatService({
        repository: deps.chatRepository,
        contextBuilder: deps.contextBuilder,
        aiProvider: deps.chatAiProvider,
        now: deps.now,
        generateId: deps.generateId,
        guard: deps.guard,
      });

      const conversations = await service.listConversations(
        auth.userId,
        parsed.data.limit ?? null,
      );

      return c.json({ conversations });
    },
  },

  /**
   * One conversation of the user, with its messages.
   */
  {
    method: "get",
    path: "/chat/conversations/:conversationId",
    spec: {
      operationId: "readCoachConversation",
      summary: "Read a conversation with the coach",
      description:
        "Returns one conversation of the user with the coach and its messages. A conversation of another user is not found.",
      tags: ["Coach"],
      security: SESSION_SECURITY,
      parameters: pathParameters(["conversationId"]),
      responses: {
        200: jsonResponse(
          "The conversation and its messages.",
          coachConversationDetailSchema,
        ),
        401: errorResponses[401],
        404: errorResponses[404],
        500: errorResponses[500],
      },
    },
    handler: (deps) => async (c) => {
      const unauthenticated = await requireAuth(c, deps.authOptions);
      if (unauthenticated) {
        return unauthenticated;
      }

      const auth = getAuthContext(c);

      const service = new CoachChatService({
        repository: deps.chatRepository,
        contextBuilder: deps.contextBuilder,
        aiProvider: deps.chatAiProvider,
        now: deps.now,
        generateId: deps.generateId,
        guard: deps.guard,
      });

      const result = await service.getConversation(
        auth.userId,
        pathParameter(c, "conversationId"),
      );

      return c.json(result);
    },
  },
];

/**
 * The options of the coach routes.
 */
export type CoachRoutesOptions = {
  config: AuthConfig;
  authRepository: AuthRepository;
  repository: CoachRepository;
  /**
   * The repository of the materialized health state.
   *
   * It is optional so that the routes stay usable without the health
   * feature.
   */
  healthRepository?: HealthRepository | null;
  /**
   * The recomputer of the materialized health state.
   *
   * It is optional so that the routes stay usable without the health
   * feature.
   */
  healthSnapshotService?: HealthSnapshotService | null;
  /** The provider of the answer of the chat. It is optional. */
  chatAiProvider?: CoachChatAiProvider | null;
  /** The repository of the conversations of the coach. */
  chatRepository: CoachChatRepository;
  /**
   * The repository of the catalogue of the product.
   *
   * It holds the guide of the exercises.
   */
  catalogRepository: CatalogRepository;
  /** The builder of the facts the coach may talk about. */
  contextBuilder: CoachChatContextBuilder;
  /** The rate limit of the chat. */
  rateLimitContext: RateLimitContext;
  now: () => Date;
  generateId?: () => string;
  /**
   * The guard of the paid features.
   *
   * The guard meters the explanation of the coach. It is optional so that the
   * routes stay usable without billing.
   */
  guard?: FeatureGuard | null;
};

/**
 * Build the coach routes.
 *
 * The routes are built per request, because they need the Worker bindings.
 */
export function createCoachRoutes(options: CoachRoutesOptions) {
  const app = new Hono<CoachEnv>();

  app.onError((error) => {
    if (error instanceof CoachError) {
      return errorResponse(error.code, error.message, error.status);
    }

    if (error instanceof GuideError) {
      return errorResponse(error.code, error.message, error.status);
    }

    /*
     * The guard of the paid features refuses a question with a
     * `SubscriptionError`, and it is not a `CoachError`. Without this branch
     * the refusal was reported as an internal error, so the client showed a
     * failure instead of the prompt that explains what happened and what to
     * do. The code of the plan keeps its code and its status.
     */
    if (error instanceof SubscriptionError) {
      return errorResponse(error.code, error.message, error.status);
    }

    return errorResponse(
      "COACH_INTERNAL_ERROR",
      "Something went wrong. Please try again.",
      500,
    );
  });

  const dependencies: CoachRouteDependencies = {
    repository: options.repository,
    healthRepository: options.healthRepository ?? null,
    healthSnapshotService: options.healthSnapshotService ?? null,
    authOptions: {
      repository: options.authRepository,
      sessionSecret: options.config.sessionSecret,
      sessionTtlMinutes: options.config.sessionTtlMinutes,
      cookieName: options.config.sessionCookieName,
      now: options.now,
    },
    chatAiProvider: options.chatAiProvider ?? null,
    chatRepository: options.chatRepository,
    catalogRepository: options.catalogRepository,
    contextBuilder: options.contextBuilder,
    rateLimitContext: options.rateLimitContext,
    now: options.now,
    generateId: options.generateId ?? (() => crypto.randomUUID()),
    guard: options.guard ?? null,
  };

  registerRoutes(app, COACH_ROUTES, dependencies);

  return app;
}
