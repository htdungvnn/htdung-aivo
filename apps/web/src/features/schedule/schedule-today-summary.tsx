"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import type { ScheduleDayResponse } from "@aivo/types";
import {
  itemExplanation,
  itemState,
  itemStatusKey,
  itemTitleKey,
} from "@aivo/schedule-content";

import { useLocale } from "@/src/features/settings/locale-provider";

import { getScheduleToday } from "./api";

/**
 * The plan of the day, for the top of the Plan destination.
 *
 * The Plan answers the question "what should I do?". The summary shows the
 * day itself: every activity of the day, in the order of the clock, with its
 * status. The user opens the Plan and knows what the day holds, without a
 * click.
 *
 * The full screen of the day adds the actions, so it is one tap below.
 */
export function ScheduleTodaySummary() {
  const { t } = useLocale();
  const [day, setDay] = useState<ScheduleDayResponse | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  const load = useCallback(() => {
    let active = true;

    void getScheduleToday()
      .then((result) => {
        if (active) {
          setDay(result);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active) {
          setStatus("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => load(), [load]);

  return (
    <section
      aria-labelledby="plan-today-heading"
      className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-line bg-surface p-6"
      data-testid="plan-today-summary"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          className="text-xl font-bold tracking-[-0.02em] text-ink"
          id="plan-today-heading"
        >
          {t("schedule.today.title")}
        </h2>

        {status === "ready" && day ? (
          <p className="text-sm text-muted">
            {t("schedule.today.summary", {
              completed: day.summary.completedItems,
              total: day.summary.totalItems,
            })}
          </p>
        ) : null}
      </div>

      {status === "loading" ? (
        <p className="text-sm text-muted" role="status">
          {t("schedule.loading")}
        </p>
      ) : null}

      {status === "error" ? (
        <p className="text-sm text-muted">{t("schedule.loadFailed")}</p>
      ) : null}

      {status === "ready" && day && day.items.length === 0 ? (
        <p className="text-[1.0625rem] text-muted">{t("schedule.empty.title")}</p>
      ) : null}

      {status === "ready" && day && day.items.length > 0 ? (
        <ol className="flex flex-col" data-testid="plan-today-items">
          {day.items.map((item) => {
            const titleKey = itemTitleKey(item);
            const explanation = itemExplanation(item);
            const state = itemState(item);

            return (
              <li
                className="flex items-baseline gap-4 border-t border-line py-3 first:border-t-0"
                key={item.id}
              >
                <span className="w-14 shrink-0 font-bold text-ink tabular-nums">
                  {item.startTime}
                </span>

                <span
                  className={
                    state === "done"
                      ? "text-muted line-through"
                      : "font-semibold text-ink"
                  }
                >
                  {titleKey ? t(titleKey) : item.title}
                </span>

                {/*
                  The status of the activity.

                  The chip says where the activity stands, so the user reads
                  the day in one line per activity.
                */}
                <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-medium text-muted">
                  {t(itemStatusKey(item.status))}
                </span>

                {/*
                  The reason why the activity sits where it sits.

                  The reason is behind a button, so the day reads at a glance
                  and the user can still ask why.
                */}
                {explanation ? (
                  <details className="basis-full" data-testid={`plan-today-why-${item.id}`}>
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
              </li>
            );
          })}
        </ol>
      ) : null}

      <Link
        className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand"
        href="/plan/today"
      >
        {t("schedule.today.title")}
      </Link>
    </section>
  );
}
