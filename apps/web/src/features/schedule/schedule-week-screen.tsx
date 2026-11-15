"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type { ScheduleDay, ScheduleWeekResponse } from "@aivo/types";
import { scheduleDayKey, scheduleDayShortKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { getScheduleWeek } from "./api";
import { itemState, itemTitleKey } from "./view-model";

/**
 * The schedule of the week.
 *
 * The screen shows the seven days of the week the API built, one column per
 * day. The week is the shape of the plan, so the screen stays dense: the
 * moments, the kinds of activity and the state of each of them.
 *
 * Every number comes from the server.
 */
type LoadState = "loading" | "ready" | "error";

export function ScheduleWeekScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [week, setWeek] = useState<ScheduleWeekResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  const workouts = week.days.reduce(
    (sum, day) =>
      sum + day.items.filter((item) => item.type === "WORKOUT").length,
    0,
  );
  const recovery = week.days.reduce(
    (sum, day) =>
      sum + day.items.filter((item) => item.type === "RECOVERY").length,
    0,
  );
  const totalItems = week.days.reduce(
    (sum, day) => sum + day.items.length,
    0,
  );

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
              {t("schedule.week.title")}
            </h1>

            <Link
              className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand/40"
              href="/plan/today"
            >
              {t("schedule.today.title")}
            </Link>
          </div>

          <p className="text-[1.0625rem] text-muted">
            {t("schedule.week.range", { from: week.from, to: week.to })}
          </p>
        </header>

        <section
          className="grid grid-cols-2 gap-4 sm:grid-cols-4"
          data-testid="schedule-week-summary"
        >
          <Summary
            label={t("schedule.week.summary.workouts")}
            value={String(workouts)}
          />
          <Summary
            label={t("schedule.week.summary.recovery")}
            value={String(recovery)}
          />
          <Summary
            label={t("schedule.week.summary.totalItems")}
            value={String(totalItems)}
          />
          <Summary
            label={t("schedule.week.summary.workouts")}
            value={`${week.days.reduce(
              (sum, day) =>
                sum + day.items.filter((item) => item.status === "COMPLETED").length,
              0,
            )}`}
          />
        </section>

        {week.conflicts.length > 0 ? (
          <section
            className="rounded-[var(--radius-panel)] border border-danger/40 bg-surface p-6"
            data-testid="schedule-week-conflicts"
          >
            <h2 className="text-sm font-semibold tracking-wide text-danger">
              {t("schedule.conflict.count", { count: week.conflicts.length })}
            </h2>
          </section>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="schedule-week-days">
          {week.days.map((day) => (
            <DayColumn day={day} key={day.date} />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * One value of the summary of the week.
 */
function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-mist px-4 py-3">
      <p className="text-xs tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold text-ink">{value}</p>
    </div>
  );
}

/**
 * One day of the week.
 *
 * The column carries the moments of the day. The moments are the structure
 * of the column, so they stay in the left column and the activity reads
 * beside them.
 */
function DayColumn({ day }: { day: ScheduleDay }) {
  const { t } = useLocale();

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-6"
      data-testid={`schedule-day-${day.date}`}
    >
      <header className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">
          {t(scheduleDayKey(day.weekday))}
        </h2>
        <span className="text-xs font-semibold tracking-wide text-brand/70">
          {t(scheduleDayShortKey(day.weekday))}
        </span>
      </header>

      <p className="mt-1 text-xs text-muted tabular-nums">{day.date}</p>

      {day.items.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{t("schedule.today.empty")}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {day.items.map((item) => {
            const state = itemState(item);
            const titleKey = itemTitleKey(item);

            return (
              <li className="flex gap-3" key={item.id}>
                <span className="w-11 shrink-0 text-sm font-semibold text-ink tabular-nums">
                  {item.startTime}
                </span>

                <span className="min-w-0 flex-1">
                  <span
                    className={
                      state === "done"
                        ? "block text-sm text-muted line-through"
                        : state === "missed"
                          ? "block text-sm text-muted"
                          : "block text-sm font-medium text-ink"
                    }
                  >
                    {titleKey ? t(titleKey) : item.title}
                  </span>

                  <span className="mt-0.5 block text-xs text-muted tabular-nums">
                    {item.durationMinutes}′
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
