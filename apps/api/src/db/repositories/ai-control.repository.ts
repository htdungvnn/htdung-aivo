import type { AiControlRepository, AiControlRow } from "../types";

/**
 * Create the D1 backed repository of the switch of the AI.
 *
 * All statements use bound parameters; no input is ever interpolated into
 * SQL.
 */
export function createD1AiControlRepository(
  db: D1Database,
): AiControlRepository {
  return {
    async findControl() {
      const row = await db
        .prepare(
          `SELECT enabled, reason, updated_at
           FROM ai_control
           WHERE id = 1`,
        )
        .first<Record<string, unknown>>();

      if (!row) {
        return null;
      }

      return {
        enabled: Number(row["enabled"] ?? 1) === 1,
        reason: row["reason"] === null ? null : String(row["reason"]),
        updatedAt: String(row["updated_at"]),
      };
    },

    async saveControl(input): Promise<AiControlRow> {
      await db
        .prepare(
          `INSERT INTO ai_control (id, enabled, reason, updated_at)
           VALUES (1, ?1, ?2, ?3)
           ON CONFLICT (id) DO UPDATE SET
             enabled = excluded.enabled,
             reason = excluded.reason,
             updated_at = excluded.updated_at`,
        )
        .bind(input.enabled ? 1 : 0, input.reason, input.now)
        .run();

      return {
        enabled: input.enabled,
        reason: input.reason,
        updatedAt: input.now,
      };
    },
  };
}
