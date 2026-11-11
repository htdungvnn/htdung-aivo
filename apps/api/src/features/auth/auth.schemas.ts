import { z } from "zod";

/** The OAuth providers that may be started. */
export const oauthProviderSchema = z.enum(["google", "facebook"]);

/** The client that starts the OAuth transaction. */
export const oauthClientSchema = z.enum(["web", "mobile"]);

/** Query parameters accepted by `GET /auth/oauth/:provider`. */
export const oauthStartQuerySchema = z.object({
  client: oauthClientSchema.default("web"),
  redirect: z.string().trim().optional(),
});

/** Query parameters accepted by `GET /auth/oauth/:provider/callback`. */
export const oauthCallbackQuerySchema = z.object({
  state: z.string().trim().min(1),
  code: z.string().trim().min(1),
});

/** Body accepted by `POST /auth/session/exchange`. */
export const exchangeCodeBodySchema = z.object({
  code: z.string().trim().min(1),
});
