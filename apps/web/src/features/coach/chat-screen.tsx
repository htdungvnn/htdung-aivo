"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type { CoachChatMessage, CoachConversation } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";
import { FeaturePaywall } from "@/src/features/billing/feature-paywall";
import { usePaywall } from "@/src/features/billing/use-paywall";

import { Button, EmptyState, ErrorState, Panel } from "@aivo/ui";

import {
  askCoach,
  getConversation,
  listConversations,
  sortMessages,
} from "./chat-api";
import { CoachSampleChips } from "./chat-samples";

/**
 * The chat of the coach.
 *
 * The screen shows the conversations of the user and lets them continue one.
 * It never writes the answer: it sends the question and renders what the
 * server answers, so the web and the mobile app always show the same thing.
 *
 * The answer of the coach carries the numbers the deterministic engine
 * calculated. The screen never adds one of its own.
 */
type LoadState = "loading" | "ready" | "error";
type SendState = "idle" | "sending" | "error";

/**
 * The list of the conversations of the user.
 */
export function CoachChatScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [conversations, setConversations] = useState<CoachConversation[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void listConversations()
      .then((result) => {
        if (!active) {
          return;
        }
        setConversations(result);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }
        setLoadError(failureMessage(caught, "coach.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
            {t("coach.chat.title")}
          </h1>
          <p className="text-[1.0625rem] text-muted">
            {t("coach.chat.greeting")}
          </p>
        </div>

        <Link
          className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] bg-brand px-5 text-sm font-bold text-on-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          data-testid="coach-chat-new"
          href="/coach/chat/new"
        >
          {t("coach.chat.newConversation")}
        </Link>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-wide text-brand/70">
          {t("coach.chat.samples.title")}
        </h2>

        <CoachSampleChips />
      </section>

      <Panel title={t("coach.chat.history")}>
        {loadState === "loading" ? (
          <p className="text-sm text-muted">{t("common.loading")}</p>
        ) : null}

        {loadState === "error" ? (
          <ErrorState
            title={loadError ?? t("coach.loadFailed")}
            onRetry={load}
            retryLabel={t("common.tryAgain")}
          />
        ) : null}

        {loadState === "ready" && conversations.length === 0 ? (
          <EmptyState
            description={t("coach.chat.emptyHint")}
            title={t("coach.chat.empty")}
          />
        ) : null}

        {loadState === "ready" && conversations.length > 0 ? (
          <ul
            className="flex flex-col"
            data-testid="coach-chat-conversations"
          >
            {conversations.map((conversation) => (
              <li
                className="border-t border-line first:border-t-0"
                key={conversation.id}
              >
                <Link
                  className="flex flex-wrap items-baseline justify-between gap-3 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  data-testid="coach-chat-conversation"
                  href={`/coach/chat/${encodeURIComponent(conversation.id)}`}
                >
                  <span className="text-[1.0625rem] font-medium text-ink">
                    {conversation.title ?? t("coach.chat.newConversation")}
                  </span>
                  <span className="text-sm text-muted">
                    {t("coach.chat.messages", {
                      count: conversation.messageCount,
                    })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </Panel>
    </div>
  );
}

/**
 * One conversation of the coach.
 *
 * The screen reads the messages of the conversation and lets the user send a
 * new question. The answer is stored by the server, so a reload shows the
 * same conversation.
 */
export function CoachConversationScreen({
  conversationId,
}: {
  conversationId: string;
}) {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [messages, setMessages] = useState<CoachChatMessage[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [question, setQuestion] = useState("");
  const [sendState, setSendState] = useState<SendState>("idle");
  const [sendError, setSendError] = useState<string | null>(null);
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const {
    reason: paywallReason,
    read: readPaywall,
    dismiss: dismissPaywall,
  } = usePaywall();

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getConversation(conversationId)
      .then((result) => {
        if (!active) {
          return;
        }
        setMessages(sortMessages(result.messages));
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }
        setLoadError(failureMessage(caught, "coach.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [conversationId, failureMessage]);

  useEffect(() => load(), [load]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const send = useCallback(async () => {
    const trimmed = question.trim();

    if (!trimmed) {
      return;
    }

    setSendState("sending");
    setSendError(null);
    dismissPaywall();

    try {
      const result = await askCoach({
        message: trimmed,
        conversationId,
        locale,
      });

      setMessages((current) =>
        sortMessages([...current, result.question, result.reply]),
      );
      setAiUnavailable(result.aiUnavailable);
      setQuestion("");
      setSendState("idle");
    } catch (caught) {
      setSendState("error");
      // A plan without the coach, or a quota used up, is an upgrade prompt
      // and not an error. The question stays in the field.
      if (readPaywall(caught) !== null) {
        return;
      }
      setSendError(failureMessage(caught, "coach.chat.failed"));
    }
  }, [
    conversationId,
    failureMessage,
    locale,
    question,
    readPaywall,
    dismissPaywall,
  ]);

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("coach.chat.title")}
        </h1>
        <p className="text-[1.0625rem] text-muted">
          {t("coach.chat.greeting")}
        </p>
      </header>

      <Panel>
        {loadState === "loading" ? (
          <p className="text-sm text-muted">{t("common.loading")}</p>
        ) : null}

        {loadState === "error" ? (
          <ErrorState
            title={loadError ?? t("coach.loadFailed")}
            onRetry={load}
            retryLabel={t("common.tryAgain")}
          />
        ) : null}

        {loadState === "ready" && messages.length === 0 ? (
          <EmptyState
            description={t("coach.chat.emptyHint")}
            title={t("coach.chat.empty")}
          />
        ) : null}

        {loadState === "ready" && messages.length > 0 ? (
          <ul
            className="flex flex-col gap-5"
            data-testid="coach-chat-messages"
          >
            {messages.map((message) => (
              <li
                className="flex flex-col gap-1"
                data-testid={`coach-chat-message-${message.role}`}
                key={message.id}
              >
                <span className="text-xs font-semibold tracking-wide text-brand/70">
                  {message.role === "user"
                    ? t("coach.chat.you")
                    : t("coach.chat.coach")}
                </span>
                <p className="text-[1.0625rem] leading-relaxed text-ink">
                  {message.content}
                </p>
              </li>
            ))}
          </ul>
        ) : null}

        <div ref={bottomRef} />
      </Panel>

      {aiUnavailable ? (
        <p className="rounded-[var(--radius-card)] border border-line bg-mist px-5 py-4 text-sm text-muted">
          {t("coach.chat.aiUnavailable")}
        </p>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-wide text-brand/70">
          {t("coach.chat.samples.title")}
        </h2>

        <CoachSampleChips onSelect={setQuestion} />
      </section>

      <FeaturePaywall reason={paywallReason} testId="coach-chat-paywall" />

      {sendError ? (
        <p className="text-sm text-danger" data-testid="coach-chat-error">
          {sendError}
        </p>
      ) : null}

      <form
        className="flex items-end gap-3"
        data-testid="coach-chat-form"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <div className="flex flex-1 flex-col gap-2">
          <label
            className="text-sm font-semibold text-ink"
            htmlFor="coach-chat-question"
          >
            {t("coach.chat.placeholder")}
          </label>
          <textarea
            className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-3 text-[1.0625rem] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            data-testid="coach-chat-input"
            id="coach-chat-question"
            onChange={(event) => setQuestion(event.target.value)}
            rows={3}
            value={question}
          />
        </div>

        <Button
          data-testid="coach-chat-send"
          disabled={sendState === "sending" || question.trim().length === 0}
          type="submit"
        >
          {sendState === "sending"
            ? t("coach.chat.sending")
            : t("coach.chat.send")}
        </Button>
      </form>
    </div>
  );
}

/**
 * A new conversation of the coach.
 *
 * The conversation does not exist yet: the server creates it with the first
 * question. The screen therefore sends the question without a conversation
 * and then opens the conversation the server returned.
 */
export function CoachNewConversationScreen({
  initialQuestion,
}: {
  initialQuestion?: string;
}) {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();
  const router = useRouter();

  const [question, setQuestion] = useState(initialQuestion ?? "");
  const [sendState, setSendState] = useState<SendState>("idle");
  const [sendError, setSendError] = useState<string | null>(null);
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const {
    reason: paywallReason,
    read: readPaywall,
    dismiss: dismissPaywall,
  } = usePaywall();

  const send = useCallback(async () => {
    const trimmed = question.trim();

    if (!trimmed) {
      return;
    }

    setSendState("sending");
    setSendError(null);
    dismissPaywall();

    try {
      const result = await askCoach({ message: trimmed, locale });

      setAiUnavailable(result.aiUnavailable);
      router.replace(`/coach/chat/${encodeURIComponent(result.conversationId)}`);
    } catch (caught) {
      setSendState("error");
      if (readPaywall(caught) !== null) {
        return;
      }
      setSendError(failureMessage(caught, "coach.chat.failed"));
    }
  }, [failureMessage, locale, question, router, readPaywall, dismissPaywall]);

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("coach.chat.newConversation")}
        </h1>
        <p className="text-[1.0625rem] text-muted">
          {t("coach.chat.emptyHint")}
        </p>
      </header>

      {aiUnavailable ? (
        <p className="rounded-[var(--radius-card)] border border-line bg-mist px-5 py-4 text-sm text-muted">
          {t("coach.chat.aiUnavailable")}
        </p>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-wide text-brand/70">
          {t("coach.chat.samples.title")}
        </h2>

        <CoachSampleChips onSelect={setQuestion} />
      </section>

      <FeaturePaywall reason={paywallReason} testId="coach-chat-paywall" />

      {sendError ? (
        <p className="text-sm text-danger" data-testid="coach-chat-error">
          {sendError}
        </p>
      ) : null}

      <form
        className="flex items-end gap-3"
        data-testid="coach-chat-form"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <div className="flex flex-1 flex-col gap-2">
          <label
            className="text-sm font-semibold text-ink"
            htmlFor="coach-chat-question"
          >
            {t("coach.chat.placeholder")}
          </label>
          <textarea
            className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-3 text-[1.0625rem] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            data-testid="coach-chat-input"
            id="coach-chat-question"
            onChange={(event) => setQuestion(event.target.value)}
            rows={3}
            value={question}
          />
        </div>

        <Button
          data-testid="coach-chat-send"
          disabled={sendState === "sending" || question.trim().length === 0}
          type="submit"
        >
          {sendState === "sending"
            ? t("coach.chat.sending")
            : t("coach.chat.send")}
        </Button>
      </form>
    </div>
  );
}
