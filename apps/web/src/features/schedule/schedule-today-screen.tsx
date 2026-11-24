"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type {
  ExerciseId,
  ScheduleDayResponse,
  ScheduleItem,
  ScheduleSuggestion,
} from "@aivo/types";
import { formatNumber } from "@aivo/i18n";
import {
  scheduleItemAnchor,
  scheduleItemIdOfHref,
  SCHEDULE_UNDO_WINDOW_MS,
  snapshotOf,
  type ScheduleItemSnapshot,
  type ScheduleSkipReason,
} from "@aivo/schedule-content";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { ErrorState } from "@aivo/ui";

import {
  getScheduleToday,
  skipScheduleItem,
  swapScheduleExercise,
  swapScheduleMeal,
  updateScheduleItem,
} from "./api";
import {
  exerciseNameKey,
  itemActions,
  itemCaloriesBurned,
  itemExplanation,
  itemMealSuggestion,
  itemSession,
  itemState,
  itemStatusKey,
  itemTitleKey,
  itemTypeKey,
} from "./view-model";
import { SkipConfirmSheet, SkipReasonPicker } from "./components/skip-confirm-sheet";
import { UndoNotice } from "./components/undo-notice";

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
 * The state of a skip that is waiting for its confirmation.
 */
type PendingSkip = {
  item: ScheduleItem;
  reason: ScheduleSkipReason;
};

/**
 * A skip that was just done, and that can still be taken back.
 */
type UndoableSkip = {
  itemId: string;
  snapshot: ScheduleItemSnapshot;
};

export function ScheduleTodayScreen() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [day, setDay] = useState<ScheduleDayResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [skippingId, setSkippingId] = useState<string | null>(null);
  const [pendingSkip, setPendingSkip] = useState<PendingSkip | null>(null);
  const [undoable, setUndoable] = useState<UndoableSkip | null>(null);
  const [suggestion, setSuggestion] = useState<{
    itemId: string;
    suggestion: ScheduleSuggestion;
  } | null>(null);
  const [swapError, setSwapError] = useState<{
    itemId: string;
    message: string;
  } | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getScheduleToday({ explain: true })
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

  /**
   * Open the activity a deep link points at.
   *
   * A notification says "your workout starts in 20 minutes". The link it
   * carries opens the day on the activity itself, so the user lands on the
   * row they were told about.
   */
  useEffect(() => {
    if (loadState !== "ready") {
      return;
    }

    const itemId = scheduleItemIdOfHref(window.location.hash);

    if (!itemId) {
      return;
    }

    const target = document.getElementById(scheduleItemAnchor({ id: itemId } as ScheduleItem));

    target?.scrollIntoView({ block: "center" });
  }, [loadState, day]);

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

  const swap = async (item: ScheduleItem, exerciseId: ExerciseId) => {
    setPendingId(item.id);
    setSwapError(null);

    try {
      const result = await swapScheduleExercise(item.id, exerciseId);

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
    } catch (caught) {
      setSwapError({
        itemId: item.id,
        message: failureMessage(caught, "schedule.swap.failed"),
      });
    } finally {
      setPendingId(null);
    }
  };

  const swapMeal = async (item: ScheduleItem) => {
    setPendingId(item.id);
    setSwapError(null);

    try {
      const result = await swapScheduleMeal(item.id);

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
    } catch (caught) {
      setSwapError({
        itemId: item.id,
        message: failureMessage(caught, "schedule.meal.swapFailed"),
      });
    } finally {
      setPendingId(null);
    }
  };

  /**
   * The skip really runs.
   *
   * The snapshot of the activity is taken before the change, so the undo can
   * put the day back exactly as it was.
   */
  const runSkip = async (pending: PendingSkip) => {
    setPendingSkip(null);
    setPendingId(pending.item.id);

    try {
      const result = await skipScheduleItem(pending.item.id, pending.reason);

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

      setUndoable({
        itemId: pending.item.id,
        snapshot: snapshotOf(pending.item),
      });

      if (result.suggestion) {
        setSuggestion({
          itemId: result.item.id,
          suggestion: result.suggestion,
        });
      }
    } catch {
      // The activity keeps its state and the user can try again.
    } finally {
      setPendingId(null);
      setSkippingId(null);
    }
  };

  /**
   * Take the skip back.
   *
   * The activity goes back to the status it had, and the day is read again
   * because a recovery session may have been added to it.
   */
  const undoSkip = async () => {
    const undo = undoable;

    setUndoable(null);

    if (!undo) {
      return;
    }

    setPendingId(undo.itemId);

    try {
      await updateScheduleItem(undo.itemId, { status: undo.snapshot.status });

      load();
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
        <div className="max-w-md">
          <ErrorState
            headingLevel={1}
            title={t("schedule.loadFailed")}
            description={
              errorMessage && errorMessage !== t("schedule.loadFailed")
                ? errorMessage
                : undefined
            }
            onRetry={() => load()}
            retryLabel={t("common.tryAgain")}
          />
        </div>
      </div>
    );
  }

  // What is left is counted by the engine: a skipped or a missed activity is
  // never "left to do".
  const remaining = day.summary.remainingItems;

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

          {day.energy?.targetCalories != null && day.energy.remainingCalories != null ? (
            <p className="text-sm font-semibold text-ink" data-testid="schedule-energy">
              {t("schedule.energy.summary", {
                consumed: formatNumber(locale, day.energy.consumedCalories),
                target: formatNumber(locale, day.energy.targetCalories),
                remaining: formatNumber(locale, day.energy.remainingCalories),
              })}
            </p>
          ) : null}

          {day.summary.caloriesBurned !== null && day.summary.caloriesBurned > 0 ? (
            <p className="text-sm font-semibold text-ink">
              {t("schedule.today.caloriesBurned", {
                kcal: formatNumber(locale, day.summary.caloriesBurned),
              })}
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
                onSkip={(reason) =>
                  setPendingSkip({ item, reason })
                }
                onStartSkipping={() => setSkippingId(item.id)}
                onSwap={(exerciseId) => void swap(item, exerciseId)}
                onSwapMeal={() => void swapMeal(item)}
                skipping={skippingId === item.id}
                swapError={swapError?.itemId === item.id ? swapError.message : null}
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

      {/*
        The confirmation of a skip.

        The sheet appears only after the user gave a reason, and it says what
        the day will look like before the change happens.
      */}
      {pendingSkip ? (
        <SkipConfirmSheet
          item={pendingSkip.item}
          onCancel={() => setPendingSkip(null)}
          onConfirm={() => void runSkip(pendingSkip)}
          reason={pendingSkip.reason}
          replacesWorkout={
            pendingSkip.item.type === "WORKOUT" &&
            (pendingSkip.reason === "TIRED" || pendingSkip.reason === "SORE")
          }
        />
      ) : null}

      {/*
        The undo of a skip.

        The notice stays for ten seconds. After that the change is final.
      */}
      {undoable ? (
        <UndoNotice
          actionLabel={t("schedule.skip.undo")}
          durationMs={SCHEDULE_UNDO_WINDOW_MS}
          message={t("schedule.skip.submitted")}
          onAction={() => void undoSkip()}
          onExpire={() => setUndoable(null)}
        />
      ) : null}
    </div>
  );
}

/**
 * One activity of the day.
 *
 * The row is a timeline: the moment is the anchor on the left, the activity
 * fills the rest. A completed activity recedes instead of disappearing, so
 * the user sees the shape of the day they lived.
 *
 * The row carries three things and no more: the title, the status and the
 * actions. The reason why the activity sits where it sits is behind a "Why?"
 * button, so the day reads at a glance.
 */
function ScheduleRow({
  item,
  actions,
  busy,
  skipping,
  swapError,
  onComplete,
  onSkip,
  onStartSkipping,
  onSwap,
  onSwapMeal,
}: {
  item: ScheduleItem;
  actions: ReturnType<typeof itemActions>;
  busy: boolean;
  skipping: boolean;
  swapError: string | null;
  onComplete: () => void;
  onSkip: (reason: ScheduleSkipReason) => void;
  onStartSkipping: () => void;
  onSwap: (exerciseId: ExerciseId) => void;
  onSwapMeal: () => void;
}) {
  const { locale, t } = useLocale();
  const meal = itemMealSuggestion(item);

  const state = itemState(item);
  const titleKey = itemTitleKey(item);
  const explanation = itemExplanation(item);
  const session = itemSession(item);
  const calories = itemCaloriesBurned(item);
  const canSwap = item.status === "PLANNED";

  return (
    <li
      className="flex gap-5 border-t border-line py-6 first:border-t-0"
      data-testid={`schedule-item-${item.id}`}
      id={scheduleItemAnchor(item)}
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
        {/*
          The title of the activity and its status.

          The status is a chip, so the row carries one line and the day reads
          as a list of moments instead of a wall of text.
        */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-hidden="true"
            className={
              state === "done"
                ? "text-brand aivo-check-mark"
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
            {t(itemStatusKey(item.status))}
          </span>

          {item.isLocked ? (
            <span className="text-xs text-muted">{t("schedule.locked.badge")}</span>
          ) : null}
        </div>

        {/*
          The reason why the activity sits where it sits.

          The reason is behind a button, so the day reads at a glance and the
          user can still ask why.
        */}
        {explanation ? (
          <details className="group" data-testid={`schedule-why-${item.id}`}>
            <summary
              aria-label={t("schedule.action.whyLabel")}
              className="inline-flex min-h-9 cursor-pointer list-none items-center text-sm font-semibold text-brand hover:underline"
            >
              {t("schedule.action.why")}
            </summary>

            <p className="mt-1 text-sm leading-relaxed text-muted">
              {explanation.kind === "wording"
                ? explanation.text
                : t(explanation.key)}
            </p>
          </details>
        ) : null}

        {item.description ? (
          <p className="text-sm leading-relaxed text-muted">{item.description}</p>
        ) : null}

        {session ? (
          <div
            className="mt-2 rounded-[var(--radius-card)] bg-mist px-4 py-3"
            data-testid={`schedule-session-${item.id}`}
          >
            <h3 className="text-xs font-semibold tracking-wide text-brand/70">
              {t("schedule.session.title")}
            </h3>

            <ul className="mt-2 flex flex-col">
              {session.warmUpMinutes !== null ? (
                <li className="flex items-center justify-between gap-3 py-1.5 text-sm text-muted">
                  <span>{t("schedule.session.warmUp")}</span>
                  <span className="tabular-nums">
                    {t("schedule.session.minutes", { minutes: session.warmUpMinutes })}
                  </span>
                </li>
              ) : null}

              {session.exercises.map((block) => {
                const name = t(exerciseNameKey(block.exerciseId));

                return (
                  <li
                    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line/60 py-2 first:border-t-0"
                    key={block.exerciseId}
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="text-sm font-semibold text-ink">{name}</span>
                      <span className="text-xs text-muted tabular-nums">
                        {block.reps !== null
                          ? t("schedule.session.reps", { sets: block.sets, reps: block.reps })
                          : t("schedule.session.hold", {
                              sets: block.sets,
                              seconds: block.holdSeconds ?? 0,
                            })}
                        {" · "}
                        {t("schedule.session.minutes", { minutes: block.minutes })}
                      </span>
                    </div>

                    {canSwap ? (
                      <button
                        aria-label={t("schedule.action.swapExerciseLabel", { name })}
                        className="min-h-11 rounded-full border border-line px-3 text-xs font-semibold text-ink hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
                        disabled={busy}
                        onClick={() => onSwap(block.exerciseId)}
                        type="button"
                      >
                        {t("schedule.action.swapExercise")}
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            {swapError ? (
              <p className="mt-2 text-xs text-danger" role="alert">
                {swapError}
              </p>
            ) : null}
          </div>
        ) : null}

        {calories !== null && calories > 0 ? (
          <p className="text-xs text-muted">
            {t("schedule.session.calories", { kcal: formatNumber(locale, calories) })}
          </p>
        ) : null}

        {meal ? (
          <div
            className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] bg-mist px-4 py-3"
            data-testid={`schedule-meal-${item.id}`}
          >
            <div className="flex min-w-0 flex-col">
              <span className="text-sm font-semibold text-ink">
                {t("schedule.meal.suggestion", { name: meal.name })}
              </span>
              <span className="text-xs text-muted tabular-nums">
                {t("schedule.meal.nutrition", {
                  kcal: formatNumber(locale, meal.calories),
                  protein: formatNumber(locale, meal.protein),
                })}
              </span>
              {meal.isEstimate ? (
                <span className="text-xs text-muted">{t("schedule.meal.estimate")}</span>
              ) : null}
            </div>

            {canSwap ? (
              <button
                aria-label={t("schedule.action.swapMealLabel", { name: meal.name })}
                className="min-h-11 rounded-full border border-line px-3 text-xs font-semibold text-ink hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
                disabled={busy}
                onClick={onSwapMeal}
                type="button"
              >
                {t("schedule.action.swapMeal")}
              </button>
            ) : null}

            {swapError ? (
              <p className="w-full text-xs text-danger" role="alert">
                {swapError}
              </p>
            ) : null}
          </div>
        ) : null}

        {skipping ? (
          <SkipReasonPicker
            onPick={(reason) => onSkip(reason)}
          />
        ) : (
          <div className="mt-1 flex flex-wrap gap-2">
            {actions.canComplete ? (
              <button
                className="min-h-11 rounded-full bg-brand-surface px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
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
                className="min-h-11 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand/40 disabled:opacity-50"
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
