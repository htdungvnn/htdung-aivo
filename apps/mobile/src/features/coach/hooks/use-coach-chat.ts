import type { CoachChatMessage, CoachConversation } from "@aivo/types";
import { useCallback, useEffect, useRef, useState } from "react";

import type { PaywallReason } from "@aivo/billing-content";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { usePaywall } from "@/features/billing/hooks/use-paywall";
import { useFailureMessage } from "@/features/settings/use-failure-message";
import { useLocale } from "@/features/settings/locale-provider";

import {
  askCoach,
  getConversation,
  listConversations,
  sortMessages,
} from "../api";

/**
 * The state of the conversations of the coach.
 */
export type CoachConversationsState = {
  loadState: "loading" | "ready" | "error";
  conversations: CoachConversation[];
  errorMessage: string | null;
  refresh: () => void;
};

/**
 * The conversations of the user with the coach.
 *
 * The hook owns the loading, the error and the refresh. The screen only
 * renders what the hook provides.
 */
export function useCoachConversations(): CoachConversationsState {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [conversations, setConversations] = useState<CoachConversation[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();
      if (!token) {
        return;
      }

      try {
        const result = await listConversations(token);

        if (!active) {
          return;
        }
        setConversations(result);
        setLoadState("ready");
      } catch (caught) {
        if (!active) {
          return;
        }
        setErrorMessage(failureMessage(caught, "coach.loadFailed"));
        setLoadState("error");
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [getToken, nonce, failureMessage]);

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return { loadState, conversations, errorMessage, refresh };
}

/**
 * The state of one conversation of the coach.
 */
export type CoachConversationState = {
  loadState: "loading" | "ready" | "error";
  messages: CoachChatMessage[];
  errorMessage: string | null;
  isSending: boolean;
  aiUnavailable: boolean;
  sendError: string | null;
  /** The reason of the paywall, when the last question was refused by it. */
  paywallReason: PaywallReason | null;
  send: (message: string) => Promise<boolean>;
  refresh: () => void;
};

/**
 * One conversation of the coach.
 *
 * The hook owns the messages and the state of the question. The answer always
 * comes from the server, so the screen never writes one of its own.
 */
export function useCoachConversation(conversationId: string): CoachConversationState {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();
  const { locale } = useLocale();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [messages, setMessages] = useState<CoachChatMessage[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  // `read` is stable; the object of the hook is new on every render.
  const { reason: paywallReason, read: readPaywall } = usePaywall();
  /**
   * The guard of the double tap.
   *
   * The state of the question arrives on the next render, so two taps in the
   * same frame would both pass the check of the state and would send two
   * questions. The lock answers in the same frame, so the second tap is
   * refused.
   */
  const sending = useRef(false);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();
      if (!token) {
        return;
      }

      try {
        const result = await getConversation(token, conversationId);

        if (!active) {
          return;
        }
        setMessages(sortMessages(result.messages));
        setLoadState("ready");
      } catch (caught) {
        if (!active) {
          return;
        }
        setErrorMessage(failureMessage(caught, "coach.loadFailed"));
        setLoadState("error");
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [conversationId, getToken, nonce, failureMessage]);

  const send = useCallback(
    async (message: string) => {
      const trimmed = message.trim();

      if (!trimmed || sending.current) {
        return false;
      }

      const token = await getToken();
      if (!token) {
        return false;
      }

      sending.current = true;
      setIsSending(true);
      setSendError(null);

      try {
        const result = await askCoach(token, {
          message: trimmed,
          conversationId,
          locale,
        });

        setMessages((current) =>
          sortMessages([...current, result.question, result.reply]),
        );
        setAiUnavailable(result.aiUnavailable);
        return true;
      } catch (caught) {
        // A locked coach or an exhausted quota is a paywall, not an error.
        if (readPaywall(caught) === null) {
          setSendError(failureMessage(caught, "coach.chat.failed"));
        }
        return false;
      } finally {
        sending.current = false;
        setIsSending(false);
      }
    },
    [conversationId, failureMessage, getToken, locale, readPaywall],
  );

  const refresh = useCallback(() => {
    setNonce((current) => current + 1);
  }, []);

  return {
    loadState,
    messages,
    errorMessage,
    isSending,
    aiUnavailable,
    sendError,
    paywallReason,
    send,
    refresh,
  };
}
