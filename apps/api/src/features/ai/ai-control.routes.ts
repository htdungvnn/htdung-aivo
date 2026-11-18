import { Hono } from "hono";
import type { Context, Next } from "hono";
import { z } from "zod";

import { errorResponse } from "../../middleware/error.middleware";
import { timingSafeEqual } from "../auth/crypto";
import type { AiGate } from "./ai-gate";

/**
 * The internal endpoints of the switch of the AI.
 *
 * They let an operator stop every call to a model, for example when the
 * dashboard of Cloudflare shows that the free allowance of Workers AI is
 * spent, and start it again later:
 *
 * ```text
 * GET  /internal/ai/status
 * POST /internal/ai/disable   { "reason": "FREE_QUOTA_EXCEEDED" }
 * POST /internal/ai/enable
 * ```
 *
 * The endpoints are not part of the public API: they are absent from the
 * OpenAPI document and carry no CORS header, because no browser calls them.
 * They are protected by the `AI_ADMIN_TOKEN` secret, sent as a bearer token.
 * A missing or wrong token gets the same 404 as an unknown path, so the
 * endpoints do not reveal that they exist. Without the secret they are off.
 */

/** The dependencies of the internal endpoints. */
export type AiControlRouteDependencies = {
  gate: AiGate;
  /** The secret of the operators, `null` when it is not configured. */
  adminToken: string | null;
};

/** The body of a change of the switch. */
const changeSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .regex(/^[\w .:-]+$/)
      .optional(),
  })
  .strict();

/** The shortest secret the endpoints accept. */
const MIN_TOKEN_LENGTH = 24;

export function createAiControlRoutes(deps: AiControlRouteDependencies) {
  const app = new Hono();

  app.use("*", async (c: Context, next: Next) => {
    if (!(await isOperator(c.req.header("authorization"), deps.adminToken))) {
      return c.notFound();
    }

    await next();
  });

  app.get("/status", async (c) => c.json(await deps.gate.state()));

  app.post("/disable", async (c) => {
    const body = await readChange(c);
    if (!body.ok) {
      return body.response;
    }

    const state = await deps.gate.setEnabled(false, body.reason);
    console.warn(JSON.stringify({ event: "ai_disabled", reason: body.reason }));

    return c.json(state);
  });

  app.post("/enable", async (c) => {
    const body = await readChange(c);
    if (!body.ok) {
      return body.response;
    }

    const state = await deps.gate.setEnabled(true, body.reason);
    console.warn(JSON.stringify({ event: "ai_enabled", reason: body.reason }));

    return c.json(state);
  });

  return app;
}

/**
 * Read the optional body of a change of the switch.
 */
async function readChange(
  c: Context,
): Promise<
  { ok: true; reason: string | null } | { ok: false; response: Response }
> {
  const raw = await c.req.text();

  let json: unknown = {};
  if (raw.trim().length > 0) {
    try {
      json = JSON.parse(raw);
    } catch {
      return { ok: false, response: invalid() };
    }
  }

  const parsed = changeSchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, response: invalid() };
  }

  return { ok: true, reason: parsed.data.reason ?? null };
}

function invalid(): Response {
  return errorResponse("INVALID_REQUEST", "The request is invalid.", 400);
}

/**
 * True when the header carries the secret of the operators.
 *
 * Both values are hashed before the comparison, so the comparison takes the
 * same time whatever the length of the token that was sent.
 */
async function isOperator(
  header: string | undefined,
  adminToken: string | null,
): Promise<boolean> {
  if (!adminToken || adminToken.length < MIN_TOKEN_LENGTH || !header) {
    return false;
  }

  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match?.[1]) {
    return false;
  }

  const [sent, expected] = await Promise.all([
    sha256(match[1]),
    sha256(adminToken),
  ]);

  return timingSafeEqual(sent, expected);
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );

  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
