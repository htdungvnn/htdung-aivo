import type {
  AiUsageRepository,
  AiUsageRow,
  CreateAiUsageInput,
} from "../types";

type D1Result<T> = { results?: T[] } | undefined;

const USAGE_COLUMNS = `id, user_id, feature, task, model_tier, model, attempts,
  fallback_used, input_tokens, output_tokens, estimated_cost, actual_cost,
  latency_ms, success, failure_reason, prompt_version, created_at`;

/**
 * Map a row of the usage table onto the row of the domain.
 */
function mapUsage(row: Record<string, unknown>): AiUsageRow {
  return {
    id: String(row["id"]),
    userId: row["user_id"] === null ? null : String(row["user_id"]),
    feature: String(row["feature"]),
    task: String(row["task"]),
    modelTier: String(row["model_tier"]),
    model: String(row["model"]),
    attempts: Number(row["attempts"] ?? 1),
    fallbackUsed: Number(row["fallback_used"] ?? 0) === 1,
    inputTokens: Number(row["input_tokens"] ?? 0),
    outputTokens: Number(row["output_tokens"] ?? 0),
    estimatedCost: Number(row["estimated_cost"] ?? 0),
    actualCost:
      row["actual_cost"] === null ? null : Number(row["actual_cost"]),
    latencyMs: Number(row["latency_ms"] ?? 0),
    success: Number(row["success"] ?? 0) === 1,
    failureReason:
      row["failure_reason"] === null ? null : String(row["failure_reason"]),
    promptVersion:
      row["prompt_version"] === null ? null : String(row["prompt_version"]),
    createdAt: String(row["created_at"]),
  };
}

/**
 * Create the D1 backed AI usage repository.
 *
 * All statements use bound parameters; no user input is ever interpolated
 * into SQL.
 */
export function createD1AiUsageRepository(db: D1Database): AiUsageRepository {
  return {
    async createUsage(input: CreateAiUsageInput) {
      await db
        .prepare(
          `INSERT INTO ai_usage
             (id, user_id, feature, task, model_tier, model, attempts,
              fallback_used, input_tokens, output_tokens, estimated_cost,
              actual_cost, latency_ms, success, failure_reason, prompt_version,
              created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14,
                   ?15, ?16, ?17)`,
        )
        .bind(
          input.id,
          input.userId,
          input.feature,
          input.task,
          input.modelTier,
          input.model,
          input.attempts,
          input.fallbackUsed ? 1 : 0,
          input.inputTokens,
          input.outputTokens,
          input.estimatedCost,
          input.actualCost,
          input.latencyMs,
          input.success ? 1 : 0,
          input.failureReason,
          input.promptVersion,
          input.now,
        )
        .run();

      return {
        id: input.id,
        userId: input.userId,
        feature: input.feature,
        task: input.task,
        modelTier: input.modelTier,
        model: input.model,
        attempts: input.attempts,
        fallbackUsed: input.fallbackUsed,
        inputTokens: input.inputTokens,
        outputTokens: input.outputTokens,
        estimatedCost: input.estimatedCost,
        actualCost: input.actualCost,
        latencyMs: input.latencyMs,
        success: input.success,
        failureReason: input.failureReason,
        promptVersion: input.promptVersion,
        createdAt: input.now,
      };
    },

    async listUsage(userId: string, limit: number) {
      const result = await db
        .prepare(
          `SELECT ${USAGE_COLUMNS}
           FROM ai_usage
           WHERE user_id = ?1
           ORDER BY created_at DESC
           LIMIT ?2`,
        )
        .bind(userId, limit)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapUsage);
    },

    async listUsageByFeature(
      feature: string,
      from: string,
      to: string,
      limit: number,
    ) {
      const result = await db
        .prepare(
          `SELECT ${USAGE_COLUMNS}
           FROM ai_usage
           WHERE feature = ?1 AND created_at >= ?2 AND created_at <= ?3
           ORDER BY created_at DESC
           LIMIT ?4`,
        )
        .bind(feature, from, to, limit)
        .all<Record<string, unknown>>();

      return (result?.results ?? []).map(mapUsage);
    },

    async sumCostBetween(from: string, to: string) {
      const row = await db
        .prepare(
          `SELECT COALESCE(SUM(COALESCE(actual_cost, estimated_cost)), 0) AS cost
           FROM ai_usage
           WHERE created_at >= ?1 AND created_at <= ?2`,
        )
        .bind(from, to)
        .first<Record<string, unknown>>();

      const cost = Number(row?.["cost"] ?? 0);

      return Number.isFinite(cost) ? cost : 0;
    },
  };
}
