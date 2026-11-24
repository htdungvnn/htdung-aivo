"use client";

import { useCallback, useMemo, useState } from "react";

import type { ScheduleItem } from "@aivo/types";
import {
  itemActions,
  itemExplanation,
  itemState,
  itemStatusKey,
  itemTitleKey,
  itemTypeKey,
} from "@aivo/schedule-content";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The three states of the filter of the timeline.
 *
 * The filter only hides rows, it never changes the state of an activity.
 */
export type PlanTimelineFilter = "all" | "todo" | "done";

/**
 * The timeline of the day.
 *
 * The timeline is the plan of the day as a stream: the moment on the left,
 * the activity in the middle and the action on the right. The filter narrows
 * the stream down, so the user can read only what is left.
 *
 * Every number and every state comes from the server. The timeline never
 * completes an activity on its own and never decides that one is missed.
 */
export function PlanTimeline({
  items,
  onComplete,
  busyId,
  testId,
}: {
  /** The activities of the day, in the order of the clock. */
  items: ScheduleItem[];
  /** The action that marks an activity as done. */
  onComplete: (item: ScheduleItem) => void;
  /** The activity whose action is running, `null` when nothing runs. */
  busyId: string | null;
  testId?: string;
}) {
  const { t } = useLocale();
  const [filter, setFilter] = useState<PlanTimelineFilter>("all");

  const counts = useMemo(
    () => ({
      all: items.length,
      todo: items.filter((item) => item.status !== "COMPLETED").length,
      done: items.filter((item) => item.status === "COMPLETED").length,
    }),
    [items],
  );

  const visible = useMemo(
    () =>
      items.filter((item) => {
        if (filter === "todo") {
          return item.status !== "COMPLETED";
        }

        if (filter === "done") {
          return item.status === "COMPLETED";
        }

        return true;
      }),
    [filter, items],
  );

  const filters: { id: PlanTimelineFilter; label: string; count: number }[] = [
    { id: "all", label: t("web.plan.timeline.filter.all"), count: counts.all },
    { id: "todo", label: t("web.plan.timeline.filter.todo"), count: counts.todo },
    { id: "done", label: t("web.plan.timeline.filter.done"), count: counts.done },
  ];

  const onSelect = useCallback((next: PlanTimelineFilter) => {
    setFilter(next);
  }, []);

  return (
    <section
      className="flex flex-col gap-4"
      data-testid={testId}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">
          {t("web.plan.timeline.title")}
        </h2>

        <div
          aria-label={t("web.plan.timeline.filter.all")}
          className="flex flex-wrap items-center gap-2"
          role="group"
        >
          {filters.map((candidate) => (
            <button
              aria-pressed={filter === candidate.id}
              className={
                filter === candidate.id
                  ? "inline-flex min-h-9 items-center gap-2 rounded-full bg-brand-surface px-3.5 text-xs font-semibold text-on-brand-surface"
                  : "inline-flex min-h-9 items-center gap-2 rounded-full bg-surface-alt px-3.5 text-xs font-semibold text-muted"
              }
              data-testid={`plan-timeline-filter-${candidate.id}`}
              key={candidate.id}
              onClick={() => onSelect(candidate.id)}
              type="button"
            >
              {candidate.label}
              <span className="rounded-full bg-surface/60 px-1.5 py-0.5 text-[0.625rem] font-bold">
                {t("web.plan.timeline.count", { count: candidate.count })}
              </span>
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p
          className="rounded-[var(--radius-panel)] border border-line bg-surface/80 p-6 text-[1.0625rem] leading-relaxed text-muted"
          data-testid="plan-timeline-empty"
        >
          {t("web.plan.timeline.empty")}
        </p>
      ) : (
        <ol className="flex flex-col gap-3" data-testid="plan-timeline">
          {visible.map((item) => (
            <TimelineRow
              busy={busyId === item.id}
              item={item}
              key={item.id}
              onComplete={() => onComplete(item)}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

/**
 * One activity of the timeline.
 *
 * The row carries the moment, the kind of the activity, its name and the
 * action that marks it as done. The reason why the activity sits where it
 * sits stays behind a "Why?" button, so the day reads at a glance.
 */
function TimelineRow({
  item,
  busy,
  onComplete,
}: {
  item: ScheduleItem;
  busy: boolean;
  onComplete: () => void;
}) {
  const { t } = useLocale();

  const state = itemState(item);
  const titleKey = itemTitleKey(item);
  const explanation = itemExplanation(item);
  const actions = itemActions(item);

  return (
    <li
      className={
        state === "missed"
          ? "flex flex-col gap-4 rounded-[var(--radius-panel)] border border-line bg-surface-alt/60 p-5 sm:flex-row sm:items-center sm:justify-between"
          : "flex flex-col gap-4 rounded-[var(--radius-panel)] border border-line bg-surface/80 p-5 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between"
      }
      data-testid={`plan-timeline-item-${item.id}`}
    >
      <div className="flex min-w-0 items-start gap-4">
        <div className="flex w-14 shrink-0 flex-col items-start">
          <span className="text-lg font-bold tracking-[-0.02em] text-ink tabular-nums">
            {item.startTime}
          </span>
          <span className="text-xs text-muted tabular-nums">
            {t("schedule.item.duration", { minutes: item.durationMinutes })}
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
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

            <span className="rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-medium text-brand">
              {t(itemTypeKey(item.type))}
            </span>

            <span className="rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-medium text-muted">
              {t(itemStatusKey(item.status))}
            </span>
          </div>

          {item.description ? (
            <p className="text-sm leading-relaxed text-muted">
              {item.description}
            </p>
          ) : null}

          {explanation ? (
            <details className="group" data-testid={`plan-timeline-why-${item.id}`}>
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
        </div>
      </div>

      {actions.canComplete ? (
        <button
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-brand-surface px-5 text-sm font-semibold text-on-brand-surface transition-colors hover:bg-brand-hover disabled:opacity-50"
          data-testid={`plan-timeline-complete-${item.id}`}
          disabled={busy}
          onClick={onComplete}
          type="button"
        >
          {t("schedule.action.complete")}
        </button>
      ) : (
        <span className="shrink-0 text-sm text-muted">
          {t(itemStatusKey(item.status))}
        </span>
      )}
    </li>
  );
}
