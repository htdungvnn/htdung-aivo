-- The switch of the AI.
--
-- The switch stops every call to a model. The state of the switch lives in
-- D1, so a deployment never resets it.
--
-- The table holds exactly one row and the row is created with the switch
-- on. The statement is `INSERT OR IGNORE`, so it never turns the switch off
-- again: a switch that an operator turned off stays off, and the row of the
-- seed only fills the table when it is still empty.

INSERT OR IGNORE INTO "ai_control"
  ("id", "enabled", "reason", "updated_at")
VALUES
  (1, 1, null, '1970-01-01T00:00:00.000Z');
