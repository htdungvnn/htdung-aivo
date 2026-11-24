"use client";

import { TriangleAlert } from "lucide-react";

import type { ScheduleConflict } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The banner of a conflict of the schedule.
 *
 * The engine found two activities that overlap. The banner says when the
 * overlap happens and sends the user to the day, where the conflict is
 * resolved: the workspace never moves an activity on its own.
 */
export function PlanConflictBanner({
  conflicts,
  testId,
}: {
  /** The conflicts the server found in the day. */
  conflicts: ScheduleConflict[];
  testId?: string;
}) {
  const { t } = useLocale();

  if (conflicts.length === 0) {
    return null;
  }

  return (
    <section
      className="relative overflow-hidden rounded-[var(--radius-panel)] border border-line bg-surface/80 p-5 backdrop-blur-xl"
      data-testid={testId}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1.5 bg-brand-surface"
      />

      <div className="flex flex-wrap items-start justify-between gap-4 pl-2">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-control)] bg-surface-alt text-brand">
            <TriangleAlert aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
          </span>

          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[1.0625rem] font-bold text-ink">
                {t("web.plan.conflict.title")}
              </span>

              <span className="rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-semibold text-muted">
                {t("web.plan.conflict.priority")}
              </span>
            </div>

            <ul className="flex flex-col gap-1">
              {conflicts.map((conflict) => (
                <li
                  className="text-sm leading-relaxed text-muted"
                  key={`${conflict.firstItemId}-${conflict.secondItemId}`}
                >
                  {t("web.plan.conflict.window", {
                    start: conflict.startTime,
                    end: conflict.endTime,
                  })}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <a
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-brand-surface px-5 text-sm font-semibold text-on-brand-surface transition-colors hover:bg-brand-hover"
          data-testid="plan-conflict-resolve"
          href="/plan/today"
        >
          {t("web.plan.conflict.resolve")}
        </a>
      </div>
    </section>
  );
}
