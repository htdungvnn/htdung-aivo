import type { AuthProvider } from "@aivo/types";
import { Hono } from "hono";
import {
  authIdentitiesResponseSchema,
  exchangeCodeSchema,
  otpRequestResponseSchema,
  otpVerifyResponseSchema,
  requestOtpSchema,
  sessionExchangeResponseSchema,
  sessionResponseSchema,
  verifyOtpSchema,
} from "@aivo/validation";
import { resolver } from "hono-openapi";

import type { AuthRepository, RateLimitRepository } from "../../db/types";
import {
  readSessionToken,
  type AuthVariables,
} from "../../middleware/auth.middleware";
import {
  errorResponse,
  toErrorResponse,
} from "../../middleware/error.middleware";
import {
  consumeRateLimit,
  type RateLimitContext,
} from "../../middleware/rate-limit";
import { errorResponses, jsonResponse } from "../../openapi/components";
import { pathParameters, queryParameters } from "../../openapi/parameters";
import {
  registerRoutes,
  SESSION_SECURITY,
  type RouteSpecification,
} from "../../openapi/route-spec";
import type { AuthClient, AuthConfig } from "./auth.config";
import { authErrors } from "./auth.errors";
import {
  oauthCallbackQuerySchema,
  oauthClientSchema,
  oauthProviderSchema,
  oauthStartQuerySchema,
} from "./auth.schemas";
import {
  createCloudflareEmailService,
  type EmailService,
} from "./email.service";
import { ExchangeService } from "./exchange.service";
import { OtpService } from "./otp.service";
import { OAuthService } from "./oauth/oauth.service";
import type { OAuthProvider } from "./oauth/provider";
import { resolveRedirect } from "./redirect";
import { SessionService } from "./session.service";

export type AuthRoutesOptions = {
  config: AuthConfig;
  repository: AuthRepository;
  rateLimitRepository: RateLimitRepository;
  emailService: EmailService;
  providers: Partial<Record<AuthProvider, OAuthProvider>>;
  now: () => Date;
  /** Allowed web origins for CORS. */
  allowedOrigins: string[];
};

/** The environment of the authentication routes. */
type AuthEnv = { Variables: AuthVariables };

/**
 * The dependencies of the authentication routes.
 *
 * The services are built per request, because they need the Worker bindings.
 * The route specification therefore receives them instead of closing over
 * them, so that the same specification builds both the runtime app and the
 * documentation app.
 */
export type AuthRouteDependencies = {
  config: AuthConfig;
  otpService: OtpService;
  sessions: SessionService;
  exchangeService: ExchangeService;
  oauthService: OAuthService;
  rateLimitContext: RateLimitContext;
  /** The persistence of the identities of the users. */
  repository: AuthRepository;
};

/** Rate limit rules applied to the authentication endpoints. */
const OTP_REQUEST_RULE = { bucket: "otp-request", limit: 5, windowMs: 60_000 };
const OTP_REQUEST_IP_RULE = {
  bucket: "otp-request-ip",
  limit: 20,
  windowMs: 60_000,
};
const OTP_VERIFY_RULE = { bucket: "otp-verify", limit: 10, windowMs: 60_000 };
const OAUTH_START_RULE = { bucket: "oauth-start", limit: 20, windowMs: 60_000 };
const SESSION_READ_RULE = {
  bucket: "session-read",
  limit: 120,
  windowMs: 60_000,
};

function clientIp(c: {
  req: { header(name: string): string | undefined };
}): string {
  return (
    c.req.header("cf-connecting-ip") ??
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

function cookieHeader(
  name: string,
  value: string,
  options: { maxAgeSeconds: number; secure: boolean },
): string {
  const attributes = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${options.maxAgeSeconds}`,
  ];
  if (options.secure) {
    attributes.push("Secure");
  }
  return attributes.join("; ");
}

/**
 * The routes of the authentication feature.
 *
 * The specification is the single source of truth for the paths: the runtime
 * app and the OpenAPI document are both built from it, so the document can
 * never describe a route the API does not serve.
 */
export const AUTH_ROUTES: RouteSpecification<AuthEnv, AuthRouteDependencies>[] =
  [
    /**
     * Request an OTP.
     *
     * The response is always generic so that account existence is never
     * revealed.
     */
    {
      method: "post",
      path: "/email/otp/request",
      spec: {
        operationId: "requestEmailOtp",
        summary: "Request a verification code",
        description:
          "Sends a verification code to the email address. The response is always the same, so it never reveals whether an account exists.",
        tags: ["Authentication"],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: resolver(requestOtpSchema) },
          },
        },
        responses: {
          200: jsonResponse(
            "The code was sent, if the address is usable.",
            otpRequestResponseSchema,
          ),
          400: errorResponses[400],
          429: errorResponses[429],
        },
      },
      handler: (deps) => async (c) => {
        const parsed = requestOtpSchema.safeParse(
          await c.req.json().catch(() => null),
        );
        if (!parsed.success) {
          return errorResponse(
            "INVALID_REQUEST",
            "Please enter a valid email address.",
            400,
          );
        }
        const email = parsed.data.email;

        const byEmail = await consumeRateLimit(
          deps.rateLimitContext,
          OTP_REQUEST_RULE,
          email,
        );
        if (!byEmail.allowed) {
          return errorResponse(
            "RATE_LIMITED",
            "Too many codes requested. Please try again in a minute.",
            429,
          );
        }

        const byIp = await consumeRateLimit(
          deps.rateLimitContext,
          OTP_REQUEST_IP_RULE,
          clientIp(c),
        );
        if (!byIp.allowed) {
          return errorResponse(
            "RATE_LIMITED",
            "Too many codes requested. Please try again in a minute.",
            429,
          );
        }

        const cooldown = await deps.otpService.resendCooldownRemaining(email);
        if (cooldown > 0) {
          return errorResponse(
            "RATE_LIMITED",
            `Please wait ${cooldown} seconds before requesting another code.`,
            429,
          );
        }

        await deps.otpService.requestOtp(email);

        return c.json({ success: true });
      },
    },

    /**
     * Verify an OTP and create a session.
     */
    {
      method: "post",
      path: "/email/otp/verify",
      spec: {
        operationId: "verifyEmailOtp",
        summary: "Verify a code and sign in",
        description:
          "Verifies the code, creates the session and signs the user in. The mobile client receives the session token in the body; the web client receives it as an HttpOnly cookie.",
        tags: ["Authentication"],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: resolver(verifyOtpSchema) },
          },
        },
        responses: {
          200: jsonResponse("The user is signed in.", otpVerifyResponseSchema),
          400: errorResponses[400],
          429: errorResponses[429],
        },
      },
      handler: (deps) => async (c) => {
        const parsed = verifyOtpSchema.safeParse(
          await c.req.json().catch(() => null),
        );
        if (!parsed.success) {
          return errorResponse(
            "INVALID_REQUEST",
            "The verification code is invalid.",
            400,
          );
        }

        const limited = await consumeRateLimit(
          deps.rateLimitContext,
          OTP_VERIFY_RULE,
          parsed.data.email,
        );
        if (!limited.allowed) {
          return errorResponse(
            "RATE_LIMITED",
            "Too many attempts. Please request a new code.",
            429,
          );
        }

        const result = await deps.otpService.verifyOtp(
          parsed.data.email,
          parsed.data.code,
        );

        const body: {
          user: typeof result.user;
          isNewUser: boolean;
          session: { id: string; expiresAt: string };
          token?: string;
        } = {
          user: result.user,
          isNewUser: result.isNewUser,
          session: {
            id: result.session.id,
            expiresAt: result.session.expiresAt,
          },
        };

        // Mobile clients cannot use an HttpOnly cookie, so they receive the token
        // in the response body and store it in the device secure storage.
        if (parsed.data.client === "mobile") {
          body.token = result.token;
        }

        return c.json(body, {
          headers: {
            "set-cookie": cookieHeader(
              deps.config.sessionCookieName,
              result.token,
              {
                maxAgeSeconds: deps.config.sessionTtlMinutes * 60,
                secure: new URL(deps.config.apiBaseUrl).protocol === "https:",
              },
            ),
          },
        });
      },
    },

    /**
     * Exchange a one-time code for a session token (mobile deep link flow).
     */
    {
      method: "post",
      path: "/session/exchange",
      spec: {
        operationId: "exchangeSessionCode",
        summary: "Exchange a sign-in code for a session",
        description:
          "Exchanges the single use code of a mobile deep link for a session token. The code can be redeemed exactly once.",
        tags: ["Authentication"],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: resolver(exchangeCodeSchema) },
          },
        },
        responses: {
          200: jsonResponse(
            "The session token.",
            sessionExchangeResponseSchema,
          ),
          400: errorResponses[400],
        },
      },
      handler: (deps) => async (c) => {
        const parsed = exchangeCodeSchema.safeParse(
          await c.req.json().catch(() => null),
        );
        if (!parsed.success) {
          return errorResponse(
            "INVALID_REQUEST",
            "The sign-in link is no longer valid.",
            400,
          );
        }

        const redeemed = await deps.exchangeService.redeem(parsed.data.code);

        return c.json({
          token: redeemed.token,
          expiresAt: redeemed.expiresAt,
        });
      },
    },

    /**
     * Start an OAuth login transaction.
     */
    {
      method: "get",
      path: "/oauth/:provider",
      spec: {
        operationId: "startOAuthLogin",
        summary: "Start a sign-in with Google or Facebook",
        description:
          "Redirects the user to the provider. The redirect destination is validated against the server side allowlist.",
        tags: ["Authentication"],
        parameters: [
          ...pathParameters(["provider"]),
          ...queryParameters(oauthStartQuerySchema),
        ],
        responses: {
          302: { description: "The user is redirected to the provider." },
          400: errorResponses[400],
          429: errorResponses[429],
        },
      },
      handler: (deps) => async (c) => {
        const provider = oauthProviderSchema.safeParse(c.req.param("provider"));
        if (!provider.success) {
          return errorResponse(
            "INVALID_REQUEST",
            "Unsupported sign-in provider.",
            400,
          );
        }
        if (!deps.oauthService.hasProvider(provider.data)) {
          return errorResponse(
            "INVALID_REQUEST",
            "Unsupported sign-in provider.",
            400,
          );
        }

        const query = oauthStartQuerySchema.safeParse({
          client: c.req.query("client") ?? undefined,
          redirect: c.req.query("redirect") ?? undefined,
        });
        if (!query.success) {
          return errorResponse(
            "INVALID_REQUEST",
            "The sign-in request is invalid.",
            400,
          );
        }

        const limited = await consumeRateLimit(
          deps.rateLimitContext,
          OAUTH_START_RULE,
          clientIp(c),
        );
        if (!limited.allowed) {
          return errorResponse(
            "RATE_LIMITED",
            "Too many sign-in attempts. Please try again later.",
            429,
          );
        }

        const client: AuthClient = oauthClientSchema.parse(query.data.client);
        const postAuthRedirect = resolveRedirect(
          query.data.redirect,
          client === "mobile"
            ? deps.config.mobileAllowedRedirects
            : deps.config.webAllowedRedirects,
          "",
        );

        const { authorizeUrl } = await deps.oauthService.start({
          provider: provider.data,
          client,
          postAuthRedirect,
        });

        return c.redirect(authorizeUrl, 302);
      },
    },

    /**
     * Complete an OAuth login transaction.
     */
    {
      method: "get",
      path: "/oauth/:provider/callback",
      spec: {
        operationId: "completeOAuthLogin",
        summary: "Complete a sign-in with Google or Facebook",
        description:
          "Called by the provider after the user authorized the sign-in. The web client is redirected back with a session cookie, the mobile client with a single use code.",
        tags: ["Authentication"],
        parameters: [
          ...pathParameters(["provider"]),
          ...queryParameters(oauthCallbackQuerySchema, { required: true }),
        ],
        responses: {
          302: { description: "The user is redirected back to the client." },
          400: errorResponses[400],
        },
      },
      handler: (deps) => async (c) => {
        const provider = oauthProviderSchema.safeParse(c.req.param("provider"));
        if (!provider.success) {
          return errorResponse(
            "INVALID_REQUEST",
            "Unsupported sign-in provider.",
            400,
          );
        }

        const query = oauthCallbackQuerySchema.safeParse({
          state: c.req.query("state"),
          code: c.req.query("code"),
        });
        if (!query.success) {
          return errorResponse(
            "OAUTH_STATE_INVALID",
            "The sign-in request is invalid or has expired.",
            400,
          );
        }

        const result = await deps.oauthService.callback({
          provider: provider.data,
          state: query.data.state,
          code: query.data.code,
        });

        if (result.client === "mobile") {
          const { code } = await deps.exchangeService.create(
            result.sessionId,
            result.userId,
            result.redirectUri,
          );
          const redirectUri = resolveRedirect(
            result.postAuthRedirect,
            deps.config.mobileAllowedRedirects,
            deps.config.mobileAllowedRedirects[0] ?? "",
          );
          const destination = new URL(redirectUri);
          destination.searchParams.set("code", code);
          return c.redirect(destination.toString(), 302);
        }

        const redirectUri = resolveRedirect(
          result.postAuthRedirect,
          deps.config.webAllowedRedirects,
          deps.config.webAllowedRedirects[0] ?? "/",
        );
        const destination = new URL(redirectUri, deps.config.apiBaseUrl);
        destination.searchParams.set("isNewUser", String(result.isNewUser));

        return new Response(null, {
          status: 302,
          headers: {
            location: destination.toString(),
            "set-cookie": cookieHeader(
              deps.config.sessionCookieName,
              result.sessionToken,
              {
                maxAgeSeconds: deps.config.sessionTtlMinutes * 60,
                secure: new URL(deps.config.apiBaseUrl).protocol === "https:",
              },
            ),
          },
        });
      },
    },

    /**
     * Return the current session.
     */
    {
      method: "get",
      path: "/session",
      spec: {
        operationId: "readSession",
        summary: "Read the current session",
        description:
          "Returns the signed in user and the session. A request without a valid session answers with `SESSION_INVALID`.",
        tags: ["Authentication"],
        security: SESSION_SECURITY,
        responses: {
          200: jsonResponse("The current session.", sessionResponseSchema),
          401: errorResponses[401],
          429: errorResponses[429],
        },
      },
      handler: (deps) => async (c) => {
        const limited = await consumeRateLimit(
          deps.rateLimitContext,
          SESSION_READ_RULE,
          clientIp(c),
        );
        if (!limited.allowed) {
          return errorResponse(
            "RATE_LIMITED",
            "Too many requests. Please try again shortly.",
            429,
          );
        }

        const token = readSessionToken(c, deps.config.sessionCookieName);
        if (!token) {
          return errorResponse(
            "SESSION_INVALID",
            "Authentication is required.",
            401,
          );
        }

        const { user, session } = await deps.sessions.validate(token);

        return c.json({
          user,
          session: { id: session.id, expiresAt: session.expiresAt },
        });
      },
    },

    /**
     * Return the identities of the signed-in user.
     */
    {
      method: "get",
      path: "/identities",
      spec: {
        operationId: "readIdentities",
        summary: "Read the linked sign-in methods",
        description:
          "Returns the sign-in methods linked to the account of the caller. The identifier of the provider never leaves the server: the clients only need to know which methods are linked.",
        tags: ["Authentication"],
        security: SESSION_SECURITY,
        responses: {
          200: jsonResponse(
            "The linked sign-in methods of the user.",
            authIdentitiesResponseSchema,
          ),
          401: errorResponses[401],
        },
      },
      handler: (deps) => async (c) => {
        const token = readSessionToken(c, deps.config.sessionCookieName);
        if (!token) {
          return errorResponse(
            "SESSION_INVALID",
            "Authentication is required.",
            401,
          );
        }

        const { user } = await deps.sessions.validate(token);
        const rows = await deps.repository.listIdentitiesByUser(user.id);

        return c.json({
          identities: rows.map((row) => ({
            provider: row.provider,
            email: row.email,
            emailVerified: row.emailVerified,
            createdAt: row.createdAt,
          })),
        });
      },
    },

    /**
     * Revoke the current session.
     */
    {
      method: "post",
      path: "/logout",
      spec: {
        operationId: "revokeSession",
        summary: "Sign out",
        description:
          "Revokes the current session and clears the session cookie.",
        tags: ["Authentication"],
        security: SESSION_SECURITY,
        responses: {
          204: { description: "The session is revoked." },
        },
      },
      handler: (deps) => async (c) => {
        const token = readSessionToken(c, deps.config.sessionCookieName);
        if (token) {
          await deps.sessions.revoke(token);
        }

        return new Response(null, {
          status: 204,
          headers: {
            "set-cookie": cookieHeader(deps.config.sessionCookieName, "", {
              maxAgeSeconds: 0,
              secure: new URL(deps.config.apiBaseUrl).protocol === "https:",
            }),
          },
        });
      },
    },
  ];

/**
 * Build the authentication routes.
 *
 * Routes stay thin: they extract the request, validate the input, call the
 * service layer and map the result onto a response.
 */
export function createAuthRoutes(options: AuthRoutesOptions) {
  const app = new Hono<AuthEnv>();

  // Domain errors are mapped onto the stable public error shape. Unexpected
  // failures are reported as an internal error without leaking details.
  app.onError((error) => toErrorResponse(error));

  const rateLimitContext: RateLimitContext = {
    repository: options.rateLimitRepository,
    secret: options.config.sessionSecret,
    now: options.now,
  };

  const dependencies: AuthRouteDependencies = {
    config: options.config,
    rateLimitContext,
    repository: options.repository,
    otpService: new OtpService({
      config: options.config,
      repository: options.repository,
      emailService: options.emailService,
      now: options.now,
    }),
    sessions: new SessionService({
      config: options.config,
      repository: options.repository,
      now: options.now,
    }),
    exchangeService: new ExchangeService({
      config: options.config,
      repository: options.repository,
      now: options.now,
    }),
    oauthService: new OAuthService({
      config: options.config,
      repository: options.repository,
      providers: options.providers,
      now: options.now,
    }),
  };

  registerRoutes(app, AUTH_ROUTES, dependencies);

  return app;
}

/**
 * Create the Cloudflare Email Service backed email service.
 */
export function createEmailService(
  binding: unknown,
  from: string | null,
): EmailService {
  if (!binding || !from) {
    // Email delivery is optional in local development; OTP requests then fail
    // loudly instead of silently succeeding without delivery.
    return {
      async sendOtp() {
        throw authErrors.internal("Email delivery is not configured.");
      },
    };
  }
  return createCloudflareEmailService(
    binding as Parameters<typeof createCloudflareEmailService>[0],
    from,
  );
}
