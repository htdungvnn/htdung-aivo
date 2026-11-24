"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { useLocale } from "@/src/features/settings/locale-provider";
import { ScheduleTodaySummary } from "@/src/features/schedule/schedule-today-summary";
import { PLAN_SECTIONS } from "@/src/features/navigation/plan-sections";

/**
 * The Plan destination.
 *
 * The Plan answers the question "what should I do?". The schedule of the day
 * comes first, because the day itself is the answer: the user opens the
 * Plan and sees what the day holds, without a click.
 *
 * The other parts of the plan sit below it: the schedule of the week and of
 * the month, the missions, the nutrition and the preferences of the
 * schedule. The missions card stays on the home screen.
 */
export default function PlanPage() {
  const { t } = useLocale();

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("plan.title")}
        </h1>
        <p className="text-[1.0625rem] text-muted">{t("plan.question")}</p>
      </header>

      {/*
        The day itself.

        The summary shows the activities of the day and the actions of the
        day, so the user never has to click to find out what to do. The full
        screen of the day is one tap below it.
      */}
      <ScheduleTodaySummary />

      <nav aria-label={t("plan.title")}>
        <ul className="overflow-hidden rounded-[var(--radius-panel)] border border-line bg-surface">
          {PLAN_SECTIONS.map((section) => (
            <li
              className="border-b border-line last:border-0"
              key={section.id}
            >
              <Link
                className="flex min-h-14 items-center justify-between gap-4 px-6 text-[1.0625rem] font-semibold text-ink transition-colors hover:bg-mist focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                data-testid={section.testId}
                href={section.href}
              >
                {t(section.labelKey)}
                <ChevronRight
                  aria-hidden="true"
                  className="h-5 w-5 text-muted"
                  strokeWidth={1.8}
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
