"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type {
  ScheduleDay,
  ScheduleItem,
  ScheduleItemType,
  ScheduleWeekResponse,
} from "@aivo/types";
import { scheduleDayKey, scheduleDayShortKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { Button, ErrorState } from "@aivo/ui";

import {
  createScheduleItem,
  getScheduleWeek,
  moveScheduleItem,
} from "./api";
import { AddActivityForm, MoveActivityForm } from "./schedule-item-editor";
import { itemState, itemTitleKey } from "./view-model";

/**
 * The calendar of the schedule.
 *
 * The screen shows the seven days of the week the API built and lets the user
 * shape the week: add an activity of their own and move an activity to
 * another day.
 *
 * The server owns the plan. The screen never decides whether an activity
 * fits, never resolves a conflict by itself and never moves a pinned
 * activity: it asks, and it renders the answer.
 */
type LoadState = "loading" | "ready" | "error";

export function ScheduleCalendarScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [week, setWeek] = useState<ScheduleWeekResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [addingOn, setAddingOn] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getScheduleWeek()
      .then((result) => {
        if (!active) {
          return;
        }

        setWeek(result);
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

  const add = async (input: {
    date: string;
    type: ScheduleItemType;
    title: string;
    startTime: string;
    durationMinutes: number;
  }) => {
    setBusy(true);
    setActionError(null);

    try {
      await createScheduleItem(input);

      setAddingOn(null);
      setNotice(t("schedule.add.added"));

      await load();
    } catch (caught) {
      setActionError(failureMessage(caught, "schedule.add.failed"));
    } finally {
      setBusy(false);
    }
  };

  const move = async (itemId: string, input: { date: string; startTime: string }) => {
    setBusy(true);
    setActionError(null);

    try {
      await moveScheduleItem(itemId, input.date, input.startTime);

      setMovingId(null);
      setNotice(t("schedule.move.moved"));

      await load();
    } catch (caught) {
      setActionError(failureMessage(caught, "schedule.move.failed"));
    } finally {
      setBusy(false);
    }
  };

  if (loadState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("schedule.loading")}</p>
      </div>
    );
  }

  if (loadState === "error" || !week) {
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

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
              {t("schedule.calendar.title")}
            </h1>

            <div className="flex flex-wrap gap-3">
              <Link
                className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand/40"
                href="/plan/schedule/preferences"
              >
                {t("schedule.preferences.title")}
              </Link>

              <Link
                className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand/40"
                href="/plan/week"
              >
                {t("schedule.week.title")}
              </Link>
            </div>
          </div>

          <p className="text-[1.0625rem] text-muted">
            {t("schedule.week.range", { from: week.from, to: week.to })}
          </p>
        </header>

        {notice ? (
          <p className="text-sm text-brand" data-testid="schedule-calendar-notice">
            {notice}
          </p>
        ) : null}

        {actionError ? (
          <p className="text-sm text-danger" data-testid="schedule-calendar-error">
            {actionError}
          </p>
        ) : null}

        <div className="flex flex-col gap-4" data-testid="schedule-calendar-days">
          {week.days.map((day) => (
            <DayPanel
              busy={busy}
              day={day}
              key={day.date}
              movingId={movingId}
              onAdd={() => setAddingOn(day.date)}
              onCancelAdd={() => setAddingOn(null)}
              onCancelMove={() => setMovingId(null)}
              onMove={(itemId, input) => void move(itemId, input)}
              onStartMove={(itemId) => setMovingId(itemId)}
              onSubmitAdd={(input) => void add(input)}
              adding={addingOn === day.date}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * One day of the calendar.
 *
 * The day carries its activities and the two actions the user owns: add an
 * activity of their own and move an activity that is not pinned.
 */
function DayPanel({
  day,
  adding,
  busy,
  movingId,
  onAdd,
  onCancelAdd,
  onCancelMove,
  onMove,
  onStartMove,
  onSubmitAdd,
}: {
  day: ScheduleDay;
  adding: boolean;
  busy: boolean;
  movingId: string | null;
  onAdd: () => void;
  onCancelAdd: () => void;
  onCancelMove: () => void;
  onMove: (itemId: string, input: { date: string; startTime: string }) => void;
  onStartMove: (itemId: string) => void;
  onSubmitAdd: (input: {
    date: string;
    type: ScheduleItemType;
    title: string;
    startTime: string;
    durationMinutes: number;
  }) => void;
}) {
  const { t } = useLocale();

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-6"
      data-testid={`schedule-calendar-day-${day.date}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h2 className="text-lg font-bold text-ink">
            {t(scheduleDayKey(day.weekday))}
          </h2>

          <span className="text-xs font-semibold tracking-wide text-brand/70">
            {t(scheduleDayShortKey(day.weekday))}
          </span>

          <span className="text-xs text-muted tabular-nums">{day.date}</span>
        </div>

        <Button
          data-testid={`schedule-calendar-add-${day.date}`}
          onClick={onAdd}
          size="sm"
          variant="secondary"
        >
          {t("schedule.add.title")}
        </Button>
      </header>

      {adding ? (
        <div className="mt-5">
          <AddActivityForm
            busy={busy}
            date={day.date}
            onCancel={onCancelAdd}
            onSubmit={onSubmitAdd}
          />
        </div>
      ) : null}

      {day.items.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{t("schedule.today.empty")}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {day.items.map((item) => (
            <CalendarItem
              busy={busy}
              item={item}
              key={item.id}
              moving={movingId === item.id}
              onCancelMove={onCancelMove}
              onMove={onMove}
              onStartMove={onStartMove}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * One activity of the calendar.
 *
 * The activity shows its moment, its kind and its state. A pinned activity
 * never offers the move action: the server would refuse it anyway, so the
 * screen does not ask.
 */
function CalendarItem({
  item,
  moving,
  busy,
  onStartMove,
  onCancelMove,
  onMove,
}: {
  item: ScheduleItem;
  moving: boolean;
  busy: boolean;
  onStartMove: (itemId: string) => void;
  onCancelMove: () => void;
  onMove: (itemId: string, input: { date: string; startTime: string }) => void;
}) {
  const { t } = useLocale();

  const state = itemState(item);
  const titleKey = itemTitleKey(item);

  return (
    <li className="flex flex-col gap-2" data-testid={`schedule-calendar-item-${item.id}`}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="w-14 text-sm font-semibold text-ink tabular-nums">
          {item.startTime}
        </span>

        <span
          className={
            state === "done"
              ? "text-sm text-muted line-through"
              : state === "missed"
                ? "text-sm text-muted"
                : "text-sm font-medium text-ink"
          }
        >
          {titleKey ? t(titleKey) : item.title}
        </span>

        <span className="text-xs text-muted tabular-nums">
          {item.durationMinutes}′
        </span>

        {item.isLocked ? (
          <span className="text-xs text-muted">{t("schedule.locked.badge")}</span>
        ) : null}
      </div>

      {!item.isLocked && item.status !== "COMPLETED" ? (
        <div>
          {moving ? (
            <MoveActivityForm
              busy={busy}
              item={item}
              onCancel={onCancelMove}
              onSubmit={(input) => onMove(item.id, input)}
            />
          ) : (
            <button
              className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand/40"
              data-testid={`schedule-calendar-move-${item.id}`}
              onClick={() => onStartMove(item.id)}
              type="button"
            >
              {t("schedule.action.move")}
            </button>
          )}
        </div>
      ) : null}
    </li>
  );
}
