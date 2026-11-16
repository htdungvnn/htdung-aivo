import type {
  CoachChatMessage,
  CoachChatResponse,
  CoachConversation,
  CoachConversationListResponse,
  CoachConversationResponse,
} from "@aivo/types";

import { API_BASE_URL, ApiError, toApiError } from "@/src/lib/api";

/**
 * The chat client of the coach for the AIVO API.
 *
 * The web app never writes the answer of the coach: it sends the question and
 * renders what the server answers. The server owns the conversation, the
 * context of the answer and the decision that the coach may talk about.
 */

/** Map a failed response onto a typed error. */
async function toCoachChatError(response: Response): Promise<ApiError> {
  return toApiError(response, "COACH_INTERNAL_ERROR" as never);
}

/**
 * The conversations of the user.
 */
export async function listConversations(): Promise<CoachConversation[]> {
  const response = await fetch(`${API_BASE_URL}/coach/chat/conversations`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw await toCoachChatError(response);
  }

  const body = (await response.json()) as CoachConversationListResponse;

  return body.conversations;
}

/**
 * One conversation of the user, with its messages.
 */
export async function getConversation(
  conversationId: string,
): Promise<CoachConversationResponse> {
  const response = await fetch(
    `${API_BASE_URL}/coach/chat/conversations/${encodeURIComponent(conversationId)}`,
    { credentials: "include" },
  );

  if (!response.ok) {
    throw await toCoachChatError(response);
  }

  return (await response.json()) as CoachConversationResponse;
}

/**
 * Ask the coach a question.
 *
 * The conversation is absent when the user starts a new one, so the server
 * creates it and returns its identifier.
 */
export async function askCoach(input: {
  message: string;
  conversationId?: string;
  locale: "vi" | "en";
}): Promise<CoachChatResponse> {
  const response = await fetch(`${API_BASE_URL}/coach/chat`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      message: input.message,
      ...(input.conversationId ? { conversationId: input.conversationId } : {}),
      locale: input.locale,
    }),
  });

  if (!response.ok) {
    throw await toCoachChatError(response);
  }

  return (await response.json()) as CoachChatResponse;
}

/**
 * The messages of a conversation, oldest first.
 */
export function sortMessages(
  messages: readonly CoachChatMessage[],
): CoachChatMessage[] {
  return [...messages].sort((left, right) =>
    left.createdAt.localeCompare(right.createdAt),
  );
}
