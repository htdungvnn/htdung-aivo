"use client";

import { useCallback, useEffect, useState } from "react";

import type { StreakCalendarResponse, StreakDay } from "@aivo/types";
import { formatNumber, streakDayStateKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { shareLink } from "@aivo/navigation";
import { ErrorState, Panel } from "@aivo/ui";

import { getStreak, getStreakCalendar } from "./api";

type ShareState = "idle" | "copied" | "failed";

/**
 * Share the streak with a friend.
 *
 * The message holds the length of the streak and a link to the public page
 * of AIVO, nothing else: no weight, no calorie and no other health value
 * leaves the app. The browser share sheet is used when there is one; the
 * message is copied otherwise.
 */
function ShareStreakButton({ days }: { days: number }) {
  const { t } = useLocale();
  const [state, setState] = useState<ShareState>("idle");

  const share = async () => {
    const text = t("missions.shareMessage", {
      days,
      url: shareLink("streak"),
    });

    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text });
        setState("idle");
        return;
      }

      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch (caught) {
      // Closing the share sheet is a choice of the user, not a failure.
      if (caught instanceof DOMException && caught.name === "AbortError") {
        return;
      }
      setState("failed");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        className="min-h-11 rounded-full bg-brand-surface px-5 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        data-testid="streak-share"
        onClick={() => void share()}
        type="button"
      >
        {t("missions.share")}
      </button>

      <p
        className={`text-sm ${state === "failed" ? "text-danger" : "text-muted"}`}
        role="status"
      >
        {state === "copied"
          ? t("missions.shareCopied")
          : state === "failed"
            ? t("missions.shareFailed")
            : ""}
      </p>
    </div>
  );
}

/**
 * The streak of the user.
 *
 * The screen answers one question: how long did the user keep the promise.
 * The calendar shows every day of the month and its state, and the summary
 * shows the streak, the freezes and the level.
 *
 * Every number comes from the server. The screen never awards the streak and
 * never decides whether a day counts.
 */
type LoadState = "loading" | "ready" | "error";

export function StreakScreen() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [calendar, setCalendar] = useState<StreakCalendarResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void Promise.all([getStreakCalendar(), getStreak()])
      .then(([calendarResult, streakResult]) => {
        if (!active) {
          return;
        }

        setCalendar({
          ...calendarResult,
          streak: streakResult,
        });
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setErrorMessage(failureMessage(caught, "missions.loadFailed"));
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
        <p className="text-sm text-muted">{t("missions.loading")}</p>
      </div>
    );
  }

  if (loadState === "error" || !calendar) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md">
          <ErrorState
            headingLevel={1}
            title={errorMessage ?? t("missions.loadFailed")}
            onRetry={() => load()}
            retryLabel={t("common.tryAgain")}
          />
        </div>
      </div>
    );
  }

  const { streak } = calendar;

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("missions.streak.title")}
        </h1>

        <p className="flex items-baseline gap-2" data-testid="streak-current">
          <span className="text-5xl font-extrabold tracking-[-0.04em] text-ink tabular-nums">
            {formatNumber(locale, streak.streak.currentStreak)}
          </span>
          <span className="text-[1.0625rem] text-muted">
            {t("missions.streak.unit")}
          </span>
        </p>

        <p className="text-[1.0625rem] text-muted">
          {t("missions.streak.days", { days: streak.streak.longestStreak })}
        </p>

        {streak.streak.currentStreak > 0 ? (
          <ShareStreakButton days={streak.streak.currentStreak} />
        ) : null}
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Metric
          label={t("missions.calendar.title")}
          value={`${streak.streak.totalSuccessfulDays}`}
        />
        <Metric
          label={t("missions.freeze.available", {
            count: streak.streak.streakFreezeCount,
          })}
          value={`${streak.streak.streakFreezeCount}`}
        />
        <Metric
          label={t("missions.level", {
            level: streak.level.level,
            title: t(`missions.level.${streak.level.title}`),
          })}
          value={`${streak.level.lifetimeXp}`}
        />
      </div>

      {streak.nextMilestone ? (
        <p className="text-sm text-muted" data-testid="streak-milestone">
          {t("missions.milestone", { days: streak.nextMilestone.days })}
        </p>
      ) : null}

      <Panel title={t("missions.calendar.title")}>
        {calendar.days.length === 0 ? (
          <p className="text-[1.0625rem] leading-relaxed text-muted">
            {t("missions.empty")}
          </p>
        ) : (
          <ul
            className="grid grid-cols-7 gap-2"
            data-testid="streak-calendar"
          >
            {calendar.days.map((day) => (
              <CalendarDay day={day} key={day.date} />
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

/**
 * One number of the summary of the streak.
 */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-mist px-4 py-3">
      <dt className="text-xs tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-ink">{value}</dd>
    </div>
  );
}

/**
 * One day of the calendar.
 *
 * The day carries its state in a word and in a shape, never in the color
 * alone: a user who cannot see the colors still reads the calendar.
 */
function CalendarDay({ day }: { day: StreakDay }) {
  const { t } = useLocale();

  const label = t(streakDayStateKey(day.state));

  const tone =
    day.state === "COMPLETED"
      ? "bg-accent text-accent-ink"
      : day.state === "PROTECTED"
        ? "bg-brand/15 text-brand"
        : day.state === "MISSED"
          ? "bg-danger/10 text-danger"
          : "bg-mist text-muted";

  return (
    <li
      className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-[var(--radius-card)] text-center ${tone}`}
      data-testid={`streak-day-${day.state}`}
      title={label}
    >
      <span className="text-xs font-semibold tabular-nums">
        {Number(day.date.slice(-2))}
      </span>

      <span className="text-[0.625rem] font-semibold uppercase">
        {day.state === "COMPLETED" ? "✓" : day.state === "PROTECTED" ? "❄" : ""}
      </span>
    </li>
  );
}
