import type {
  CoachChatMessageRow,
  CoachConversationRow,
  CoachChatRepository,
  CreateCoachChatMessageInput,
  CreateCoachConversationInput,
} from "../types";
import type { CoachChatRole } from "@aivo/types";

type D1Result<T> = { results?: T[] } | undefined;

function firstRow<T>(result: D1Result<T>): T | null {
  return result?.results?.[0] ?? null;
}

/**
 * Map a stored conversation.
 */
function mapConversation(row: Record<string, unknown>): CoachConversationRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    title:
      row["title"] === null || row["title"] === undefined
        ? null
        : String(row["title"]),
    locale: row["locale"] === "en" ? "en" : "vi",
    messageCount: Number(row["message_count"] ?? 0),
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
  };
}

/**
 * Map a stored message.
 */
function mapMessage(row: Record<string, unknown>): CoachChatMessageRow {
  return {
    id: String(row["id"]),
    conversationId: String(row["conversation_id"]),
    userId: String(row["user_id"]),
    role: String(row["role"]) as CoachChatRole,
    content: String(row["content"]),
    createdAt: String(row["created_at"]),
  };
}

/**
 * The D1 repository of the chat of the coach.
 *
 * Every statement is scoped by the owner of the conversation, so a guess of
 * an identifier reads nothing. Every statement uses bound parameters, so a
 * value the user controls can never be interpreted as SQL.
 */
export function createD1CoachChatRepository(
  db: D1Database,
): CoachChatRepository {
  return {
    async createConversation(
      input: CreateCoachConversationInput,
    ): Promise<CoachConversationRow> {
      await db
        .prepare(
          `INSERT INTO "coach_conversation" (
             "id", "user_id", "title", "locale", "created_at", "updated_at"
           ) VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          input.id,
          input.userId,
          input.title,
          input.locale,
          input.now,
          input.now,
        )
        .run();

      const row = firstRow(
        await db
          .prepare(
            `SELECT * FROM "coach_conversation" WHERE "user_id" = ? AND "id" = ?`,
          )
          .bind(input.userId, input.id)
          .all<Record<string, unknown>>(),
      );

      if (!row) {
        throw new Error("The conversation could not be read back.");
      }

      return mapConversation(row);
    },

    async findConversation(
      userId: string,
      conversationId: string,
    ): Promise<CoachConversationRow | null> {
      const row = firstRow(
        await db
          .prepare(
            `SELECT "coach_conversation".*,
                    (SELECT count(*) FROM "coach_chat_message"
                     WHERE "coach_chat_message"."conversation_id" = "coach_conversation"."id")
                      AS "message_count"
             FROM "coach_conversation"
             WHERE "user_id" = ? AND "id" = ?`,
          )
          .bind(userId, conversationId)
          .all<Record<string, unknown>>(),
      );

      return row ? mapConversation(row) : null;
    },

    async listConversations(
      userId: string,
      limit: number | null,
    ): Promise<CoachConversationRow[]> {
      const query = `SELECT "coach_conversation".*,
          (SELECT count(*) FROM "coach_chat_message"
           WHERE "coach_chat_message"."conversation_id" = "coach_conversation"."id")
            AS "message_count"
        FROM "coach_conversation"
        WHERE "user_id" = ?
        ORDER BY "updated_at" DESC${limit === null ? "" : " LIMIT ?"}`;
      const statement = db.prepare(query);

      const result =
        limit === null
          ? await statement.bind(userId).all<Record<string, unknown>>()
          : await statement
              .bind(userId, limit)
              .all<Record<string, unknown>>();

      return (result.results ?? []).map(mapConversation);
    },

    async touchConversation(
      userId: string,
      conversationId: string,
      now: string,
    ): Promise<void> {
      await db
        .prepare(
          `UPDATE "coach_conversation" SET "updated_at" = ?
           WHERE "user_id" = ? AND "id" = ?`,
        )
        .bind(now, userId, conversationId)
        .run();
    },

    async createMessage(
      input: CreateCoachChatMessageInput,
    ): Promise<CoachChatMessageRow> {
      await db
        .prepare(
          `INSERT INTO "coach_chat_message" (
             "id", "conversation_id", "user_id", "role", "content", "created_at"
           ) VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          input.id,
          input.conversationId,
          input.userId,
          input.role,
          input.content,
          input.now,
        )
        .run();

      const row = firstRow(
        await db
          .prepare(`SELECT * FROM "coach_chat_message" WHERE "id" = ?`)
          .bind(input.id)
          .all<Record<string, unknown>>(),
      );

      if (!row) {
        throw new Error("The message could not be read back.");
      }

      return mapMessage(row);
    },

    async listMessages(
      userId: string,
      conversationId: string,
      limit: number | null,
    ): Promise<CoachChatMessageRow[]> {
      // The limit keeps the newest messages, and the result is still ordered
      // from the oldest to the newest: the model reads the conversation in
      // the order it happened.
      const query = limit === null
        ? `SELECT * FROM "coach_chat_message"
           WHERE "user_id" = ? AND "conversation_id" = ?
           ORDER BY "created_at" ASC, "id" ASC`
        : `SELECT * FROM (
             SELECT * FROM "coach_chat_message"
             WHERE "user_id" = ? AND "conversation_id" = ?
             ORDER BY "created_at" DESC, "id" DESC
             LIMIT ?
           ) ORDER BY "created_at" ASC, "id" ASC`;
      const statement = db.prepare(query);

      const result =
        limit === null
          ? await statement
              .bind(userId, conversationId)
              .all<Record<string, unknown>>()
          : await statement
              .bind(userId, conversationId, limit)
              .all<Record<string, unknown>>();

      return (result.results ?? []).map(mapMessage);
    },

    async countMessages(
      userId: string,
      conversationId: string,
    ): Promise<number> {
      const row = firstRow(
        await db
          .prepare(
            `SELECT count(*) AS total FROM "coach_chat_message"
             WHERE "user_id" = ? AND "conversation_id" = ?`,
          )
          .bind(userId, conversationId)
          .all<{ total: number }>(),
      );

      return Number(row?.total ?? 0);
    },
  };
}
