import type {
  CoachChatMessage,
  CoachChatResponse,
  CoachConversation,
} from "@aivo/types";
import { resolveAiPromptBudget } from "@aivo/ai";
import { MAX_CHAT_HISTORY_MESSAGES } from "@aivo/validation";

import type {
  CoachChatRepository,
  CoachConversationRow,
} from "../../db/types";
import type { FeatureGuard } from "../billing/billing.guard";
import type {
  CoachChatAiProvider,
  CoachChatTurn,
} from "./chat.ai.provider";
import { chatHistory, CoachChatContextBuilder } from "./chat.context";
import { coachErrors } from "./coach.errors";

/** The number of the turns of a conversation the prompt carries. */
const CHAT_PROMPT_TURNS =
  resolveAiPromptBudget("COACH", "CHAT")?.maxHistoryTurns ?? 6;

/**
 * The dependencies of the chat service.
 */
export type CoachChatServiceDependencies = {
  repository: CoachChatRepository;
  /** The builder of the facts the coach may talk about. */
  contextBuilder: CoachChatContextBuilder;
  /** The provider of the answer. It may be unavailable. */
  aiProvider: CoachChatAiProvider | null;
  /** The moment the service considers to be now. */
  now: () => Date;
  /** The generator of the identifiers of the server. */
  generateId: () => string;
  /**
   * The guard of the paid features.
   *
   * An answer of the coach costs an inference, so it is metered. The guard
   * is optional so that the service stays usable without billing.
   */
  guard?: FeatureGuard | null;
};

/**
 * The service of the chat of the coach.
 *
 * The service owns the conversation: it stores the question, asks the model
 * for an answer and stores the answer. It never calculates a number itself:
 * the facts of the answer come from the context builder, which reads the
 * owning domains.
 *
 * The answer is always present. When the model is unavailable, the service
 * answers with the deterministic fallback of the coach, so a user is never
 * left without a reply.
 */
export class CoachChatService {
  private readonly repository: CoachChatRepository;
  private readonly contextBuilder: CoachChatContextBuilder;
  private readonly aiProvider: CoachChatAiProvider | null;
  private readonly now: () => Date;
  private readonly generateId: () => string;
  private readonly guard: FeatureGuard | null;

  constructor(dependencies: CoachChatServiceDependencies) {
    this.repository = dependencies.repository;
    this.contextBuilder = dependencies.contextBuilder;
    this.aiProvider = dependencies.aiProvider;
    this.now = dependencies.now;
    this.generateId = dependencies.generateId;
    this.guard = dependencies.guard ?? null;
  }

  /**
   * The conversations of the user, most recent first.
   */
  async listConversations(
    userId: string,
    limit: number | null,
  ): Promise<CoachConversation[]> {
    const rows = await this.repository.listConversations(userId, limit);

    return rows.map(toConversation);
  }

  /**
   * One conversation of the user, with its messages.
   */
  async getConversation(
    userId: string,
    conversationId: string,
  ): Promise<{ conversation: CoachConversation; messages: CoachChatMessage[] }> {
    const conversation = await this.repository.findConversation(
      userId,
      conversationId,
    );

    if (!conversation) {
      throw coachErrors.conversationNotFound();
    }

    const rows = await this.repository.listMessages(userId, conversationId, null);

    return {
      conversation: toConversation(conversation),
      messages: rows.map(toMessage),
    };
  }

  /**
   * Ask the coach a question.
   *
   * The question is stored before the model runs, so a conversation always
   * holds what the user wrote even when the answer fails.
   *
   * The quota of the plan is reserved before anything is written, so a
   * refused question leaves neither an empty conversation nor an orphan
   * message behind.
   */
  async ask(input: {
    userId: string;
    conversationId?: string | undefined;
    message: string;
    locale: "vi" | "en";
  }): Promise<CoachChatResponse> {
    // The quota is checked first: a refused request never writes anything.
    const reservation = this.guard
      ? await this.guard.reserve(input.userId, "AI_COACH")
      : null;

    let settled = false;

    try {
      const conversation = await this.resolveConversation(input);

      const question = await this.repository.createMessage({
        id: this.generateId(),
        conversationId: conversation.id,
        userId: input.userId,
        role: "user",
        content: input.message,
        now: this.now().toISOString(),
      });

      // Only the turns the prompt can carry are read, plus the question that
      // was just stored. The prompt layer keeps 6 turns, so reading 12 rows
      // paid for rows that never reached the model.
      const history = await this.repository.listMessages(
        input.userId,
        conversation.id,
        Math.min(MAX_CHAT_HISTORY_MESSAGES, CHAT_PROMPT_TURNS + 1),
      );

      const turns: CoachChatTurn[] = history
        .filter((message) => message.id !== question.id)
        .map((message) => ({ role: message.role, content: message.content }));

      const result = await this.answer(input, turns);

      // A model that answered nothing gives the unit back: a failed call
      // never costs the user. A question that reached the model costs one.
      if (result.consumed) {
        await reservation?.commit();
      } else {
        await reservation?.release();
      }

      settled = true;

      const reply = await this.repository.createMessage({
        id: this.generateId(),
        conversationId: conversation.id,
        userId: input.userId,
        role: "coach",
        content: result.answer,
        now: this.now().toISOString(),
      });

      await this.repository.touchConversation(
        input.userId,
        conversation.id,
        this.now().toISOString(),
      );

      return {
        conversationId: conversation.id,
        answer: result.answer,
        question: toMessage(question),
        reply: toMessage(reply),
        aiUnavailable: result.aiUnavailable,
      };
    } catch (error) {
      // The unit goes back when the request failed before it was settled, so
      // a failure never costs the user.
      if (!settled) {
        await reservation?.release();
      }

      // The guard refuses the request when the quota is exhausted. That is a
      // decision the client has to show, so it travels up.
      throw error;
    }
  }

  /**
   * The conversation the question belongs to.
   *
   * A conversation of another user is never found: the identifier of a
   * conversation is not a credential.
   */
  private async resolveConversation(input: {
    userId: string;
    conversationId?: string | undefined;
    locale: "vi" | "en";
  }): Promise<CoachConversationRow> {
    if (input.conversationId) {
      const existing = await this.repository.findConversation(
        input.userId,
        input.conversationId,
      );

      if (!existing) {
        throw coachErrors.conversationNotFound();
      }

      return existing;
    }

    return this.repository.createConversation({
      id: this.generateId(),
      userId: input.userId,
      title: null,
      locale: input.locale,
      now: this.now().toISOString(),
    });
  }

  /**
   * Ask the model for the answer.
   *
   * The quota of the feature is reserved by the caller before anything is
   * written, and released when the model fails, so a failing provider call
   * never costs the user a unit.
   *
   * The quota is consumed even when no model is reachable: the plan of the
   * user decides how many questions it may ask, whether the answer comes
   * from a model or from the deterministic fallback. A plan whose quota is
   * used up is refused, and the client shows the prompt of the upgrade.
   */
  private async answer(
    input: {
      userId: string;
      message: string;
      locale: "vi" | "en";
    },
    turns: CoachChatTurn[],
  ): Promise<{ answer: string; aiUnavailable: boolean; consumed: boolean }> {
    if (!this.aiProvider) {
      // The model is not reachable, but the question still counts: it is a
      // question of the user, and the plan is what limits it.
      return {
        answer: fallbackAnswer(input.locale),
        aiUnavailable: true,
        consumed: true,
      };
    }

    try {
      const context = await this.contextBuilder.build(
        input.userId,
        input.locale,
        input.message,
      );

      const answer = await this.aiProvider.answer({
        question: input.message,
        history: chatHistory(turns, CHAT_PROMPT_TURNS),
        context,
        userId: input.userId,
      });

      // A model that answered nothing gives the unit back: a failed call
      // never costs the user.
      if (!answer) {
        return {
          answer: fallbackAnswer(input.locale),
          aiUnavailable: true,
          consumed: false,
        };
      }

      return { answer: answer.content, aiUnavailable: false, consumed: true };
    } catch (error) {
      // The guard refuses the request when the quota is exhausted. That is a
      // decision the client has to show, so it travels up.
      throw error;
    }
  }
}

/**
 * Map a stored conversation to the contract of the clients.
 */
function toConversation(row: CoachConversationRow): CoachConversation {
  return {
    id: row.id,
    title: row.title,
    locale: row.locale,
    messageCount: row.messageCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Map a stored message to the contract of the clients.
 */
function toMessage(row: {
  id: string;
  conversationId: string;
  role: "user" | "coach";
  content: string;
  createdAt: string;
}): CoachChatMessage {
  return {
    id: row.id,
    conversationId: row.conversationId,
    role: row.role,
    content: row.content,
    createdAt: row.createdAt,
  };
}

/**
 * The answer of the coach when the model could not be reached.
 *
 * The fallback is written by the server, so it is never empty and it never
 * shows the raw message of a failure.
 */
function fallbackAnswer(locale: "vi" | "en"): string {
  return locale === "vi"
    ? "Mình chưa kịp trả lời ngay. Bạn thử gửi lại câu hỏi nhé."
    : "I could not answer just now. Try sending your question again.";
}
