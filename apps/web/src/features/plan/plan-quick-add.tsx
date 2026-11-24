"use client";

import { useState } from "react";

import type { ScheduleItemType } from "@aivo/types";
import { scheduleItemTypeKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

import { ADDABLE_TYPES } from "@/src/features/schedule/schedule-item-editor";

/**
 * The quick form of the workspace.
 *
 * The form adds one activity to the day of the user. The server decides
 * whether the activity fits, whether it conflicts and which free window it
 * could take, so the form only asks for the four fields and never places the
 * activity by itself.
 */
export function PlanQuickAdd({
  busy,
  date,
  notice,
  errorMessage,
  onSubmit,
  testId,
}: {
  /** True while the server works on the activity. */
  busy: boolean;
  /** The day the activity is added to, as `YYYY-MM-DD`. */
  date: string;
  /** The notice of the last successful addition. */
  notice: string | null;
  /** The sentence of the last failure. */
  errorMessage: string | null;
  /** The action that adds the activity to the day. */
  onSubmit: (input: {
    date: string;
    type: ScheduleItemType;
    title: string;
    startTime: string;
    durationMinutes: number;
  }) => void;
  testId?: string;
}) {
  const { t } = useLocale();

  const [type, setType] = useState<ScheduleItemType>("WORKOUT");
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("18:00");
  const [durationMinutes, setDurationMinutes] = useState(45);

  const canSubmit = title.trim().length > 0 && !busy;

  return (
    <section
      className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-line bg-surface/80 p-6 backdrop-blur-xl"
      data-testid={testId}
      id="plan-quick-add"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">
          {t("web.plan.quickAdd.title")}
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          {t("web.plan.quickAdd.hint")}
        </p>
      </div>

      <form
        className="flex flex-col gap-4"
        data-testid="plan-quick-add-form"
        onSubmit={(event) => {
          event.preventDefault();

          if (!canSubmit) {
            return;
          }

          onSubmit({
            date,
            type,
            title: title.trim(),
            startTime,
            durationMinutes,
          });
        }}
      >
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-ink">
            {t("schedule.add.name")}
          </span>

          <input
            className="min-h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface px-4 py-2 text-[1.0625rem] text-ink"
            data-testid="plan-quick-add-name"
            maxLength={160}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t("schedule.add.namePlaceholder")}
            required
            type="text"
            value={title}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              {t("schedule.add.kind")}
            </span>

            <select
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface px-4 py-2 text-[1.0625rem] text-ink"
              data-testid="plan-quick-add-type"
              onChange={(event) =>
                setType(event.target.value as ScheduleItemType)
              }
              value={type}
            >
              {ADDABLE_TYPES.map((candidate) => (
                <option key={candidate} value={candidate}>
                  {t(scheduleItemTypeKey(candidate))}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              {t("schedule.add.start")}
            </span>

            <input
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface px-4 py-2 text-[1.0625rem] text-ink"
              data-testid="plan-quick-add-start-time"
              onChange={(event) => setStartTime(event.target.value)}
              type="time"
              value={startTime}
            />
          </label>
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-ink">
            {t("schedule.add.duration")}
          </span>

          <input
            className="min-h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface px-4 py-2 text-[1.0625rem] text-ink"
            data-testid="plan-quick-add-duration"
            max={600}
            min={5}
            onChange={(event) => setDurationMinutes(Number(event.target.value))}
            type="number"
            value={durationMinutes}
          />
        </label>

        {notice ? (
          <p className="text-sm text-brand" data-testid="plan-quick-add-notice">
            {notice}
          </p>
        ) : null}

        {errorMessage ? (
          <p className="text-sm text-danger" data-testid="plan-quick-add-error" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <button
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand-surface px-5 text-sm font-semibold text-on-brand-surface transition-colors hover:bg-brand-hover disabled:opacity-50"
          data-testid="plan-quick-add-submit"
          disabled={!canSubmit}
          type="submit"
        >
          {busy ? t("schedule.add.submitting") : t("schedule.add.submit")}
        </button>
      </form>
    </section>
  );
}
