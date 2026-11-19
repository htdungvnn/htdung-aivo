"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import type { ScheduleDayResponse } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";

import { getScheduleToday } from "./api";
import { itemState, itemTitleKey } from "./view-model";

/** The number of activities the summary lists. */
const VISIBLE_ITEMS = 4;

/**
 * The summary of today's schedule, for the top of the Plan destination.
 *
 * The summary reads the same data as the full screen of the day and lists the
 * next activities. A failure or an empty day never blocks the Plan: the
 * links below the summary stay usable, so the summary renders a quiet
 * sentence instead of a banner.
 */
export function ScheduleTodaySummary() {
  const { t } = useLocale();
  const [day, setDay] = useState<ScheduleDayResponse | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    let active = true;

    const read = async () => {
      try {
        const result = await getScheduleToday();

        if (active) {
          setDay(result);
          setStatus("ready");
        }
      } catch {
        if (active) {
          setStatus("error");
        }
      }
    };

    void read();

    return () => {
      active = false;
    };
  }, []);

  const pending =
    day?.items.filter((item) => {
      const state = itemState(item);

      return state !== "done" && state !== "missed";
    }) ?? [];
  const listed = (pending.length > 0 ? pending : (day?.items ?? [])).slice(
    0,
    VISIBLE_ITEMS,
  );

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

      {listed.length > 0 ? (
        <ol className="flex flex-col" data-testid="plan-today-items">
          {listed.map((item) => {
            const titleKey = itemTitleKey(item);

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
                    itemState(item) === "done"
                      ? "text-muted line-through"
                      : "font-semibold text-ink"
                  }
                >
                  {titleKey ? t(titleKey) : item.title}
                </span>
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
