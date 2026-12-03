import type {
  BodyState,
  CoachRecommendation,
  ExerciseId,
  WorkoutSessionSummary,
} from "@aivo/types";

import type {
  BodyStateRow,
  CoachRecommendationRow,
  CoachRepository,
  CreateBodyStateInput,
  CreateCoachRecommendationInput,
  CreateWorkoutSessionInput,
  WorkoutExerciseRow,
  WorkoutSessionRow,
} from "../types";

import { firstRow, parseJsonObject, rowsOf } from "./shared";

/**
 * Parse the stored summary of a session.
 *
 * A corrupted summary must not crash the request: the counts fall back to
 * zero, and the record stays usable.
 */
function parseSummary(value: unknown): WorkoutSessionSummary {
  const record = parseJsonObject(value);

  return {
    totalReps: Number(record["totalReps"] ?? 0),
    validReps: Number(record["validReps"] ?? 0),
    durationSeconds: Number(record["durationSeconds"] ?? 0),
    completionRate: Number(record["completionRate"] ?? 0),
    exerciseCount: Number(record["exerciseCount"] ?? 0),
  };
}

/**
 * Parse the stored body state.
 *
 * The state is stored as the JSON of the shared contract, so the client and
 * the server always read the same shape.
 */
function parseBodyState(value: unknown): BodyState {
  const record = parseJsonObject(value);

  return record as unknown as BodyState;
}

/**
 * Parse the stored form issues of an exercise.
 *
 * The issues are stored as a JSON array. A corrupted payload must not crash
 * the request: the issues fall back to an empty list.
 */
function parseFormIssues(value: unknown): { ruleId: string; count: number }[] {
  try {
    const parsed = JSON.parse(String(value ?? "[]")) as unknown;

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(
        (issue): issue is Record<string, unknown> =>
          typeof issue === "object" && issue !== null,
      )
      .map((issue) => ({
        ruleId: String(issue["ruleId"] ?? ""),
        count: Number(issue["count"] ?? 0),
      }))
      .filter((issue) => issue.ruleId.length > 0);
  } catch {
    return [];
  }
}

function mapSession(row: Record<string, unknown>): WorkoutSessionRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    sessionId: String(row["session_id"]),
    startedAt: String(row["started_at"]),
    completedAt: String(row["completed_at"]),
    durationSeconds: Number(row["duration_seconds"] ?? 0),
    perceivedExertion:
      row["perceived_exertion"] === null ||
      row["perceived_exertion"] === undefined
        ? null
        : Number(row["perceived_exertion"]),
    processingMode: String(row["processing_mode"] ?? "unknown"),
    devicePlatform: String(row["device_platform"] ?? "unknown"),
    summary: parseSummary(row["summary"]),
    createdAt: String(row["created_at"]),
  };
}

function mapExercise(row: Record<string, unknown>): WorkoutExerciseRow {
  return {
    id: String(row["id"]),
    sessionId: String(row["session_id"]),
    exerciseId: String(row["exercise_id"]) as ExerciseId,
    sets: Number(row["sets"] ?? 0),
    targetReps:
      row["target_reps"] === null || row["target_reps"] === undefined
        ? null
        : Number(row["target_reps"]),
    detectedReps: Number(row["detected_reps"] ?? 0),
    validReps: Number(row["valid_reps"] ?? 0),
    averageRepDurationMs:
      row["average_rep_duration_ms"] === null ||
      row["average_rep_duration_ms"] === undefined
        ? null
        : Number(row["average_rep_duration_ms"]),
    minimumAngle:
      row["minimum_angle"] === null || row["minimum_angle"] === undefined
        ? null
        : Number(row["minimum_angle"]),
    maximumAngle:
      row["maximum_angle"] === null || row["maximum_angle"] === undefined
        ? null
        : Number(row["maximum_angle"]),
    formIssues: parseFormIssues(row["form_issues"]),
  };
}

function mapBodyState(row: Record<string, unknown>): BodyStateRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    sessionId: String(row["session_id"]),
    state: parseBodyState(row["state"]),
    confidence: Number(row["confidence"] ?? 0),
    createdAt: String(row["created_at"]),
  };
}

function mapRecommendation(
  row: Record<string, unknown>,
): CoachRecommendationRow {
  const payload = row["payload"];
  const copy = row["copy"];

  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    sessionId: String(row["session_id"]),
    type: String(row["type"]) as CoachRecommendation["type"],
    title: String(row["title"]),
    reason: String(row["reason"]),
    copy:
      copy === null || copy === undefined ? null : String(copy),
    payload:
      payload === null || payload === undefined
        ? null
        : (parseJsonObject(payload) as Record<string, unknown>),
    createdAt: String(row["created_at"]),
  };
}

/**
 * The D1 repository of the coach domain.
 *
 * Every statement uses bound parameters, so a value the user controls can
 * never be interpreted as SQL.
 */
export function createD1CoachRepository(db: D1Database): CoachRepository {
  return {
    async createSession(
      input: CreateWorkoutSessionInput,
    ): Promise<WorkoutSessionRow> {
      await db
        .prepare(
          `INSERT INTO "coach_workout_session" (
             "id", "user_id", "session_id", "started_at", "completed_at",
             "duration_seconds", "perceived_exertion", "processing_mode",
             "device_platform", "summary", "created_at"
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          input.id,
          input.userId,
          input.sessionId,
          input.startedAt,
          input.completedAt,
          input.durationSeconds,
          input.perceivedExertion,
          input.processingMode,
          input.devicePlatform,
          JSON.stringify(input.summary),
          input.now,
        )
        .run();

      // The exercises are written in one batch: a session carries several of
      // them, and one round trip to the database per exercise would make the
      // completion of a workout wait for each insert separately.
      await db.batch(
        input.exercises.map((exercise) =>
          db
            .prepare(
              `INSERT INTO "coach_workout_exercise" (
                 "id", "session_id", "exercise_id", "sets", "target_reps",
                 "detected_reps", "valid_reps", "average_rep_duration_ms",
                 "minimum_angle", "maximum_angle", "form_issues"
               ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            )
            .bind(
              exercise.id,
              input.id,
              exercise.exerciseId,
              exercise.sets,
              exercise.targetReps,
              exercise.detectedReps,
              exercise.validReps,
              exercise.averageRepDurationMs,
              exercise.minimumAngle,
              exercise.maximumAngle,
              JSON.stringify(exercise.formIssues),
            ),
        ),
      );

      const created = await this.findSessionById(input.userId, input.sessionId);

      if (!created) {
        throw new Error("The workout session could not be read back.");
      }

      return created;
    },

    async findSessionById(
      userId: string,
      sessionId: string,
    ): Promise<WorkoutSessionRow | null> {
      const row = firstRow(
        await db
          .prepare(
            `SELECT * FROM "coach_workout_session"
             WHERE "user_id" = ? AND "session_id" = ?`,
          )
          .bind(userId, sessionId)
          .all<Record<string, unknown>>(),
      );

      return row ? mapSession(row) : null;
    },

    async listSessions(
      userId: string,
      from: string | null,
      to: string | null,
    ): Promise<WorkoutSessionRow[]> {
      const conditions = [`"user_id" = ?`];
      const bindings: string[] = [userId];

      if (from) {
        conditions.push(`"completed_at" >= ?`);
        bindings.push(from);
      }

      if (to) {
        conditions.push(`"completed_at" <= ?`);
        bindings.push(to);
      }

      const result = await db
        .prepare(
          `SELECT * FROM "coach_workout_session"
           WHERE ${conditions.join(" AND ")}
           ORDER BY "completed_at" DESC`,
        )
        .bind(...bindings)
        .all<Record<string, unknown>>();

      return rowsOf(result).map(mapSession);
    },

    async findLatestSession(userId: string): Promise<WorkoutSessionRow | null> {
      const row = firstRow(
        await db
          .prepare(
            `SELECT * FROM "coach_workout_session"
             WHERE "user_id" = ? ORDER BY "completed_at" DESC LIMIT 1`,
          )
          .bind(userId)
          .all<Record<string, unknown>>(),
      );

      return row ? mapSession(row) : null;
    },

    async findOldestSession(userId: string): Promise<WorkoutSessionRow | null> {
      const row = firstRow(
        await db
          .prepare(
            `SELECT * FROM "coach_workout_session"
             WHERE "user_id" = ? ORDER BY "completed_at" ASC LIMIT 1`,
          )
          .bind(userId)
          .all<Record<string, unknown>>(),
      );

      return row ? mapSession(row) : null;
    },

    async listSessionExercises(
      sessionId: string,
    ): Promise<WorkoutExerciseRow[]> {
      const result = await db
        .prepare(
          `SELECT * FROM "coach_workout_exercise"
           WHERE "session_id" = ? ORDER BY "exercise_id"`,
        )
        .bind(sessionId)
        .all<Record<string, unknown>>();

      return rowsOf(result).map(mapExercise);
    },

    async listExercisesForSessions(
      sessionIds: string[],
    ): Promise<WorkoutExerciseRow[]> {
      if (sessionIds.length === 0) {
        return [];
      }

      // The identifiers are bound one by one; only the placeholders are
      // generated. D1 accepts up to 100 bound parameters, and a window of the
      // report holds far fewer sessions, so the list is chunked defensively.
      const rows: WorkoutExerciseRow[] = [];

      for (let start = 0; start < sessionIds.length; start += 90) {
        const chunk = sessionIds.slice(start, start + 90);
        const placeholders = chunk.map(() => "?").join(", ");
        const result = await db
          .prepare(
            `SELECT * FROM "coach_workout_exercise"
             WHERE "session_id" IN (${placeholders})
             ORDER BY "session_id", "exercise_id"`,
          )
          .bind(...chunk)
          .all<Record<string, unknown>>();

        rows.push(...rowsOf(result).map(mapExercise));
      }

      return rows;
    },

    async deleteSessionExercises(sessionId: string): Promise<void> {
      await db
        .prepare(`DELETE FROM "coach_workout_exercise" WHERE "session_id" = ?`)
        .bind(sessionId)
        .run();
    },

    async saveBodyState(input: CreateBodyStateInput): Promise<BodyStateRow> {
      await db
        .prepare(
          `INSERT INTO "coach_body_state" (
             "id", "user_id", "session_id", "state", "confidence", "created_at"
           ) VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT ("session_id") DO UPDATE SET
             "state" = excluded."state",
             "confidence" = excluded."confidence"`,
        )
        .bind(
          input.id,
          input.userId,
          input.sessionId,
          JSON.stringify(input.state),
          input.confidence,
          input.now,
        )
        .run();

      const row = firstRow(
        await db
          .prepare(
            `SELECT * FROM "coach_body_state"
             WHERE "user_id" = ? AND "session_id" = ?`,
          )
          .bind(input.userId, input.sessionId)
          .all<Record<string, unknown>>(),
      );

      if (!row) {
        throw new Error("The body state could not be read back.");
      }

      return mapBodyState(row);
    },

    async findLatestBodyState(userId: string): Promise<BodyStateRow | null> {
      const row = firstRow(
        await db
          .prepare(
            `SELECT * FROM "coach_body_state"
             WHERE "user_id" = ? ORDER BY "created_at" DESC LIMIT 1`,
          )
          .bind(userId)
          .all<Record<string, unknown>>(),
      );

      return row ? mapBodyState(row) : null;
    },

    async createRecommendation(
      input: CreateCoachRecommendationInput,
    ): Promise<CoachRecommendationRow> {
      await db
        .prepare(
          `INSERT INTO "coach_recommendation" (
             "id", "user_id", "session_id", "type", "title", "reason",
             "copy", "payload", "created_at"
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          input.id,
          input.userId,
          input.sessionId,
          input.type,
          input.title,
          input.reason,
          input.copy,
          input.payload === null ? null : JSON.stringify(input.payload),
          input.now,
        )
        .run();

      const row = firstRow(
        await db
          .prepare(`SELECT * FROM "coach_recommendation" WHERE "id" = ?`)
          .bind(input.id)
          .all<Record<string, unknown>>(),
      );

      if (!row) {
        throw new Error("The recommendation could not be read back.");
      }

      return mapRecommendation(row);
    },

    async listRecommendations(
      userId: string,
      sessionId: string,
    ): Promise<CoachRecommendationRow[]> {
      const result = await db
        .prepare(
          `SELECT * FROM "coach_recommendation"
           WHERE "user_id" = ? AND "session_id" = ?
           ORDER BY "created_at" ASC`,
        )
        .bind(userId, sessionId)
        .all<Record<string, unknown>>();

      return rowsOf(result).map(mapRecommendation);
    },

    async findLatestRecommendation(
      userId: string,
    ): Promise<CoachRecommendationRow | null> {
      const row = firstRow(
        await db
          .prepare(
            `SELECT * FROM "coach_recommendation"
             WHERE "user_id" = ? ORDER BY "created_at" DESC LIMIT 1`,
          )
          .bind(userId)
          .all<Record<string, unknown>>(),
      );

      return row ? mapRecommendation(row) : null;
    },
  };
}
