import { createAiModelRegistry } from "@aivo/ai";
import type { AiModelDefinition, AiModelRegistry } from "@aivo/ai";

import { DEFAULT_AI_MODELS } from "./ai-models.config";

/**
 * The configuration of the AI routing.
 *
 * The registry is built from the bindings of the Worker, so a model can be
 * replaced, disabled or reordered without touching a single feature and
 * without a change of the business logic.
 */

/** The configuration of the AI routing. */
export type AiConfig = {
  /** The registry of the models. */
  registry: AiModelRegistry;
  /**
   * The identifier of the AI Gateway, when the deployment uses one.
   *
   * The gateway adds the logging, the caching and the rate limiting of the
   * requests. It is optional: a deployment without a gateway still works.
   */
  gatewayId: string | null;
  /** The largest number of attempts of one request. */
  maxAttempts: number;
  /**
   * The longest wait of one model call, in milliseconds.
   *
   * A call that takes longer is abandoned, so a stuck model never holds the
   * request of a user.
   */
  timeoutMs: number;
  /**
   * The longest duration of a whole request, every attempt included, in
   * milliseconds. Once it has passed, the ladder stops.
   */
  deadlineMs: number;
  /**
   * The automatic daily limit of the spending, in US dollars, `null` when
   * there is none.
   *
   * The default is the free allowance of Workers AI: 10,000 neurons a day at
   * 0.011 US dollar per 1,000 neurons. The recorded costs are estimates, so
   * the limit is a guard, not an invoice.
   */
  dailyBudgetUsd: number | null;
  /** The secret of the internal endpoints of the switch, `null` when unset. */
  adminToken: string | null;
};

/** The free allowance of Workers AI, in US dollars a day. */
export const WORKERS_AI_FREE_DAILY_USD = 0.11;

/**
 * The models that the bindings may override.
 *
 * A binding of the form `AI_MODEL_<TIER>_<POSITION>` replaces the model of
 * that position of that tier. The position starts at one.
 */
const OVERRIDE_PATTERN = /^AI_MODEL_([A-Z_]+)_(\d+)$/;

/**
 * Read the AI configuration from the Worker environment.
 *
 * The environment is unknown, so every read is defensive: a missing variable
 * falls back to the default instead of breaking the Worker.
 */
export function resolveAiConfig(
  env: Record<string, unknown>,
): AiConfig {
  const vars = env as Record<string, string | undefined>;

  const models = applyOverrides(DEFAULT_AI_MODELS, vars);

  return {
    registry: createAiModelRegistry({ models }),
    gatewayId: readText(vars["AI_GATEWAY_ID"]),
    maxAttempts: readNumber(vars["AI_MAX_ATTEMPTS"], 3, 1, 3),
    timeoutMs: readNumber(vars["AI_TIMEOUT_MS"], 8_000, 1_000, 30_000),
    deadlineMs: readNumber(vars["AI_DEADLINE_MS"], 20_000, 1_000, 60_000),
    dailyBudgetUsd: readBudget(vars["AI_DAILY_BUDGET_USD"]),
    adminToken: readText(vars["AI_ADMIN_TOKEN"]),
  };
}

/**
 * Read the daily budget.
 *
 * `0` turns the automatic limit off; a missing or invalid value falls back
 * to the free allowance, so a typo never removes the guard.
 */
function readBudget(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") {
    return WORKERS_AI_FREE_DAILY_USD;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return WORKERS_AI_FREE_DAILY_USD;
  }

  return parsed === 0 ? null : parsed;
}

/**
 * Apply the overrides of the bindings to the default models.
 *
 * An override that names an unknown tier or an unknown position is ignored:
 * a typo in a binding never removes a model from the registry.
 */
export function applyOverrides(
  models: AiModelDefinition[],
  vars: Record<string, string | undefined>,
): AiModelDefinition[] {
  const overrides = new Map<string, string>();

  for (const [name, value] of Object.entries(vars)) {
    const match = OVERRIDE_PATTERN.exec(name);

    if (!match?.[1] || !match[2] || !value) {
      continue;
    }

    overrides.set(`${match[1]}:${match[2]}`, value);
  }

  if (overrides.size === 0) {
    return models.map((model) => ({ ...model }));
  }

  const counters = new Map<string, number>();

  return models.map((model) => {
    const position = (counters.get(model.tier) ?? 0) + 1;
    counters.set(model.tier, position);

    const override = overrides.get(`${model.tier}:${position}`);

    if (!override) {
      return { ...model };
    }

    return { ...model, id: override };
  });
}

/**
 * Read a text of the environment.
 */
function readText(value: string | undefined): string | null {
  return value && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Read a number of the environment, inside a range.
 */
function readNumber(
  value: string | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < minimum || parsed > maximum) {
    return fallback;
  }

  return Math.floor(parsed);
}