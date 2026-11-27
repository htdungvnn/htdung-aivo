/**
 * The builder of the seed of the switch of the AI.
 *
 * The switch stops every call to a model, for example when the spending of
 * the day went past the free allowance of Workers AI. The state of the switch
 * lives in D1, so a deployment never resets it.
 *
 * The table holds exactly one row and the row is created with the switch on.
 * The seed is `INSERT OR IGNORE`, so it never turns the switch off again: a
 * switch that an operator turned off stays off, and the row of the seed only
 * fills the table when it is still empty.
 */

import { insertStatement, seedHeader } from "./sql";

/**
 * The row of the switch of the AI.
 *
 * The day of the row is the epoch of the epoch, so the row carries no date
 * that could be mistaken for a change.
 */
export function aiControlRows(): Array<{
  id: number;
  enabled: number;
  reason: null;
  updatedAt: string;
}> {
  return [
    {
      id: 1,
      enabled: 1,
      reason: null,
      updatedAt: "1970-01-01T00:00:00.000Z",
    },
  ];
}

/**
 * Build the file of the seed of the switch of the AI.
 *
 * The file holds rows only: the table is created by the migration
 * `0015_aivo_ai_control.sql` of the API.
 *
 * @returns The whole content of the file.
 */
export function buildAiControlSeed(): string {
  const lines = seedHeader("The switch of the AI.", [
    "The switch stops every call to a model. The state of the switch lives in",
    "D1, so a deployment never resets it.",
    "",
    "The table holds exactly one row and the row is created with the switch",
    "on. The statement is `INSERT OR IGNORE`, so it never turns the switch off",
    "again: a switch that an operator turned off stays off, and the row of the",
    "seed only fills the table when it is still empty.",
  ]);

  lines.push("");

  const statement = insertStatement(
    "ai_control",
    ["id", "enabled", "reason", "updated_at"],
    aiControlRows().map((row) => [
      row.id,
      row.enabled,
      row.reason,
      row.updatedAt,
    ]),
  );

  lines.push(statement ?? "");
  lines.push("");

  return lines.join("\n");
}
