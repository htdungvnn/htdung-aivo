import type { AuthProvider } from "@aivo/types";
import { Hono } from "hono";
import { exchangeCodeSchema, requestOtpSchema, verifyOtpSchema } from "@aivo/validation";

import type { AuthRepository, RateLimitRepository } from "../../db/types";
import { readSessionToken, type AuthVariables } from "../../middleware/auth.middleware";
import { errorResponse, toErrorResponse } from "../../middleware/error.middleware";
import { consumeRateLimit } from "../../middleware/rate-limit";
import type { AuthClient, AuthConfig } from "./auth.config";
import { authErrors } from "./auth.errors";
import {
  oauthCallbackQuerySchema,
  oauthClientSchema,
  oauthProviderSchema,
  oauthStartQuerySchema,
} from "./auth.schemas";
import { createCloudflareEmailService, type EmailService } from "./email.service";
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

/** Rate limit rules applied to the authentication endpoints. */
const OTP_REQUEST_RULE = { bucket: "otp-request", limit: 5, windowMs: 60_000 };
const OTP_REQUEST_IP_RULE = { bucket: "otp-request-ip", limit: 20, windowMs: 60_000 };
const OTP_VERIFY_RULE = { bucket: "otp-verify", limit: 10, windowMs: 60_000 };
const OAUTH_START_RULE = { bucket: "oauth-start", limit: 20, windowMs: 60_000 };
const SESSION_READ_RULE = { bucket: "session-read", limit: 120, windowMs: 60_000 };

function clientIp(c: { req: { header(name: string): string | undefined } }): string {
  return c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

function cookieHeader(name: string, value: string, options: { maxAgeSeconds: number; secure: boolean }): string {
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
 * Build the authentication routes.
 *
 * Routes stay thin: they extract the request, validate the input, call the
 * service layer and map the result onto a response.
 */
export function createAuthRoutes(options: AuthRoutesOptions) {
  const app = new Hono<{ Variables: AuthVariables }>();

  // Domain errors are mapped onto the stable public error shape. Unexpected
  // failures are reported as an internal error without leaking details.
  app.onError((error) => toErrorResponse(error));

  const rateLimitContext = {
    repository: options.rateLimitRepository,
    secret: options.config.sessionSecret,
    now: options.now,
  };

  const otpService = new OtpService({
    config: options.config,
    repository: options.repository,
    emailService: options.emailService,
    now: options.now,
  });

  const sessions = new SessionService({
    config: options.config,
    repository: options.repository,
    now: options.now,
  });

  const exchangeService = new ExchangeService({
    config: options.config,
    repository: options.repository,
    now: options.now,
  });

  const oauthService = new OAuthService({
    config: options.config,
    repository: options.repository,
    providers: options.providers,
    now: options.now,
  });

  /**
   * Request an OTP.
   *
   * The response is always generic so that account existence is never
   * revealed.
   */
  app.post("/email/otp/request", async (c) => {
    const parsed = requestOtpSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", "Please enter a valid email address.", 400);
    }
    const email = parsed.data.email;

    const byEmail = await consumeRateLimit(rateLimitContext, OTP_REQUEST_RULE, email);
    if (!byEmail.allowed) {
      return errorResponse(
        "RATE_LIMITED",
        "Too many codes requested. Please try again in a minute.",
        429,
      );
    }

    const byIp = await consumeRateLimit(rateLimitContext, OTP_REQUEST_IP_RULE, clientIp(c));
    if (!byIp.allowed) {
      return errorResponse(
        "RATE_LIMITED",
        "Too many codes requested. Please try again in a minute.",
        429,
      );
    }

    const cooldown = await otpService.resendCooldownRemaining(email);
    if (cooldown > 0) {
      return errorResponse(
        "RATE_LIMITED",
        `Please wait ${cooldown} seconds before requesting another code.`,
        429,
      );
    }

    await otpService.requestOtp(email);

    return c.json({ success: true });
  });

  /**
   * Verify an OTP and create a session.
   */
  app.post("/email/otp/verify", async (c) => {
    const parsed = verifyOtpSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", "The verification code is invalid.", 400);
    }

    const limited = await consumeRateLimit(
      rateLimitContext,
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

    const result = await otpService.verifyOtp(parsed.data.email, parsed.data.code);

    const body: {
      user: typeof result.user;
      isNewUser: boolean;
      session: { id: string; expiresAt: string };
      token?: string;
    } = {
      user: result.user,
      isNewUser: result.isNewUser,
      session: { id: result.session.id, expiresAt: result.session.expiresAt },
    };

    // Mobile clients cannot use an HttpOnly cookie, so they receive the token
    // in the response body and store it in the device secure storage.
    if (parsed.data.client === "mobile") {
      body.token = result.token;
    }

    return c.json(body, {
      headers: {
        "set-cookie": cookieHeader(options.config.sessionCookieName, result.token, {
          maxAgeSeconds: options.config.sessionTtlMinutes * 60,
          secure: new URL(options.config.apiBaseUrl).protocol === "https:",
        }),
      },
    });
  });

  /**
   * Exchange a one-time code for a session token (mobile deep link flow).
   */
  app.post("/session/exchange", async (c) => {
    const parsed = exchangeCodeSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return errorResponse("INVALID_REQUEST", "The sign-in link is no longer valid.", 400);
    }

    const redeemed = await exchangeService.redeem(parsed.data.code);

    return c.json({
      token: redeemed.token,
      expiresAt: redeemed.expiresAt,
    });
  });

  /**
   * Start an OAuth login transaction.
   */
  app.get("/oauth/:provider", async (c) => {
    const provider = oauthProviderSchema.safeParse(c.req.param("provider"));
    if (!provider.success) {
      return errorResponse("INVALID_REQUEST", "Unsupported sign-in provider.", 400);
    }
    if (!options.providers[provider.data]) {
      return errorResponse("INVALID_REQUEST", "Unsupported sign-in provider.", 400);
    }

    const query = oauthStartQuerySchema.safeParse({
      client: c.req.query("client") ?? undefined,
      redirect: c.req.query("redirect") ?? undefined,
    });
    if (!query.success) {
      return errorResponse("INVALID_REQUEST", "The sign-in request is invalid.", 400);
    }

    const limited = await consumeRateLimit(
      rateLimitContext,
      OAUTH_START_RULE,
      clientIp(c),
    );
    if (!limited.allowed) {
      return errorResponse("RATE_LIMITED", "Too many sign-in attempts. Please try again later.", 429);
    }

    const client: AuthClient = oauthClientSchema.parse(query.data.client);
    const postAuthRedirect = resolveRedirect(
      query.data.redirect,
      client === "mobile" ? options.config.mobileAllowedRedirects : options.config.webAllowedRedirects,
      "",
    );

    const { authorizeUrl } = await oauthService.start({
      provider: provider.data,
      client,
      postAuthRedirect,
    });

    return c.redirect(authorizeUrl, 302);
  });

  /**
   * Complete an OAuth login transaction.
   */
  app.get("/oauth/:provider/callback", async (c) => {
    const provider = oauthProviderSchema.safeParse(c.req.param("provider"));
    if (!provider.success) {
      return errorResponse("INVALID_REQUEST", "Unsupported sign-in provider.", 400);
    }

    const query = oauthCallbackQuerySchema.safeParse({
      state: c.req.query("state"),
      code: c.req.query("code"),
    });
    if (!query.success) {
      return errorResponse("OAUTH_STATE_INVALID", "The sign-in request is invalid or has expired.", 400);
    }

    const result = await oauthService.callback({
      provider: provider.data,
      state: query.data.state,
      code: query.data.code,
    });

    if (result.client === "mobile") {
      const { code } = await exchangeService.create(
        result.sessionId,
        result.userId,
        result.redirectUri,
      );
      const redirectUri = resolveRedirect(
        result.postAuthRedirect,
        options.config.mobileAllowedRedirects,
        options.config.mobileAllowedRedirects[0] ?? "",
      );
      const destination = new URL(redirectUri);
      destination.searchParams.set("code", code);
      return c.redirect(destination.toString(), 302);
    }

    const redirectUri = resolveRedirect(
      result.postAuthRedirect,
      options.config.webAllowedRedirects,
      options.config.webAllowedRedirects[0] ?? "/",
    );
    const destination = new URL(redirectUri, options.config.apiBaseUrl);
    destination.searchParams.set("isNewUser", String(result.isNewUser));

    return new Response(null, {
      status: 302,
      headers: {
        location: destination.toString(),
        "set-cookie": cookieHeader(options.config.sessionCookieName, result.sessionToken, {
          maxAgeSeconds: options.config.sessionTtlMinutes * 60,
          secure: new URL(options.config.apiBaseUrl).protocol === "https:",
        }),
      },
    });
  });

  /**
   * Return the current session.
   */
  app.get("/session", async (c) => {
    const limited = await consumeRateLimit(rateLimitContext, SESSION_READ_RULE, clientIp(c));
    if (!limited.allowed) {
      return errorResponse("RATE_LIMITED", "Too many requests. Please try again shortly.", 429);
    }

    const token = readSessionToken(c, options.config.sessionCookieName);
    if (!token) {
      return errorResponse("SESSION_INVALID", "Authentication is required.", 401);
    }

    const { user, session } = await sessions.validate(token);

    return c.json({
      user,
      session: { id: session.id, expiresAt: session.expiresAt },
    });
  });

  /**
   * Revoke the current session.
   */
  app.post("/logout", async (c) => {
    const token = readSessionToken(c, options.config.sessionCookieName);
    if (token) {
      await sessions.revoke(token);
    }

    return new Response(null, {
      status: 204,
      headers: {
        "set-cookie": cookieHeader(options.config.sessionCookieName, "", {
          maxAgeSeconds: 0,
          secure: new URL(options.config.apiBaseUrl).protocol === "https:",
        }),
      },
    });
  });

  return app;
}

/**
 * Create the Cloudflare Email Service backed email service.
 */
export function createEmailService(binding: unknown, from: string | null): EmailService {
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
