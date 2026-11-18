import type { AiControlRepository, AiUsageRepository } from "../../db/types";

/**
 * The gate of the AI.
 *
 * The gate decides whether a model may be called at all. It closes for two
 * reasons:
 *
 * - `MANUAL`: an operator turned the AI off through the internal endpoint,
 *   for example because the dashboard of Cloudflare shows that the free
 *   allowance of the day is spent;
 * - `DAILY_BUDGET`: the cost recorded in `ai_usage` since the start of the
 *   current UTC day reached `AI_DAILY_BUDGET_USD`. The gate opens again by
 *   itself on the next day.
 *
 * A closed gate never breaks a feature: the router answers `AI_DISABLED` and
 * every feature keeps its deterministic fallback.
 */

/** Why the gate is closed. */
export type AiBlockReason = "MANUAL" | "DAILY_BUDGET";

/** The state of the gate, as the operators read it. */
export type AiGateState = {
  /** The position of the switch. */
  enabled: boolean;
  /** Why the switch was last changed. */
  reason: string | null;
  /** When the switch was last changed, `null` when it never was. */
  updatedAt: string | null;
  /** Why the gate is closed, `null` when it is open. */
  blockedBy: AiBlockReason | null;
  /** The cost recorded since the start of the current UTC day. */
  spentTodayUsd: number;
  /** The automatic daily limit, `null` when there is none. */
  dailyBudgetUsd: number | null;
};

/** The part of the gate the router depends on. */
export interface AiGateCheck {
  /** True when a model may be called. */
  allows(): Promise<boolean>;
}

/** The dependencies of the gate. */
export type AiGateDependencies = {
  controlRepository: AiControlRepository;
  usageRepository: AiUsageRepository;
  /** The automatic daily limit in US dollars, `null` for none. */
  dailyBudgetUsd: number | null;
  now: () => Date;
  /** How long a decision is reused, in milliseconds. Defaults to 30 s. */
  cacheTtlMs?: number;
};

const DEFAULT_CACHE_TTL_MS = 30_000;

/**
 * The decision of the isolate.
 *
 * A Worker builds a router per request, so the decision is kept at the level
 * of the module: an isolate reads the database at most once per window
 * instead of once per inference. A change made through the endpoint is
 * visible at once in its own isolate and after one window everywhere else.
 */
let cached: { allowed: boolean; expiresAt: number } | null = null;

/** Forget the cached decision. Used by the tests and by a change of switch. */
export function resetAiGateCache(): void {
  cached = null;
}

export class AiGate implements AiGateCheck {
  private readonly ttl: number;

  constructor(private readonly deps: AiGateDependencies) {
    this.ttl = deps.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
  }

  async allows(): Promise<boolean> {
    const now = this.deps.now().getTime();

    if (cached && cached.expiresAt > now) {
      return cached.allowed;
    }

    let allowed: boolean;

    try {
      allowed = (await this.state()).blockedBy === null;
    } catch (error) {
      // A gate that cannot read its state lets the models run: the switch
      // protects a budget, and an outage of D1 must not also take the AI
      // down. The failure is logged so it is not silent.
      console.warn(
        JSON.stringify({
          event: "ai_gate_unreadable",
          error: error instanceof Error ? error.message.slice(0, 200) : null,
        }),
      );
      allowed = true;
    }

    cached = { allowed, expiresAt: now + this.ttl };

    return allowed;
  }

  /** Read the state of the gate from the database, without the cache. */
  async state(): Promise<AiGateState> {
    const now = this.deps.now();
    const budget = this.deps.dailyBudgetUsd;

    const [control, spent] = await Promise.all([
      this.deps.controlRepository.findControl(),
      this.deps.usageRepository.sumCostBetween(
        startOfUtcDay(now),
        now.toISOString(),
      ),
    ]);

    const enabled = control?.enabled ?? true;
    const blockedBy: AiBlockReason | null = !enabled
      ? "MANUAL"
      : budget !== null && spent >= budget
        ? "DAILY_BUDGET"
        : null;

    return {
      enabled,
      reason: control?.reason ?? null,
      updatedAt: control && control.updatedAt !== EPOCH ? control.updatedAt : null,
      blockedBy,
      spentTodayUsd: roundUsd(spent),
      dailyBudgetUsd: budget,
    };
  }

  /** Turn the AI on or off, and apply it at once in this isolate. */
  async setEnabled(enabled: boolean, reason: string | null): Promise<AiGateState> {
    await this.deps.controlRepository.saveControl({
      enabled,
      reason,
      now: this.deps.now().toISOString(),
    });

    resetAiGateCache();

    return this.state();
  }
}

/** The date the migration writes before the switch is ever used. */
const EPOCH = "1970-01-01T00:00:00.000Z";

function startOfUtcDay(date: Date): string {
  return `${date.toISOString().slice(0, 10)}T00:00:00.000Z`;
}

function roundUsd(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}
