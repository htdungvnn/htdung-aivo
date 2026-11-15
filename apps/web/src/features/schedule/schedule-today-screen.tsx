"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type {
  ScheduleDayResponse,
  ScheduleItem,
  ScheduleSuggestion,
} from "@aivo/types";
import { scheduleSkipReasonKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import {
  getScheduleToday,
  skipScheduleItem,
  updateScheduleItem,
} from "./api";
import {
  itemActions,
  itemExplanation,
  itemState,
  itemStatusKey,
  itemTitleKey,
  itemTypeKey,
} from "./view-model";

/**
 * The schedule of the day.
 *
 * The screen shows the plan the API built: the activities of the day, the
 * reason why each of them sits where it sits and the actions the user owns.
 *
 * Every number comes from the server. The screen never places an activity,
 * never decides whether an activity is missed and never rewrites the plan.
 */
type LoadState = "loading" | "ready" | "error";

/**
 * The reason of a skip, offered to the user.
 */
const SKIP_REASONS = [
  "BUSY",
  "TIRED",
  "SORE",
  "UNMOTIVATED",
  "OTHER",
] as const;

export function ScheduleTodayScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [day, setDay] = useState<ScheduleDayResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [skippingId, setSkippingId] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{
    itemId: string;
    suggestion: ScheduleSuggestion;
  } | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getScheduleToday()
      .then((result) => {
        if (!active) {
          return;
        }

        setDay(result);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setErrorMessage(failureMessage(caught, "schedule.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  const complete = async (item: ScheduleItem) => {
    setPendingId(item.id);

    try {
      const result = await updateScheduleItem(item.id, { status: "COMPLETED" });

      setDay((current) =>
        current
          ? {
              ...current,
              items: current.items.map((candidate) =>
                candidate.id === result.item.id ? result.item : candidate,
              ),
            }
          : current,
      );
    } catch {
      // The activity keeps its state and the user can try again: a failed
      // click never shows a banner.
    } finally {
      setPendingId(null);
    }
  };

  const skip = async (
    item: ScheduleItem,
    reason: (typeof SKIP_REASONS)[number] | undefined,
  ) => {
    setPendingId(item.id);

    try {
      const result = await skipScheduleItem(item.id, reason);

      setDay((current) =>
        current
          ? {
              ...current,
              items: current.items.map((candidate) =>
                candidate.id === result.item.id ? result.item : candidate,
              ),
            }
          : current,
      );

      setSkippingId(null);

      if (result.suggestion) {
        setSuggestion({ itemId: result.item.id, suggestion: result.suggestion });
      }
    } catch {
      // The activity keeps its state and the user can try again.
    } finally {
      setPendingId(null);
    }
  };

  if (loadState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("schedule.loading")}</p>
      </div>
    );
  }

  if (loadState === "error" || !day) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold text-ink">
            {t("schedule.loadFailed")}
          </h1>
          {errorMessage !== t("schedule.loadFailed") ? (
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
              {errorMessage}
            </p>
          ) : null}
          <button
            className="mt-8 rounded-full bg-brand-surface px-7 py-4 text-base font-semibold text-white"
            onClick={() => load()}
            type="button"
          >
            {t("common.tryAgain")}
          </button>
        </div>
      </div>
    );
  }

  const remaining = Math.max(
    0,
    day.summary.totalItems - day.summary.completedItems,
  );

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
              {t("schedule.today.title")}
            </h1>

            <Link
              className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand/40"
              href="/plan/week"
            >
              {t("schedule.week.title")}
            </Link>
          </div>

          <p className="text-[1.0625rem] text-muted">
            {t("schedule.today.summary", {
              completed: day.summary.completedItems,
              total: day.summary.totalItems,
            })}
          </p>

          {day.summary.missedItems > 0 ? (
            <p className="text-sm text-muted">
              {t("schedule.today.missed", { count: day.summary.missedItems })}
            </p>
          ) : null}
        </header>

        {day.conflicts.length > 0 ? (
          <section
            className="rounded-[var(--radius-panel)] border border-danger/40 bg-surface p-6"
            data-testid="schedule-conflicts"
          >
            <h2 className="text-sm font-semibold tracking-wide text-danger">
              {t("schedule.conflict.title")}
            </h2>

            <ul className="mt-3 flex flex-col gap-2">
              {day.conflicts.map((conflict) => (
                <li className="text-[1.0625rem] text-ink" key={`${conflict.firstItemId}-${conflict.secondItemId}`}>
                  {t("schedule.conflict.description", {
                    start: conflict.startTime,
                    end: conflict.endTime,
                  })}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {day.items.length === 0 ? (
          <section
            className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
            data-testid="schedule-empty"
          >
            <h2 className="text-xl font-bold text-ink">
              {t("schedule.empty.title")}
            </h2>
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
              {t("schedule.empty.hint")}
            </p>
          </section>
        ) : (
          <ol className="flex flex-col" data-testid="schedule-today-list">
            {day.items.map((item) => (
              <ScheduleRow
                actions={itemActions(item)}
                busy={pendingId === item.id}
                item={item}
                key={item.id}
                onComplete={() => void complete(item)}
                onSkip={(reason) => void skip(item, reason)}
                onStartSkipping={() => setSkippingId(item.id)}
                skipping={skippingId === item.id}
              />
            ))}
          </ol>
        )}

        {suggestion ? (
          <section
            className="rounded-[var(--radius-panel)] border border-line bg-mist p-6"
            data-testid="schedule-suggestion"
          >
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {t("schedule.suggestion.title")}
            </h2>

            <p className="mt-3 text-[1.0625rem] leading-relaxed text-ink">
              {t("schedule.suggestion.description", {
                start: suggestion.suggestion.startTime,
                end: suggestion.suggestion.endTime,
              })}
            </p>

            <button
              className="mt-4 rounded-full bg-brand-surface px-5 py-3 text-sm font-semibold text-white"
              onClick={() => setSuggestion(null)}
              type="button"
            >
              {t("schedule.action.keepOriginal")}
            </button>
          </section>
        ) : null}

        {remaining > 0 ? (
          <p className="text-sm text-muted">
            {t("schedule.today.remaining", { count: remaining })}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/**
 * One activity of the day.
 *
 * The row is a timeline: the moment is the anchor on the left, the activity
 * fills the rest. A completed activity recedes instead of disappearing, so
 * the user sees the shape of the day they lived.
 */
function ScheduleRow({
  item,
  actions,
  busy,
  skipping,
  onComplete,
  onSkip,
  onStartSkipping,
}: {
  item: ScheduleItem;
  actions: ReturnType<typeof itemActions>;
  busy: boolean;
  skipping: boolean;
  onComplete: () => void;
  onSkip: (reason: (typeof SKIP_REASONS)[number] | undefined) => void;
  onStartSkipping: () => void;
}) {
  const { t } = useLocale();

  const state = itemState(item);
  const titleKey = itemTitleKey(item);
  const explanation = itemExplanation(item);

  return (
    <li
      className="flex gap-5 border-t border-line py-6 first:border-t-0"
      data-testid={`schedule-item-${item.id}`}
    >
      <div className="flex w-16 shrink-0 flex-col gap-1">
        <span className="text-lg font-bold tracking-[-0.02em] text-ink tabular-nums">
          {item.startTime}
        </span>
        <span className="text-xs text-muted tabular-nums">
          {item.durationMinutes}′
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-hidden="true"
            className={
              state === "done"
                ? "text-brand"
                : state === "missed"
                  ? "text-danger"
                  : "text-muted/50"
            }
          >
            {state === "done" ? "✓" : state === "missed" ? "–" : "○"}
          </span>

          <span
            className={
              state === "done"
                ? "text-[1.0625rem] text-muted line-through"
                : state === "missed"
                  ? "text-[1.0625rem] text-muted"
                  : "text-[1.0625rem] font-semibold text-ink"
            }
          >
            {titleKey ? t(titleKey) : item.title}
          </span>

          <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-medium text-muted">
            {t(itemTypeKey(item.type))}
          </span>

          {item.isLocked ? (
            <span className="text-xs text-muted">{t("schedule.locked.badge")}</span>
          ) : null}
        </div>

        <p className="text-sm text-muted">
          {t(itemStatusKey(item.status))}
        </p>

        {explanation ? (
          <p className="text-sm leading-relaxed text-muted">
            {explanation.kind === "wording"
              ? explanation.text
              : t(explanation.key)}
          </p>
        ) : null}

        {item.description ? (
          <p className="text-sm leading-relaxed text-muted">{item.description}</p>
        ) : null}

        {skipping ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {SKIP_REASONS.map((reason) => (
              <button
                className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand/40"
                data-testid={`schedule-skip-${reason}`}
                key={reason}
                onClick={() => onSkip(reason)}
                type="button"
              >
                {t(scheduleSkipReasonKey(reason))}
              </button>
            ))}
            <button
              className="rounded-full px-3 py-1.5 text-xs font-semibold text-muted"
              onClick={() => onSkip(undefined)}
              type="button"
            >
              {t("schedule.action.keepOriginal")}
            </button>
          </div>
        ) : (
          <div className="mt-1 flex flex-wrap gap-2">
            {actions.canComplete ? (
              <button
                className="rounded-full bg-brand-surface px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                data-testid={`schedule-complete-${item.id}`}
                disabled={busy}
                onClick={onComplete}
                type="button"
              >
                {t("schedule.action.complete")}
              </button>
            ) : null}

            {actions.canSkip ? (
              <button
                className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand/40 disabled:opacity-50"
                data-testid={`schedule-skip-${item.id}`}
                disabled={busy}
                onClick={onStartSkipping}
                type="button"
              >
                {t("schedule.action.skip")}
              </button>
            ) : null}
          </div>
        )}
      </div>
    </li>
  );
}
