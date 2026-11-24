"use client";

import { useState } from "react";

import type { ScheduleItem, ScheduleItemType } from "@aivo/types";
import { scheduleItemTypeKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

import { Button } from "@aivo/ui";

/**
 * The kinds of activity the user can add.
 *
 * The list is a subset of the kinds the server accepts: the user adds what
 * belongs to their own day, the engine adds the rest. It is shared with the
 * quick form of the Plan workspace, so both forms offer the same kinds.
 */
export const ADDABLE_TYPES: readonly ScheduleItemType[] = [
  "WORKOUT",
  "WALK",
  "MEAL",
  "HYDRATION",
  "RECOVERY",
  "SLEEP",
  "COACH",
  "HABIT",
  "OTHER",
];

/**
 * The form that adds one activity to a day.
 *
 * The form owns the fields the user fills in and hands them to the server.
 * The server decides whether the activity fits, whether it conflicts and
 * which free window it could take, so the form never places the activity by
 * itself.
 */
export function AddActivityForm({
  busy,
  date,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  date: string;
  onCancel: () => void;
  onSubmit: (input: {
    date: string;
    type: ScheduleItemType;
    title: string;
    startTime: string;
    durationMinutes: number;
  }) => void;
}) {
  const { t } = useLocale();

  const [type, setType] = useState<ScheduleItemType>("WORKOUT");
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("18:00");
  const [durationMinutes, setDurationMinutes] = useState(45);

  const canSubmit = title.trim().length > 0 && !busy;

  return (
    <form
      className="flex flex-col gap-5 rounded-[var(--radius-panel)] border border-line bg-mist p-6"
      data-testid="schedule-add-form"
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
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold text-ink">{t("schedule.add.title")}</h2>
        <p className="text-sm text-muted">{t("schedule.add.description")}</p>
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-ink">
          {t("schedule.add.name")}
        </span>

        <input
          className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface px-4 py-2 text-[1.0625rem] text-ink"
          data-testid="schedule-add-name"
          maxLength={160}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t("schedule.add.namePlaceholder")}
          required
          type="text"
          value={title}
        />
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-ink">
            {t("schedule.add.kind")}
          </span>

          <select
            className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface px-4 py-2 text-[1.0625rem] text-ink"
            data-testid="schedule-add-type"
            onChange={(event) => setType(event.target.value as ScheduleItemType)}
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
            className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface px-4 py-2 text-[1.0625rem] text-ink"
            data-testid="schedule-add-start-time"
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
          className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface px-4 py-2 text-[1.0625rem] text-ink"
          data-testid="schedule-add-duration"
          max={600}
          min={5}
          onChange={(event) => setDurationMinutes(Number(event.target.value))}
          type="number"
          value={durationMinutes}
        />
      </label>

      <div className="flex flex-wrap gap-3">
        <Button
          data-testid="schedule-add-submit"
          disabled={!canSubmit}
          type="submit"
        >
          {busy ? t("schedule.add.submitting") : t("schedule.add.submit")}
        </Button>

        <Button
          data-testid="schedule-add-cancel"
          onClick={onCancel}
          variant="secondary"
        >
          {t("schedule.add.cancel")}
        </Button>
      </div>
    </form>
  );
}

/**
 * The form that moves one activity to another day or another moment.
 *
 * The server owns the move: it refuses a locked activity and it reports the
 * conflicts the move creates, so the form only asks for the target.
 */
export function MoveActivityForm({
  busy,
  item,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  item: ScheduleItem;
  onCancel: () => void;
  onSubmit: (input: { date: string; startTime: string }) => void;
}) {
  const { t } = useLocale();

  const [date, setDate] = useState(item.date);
  const [startTime, setStartTime] = useState(item.startTime);

  return (
    <form
      className="mt-3 flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-mist p-5"
      data-testid="schedule-move-form"
      onSubmit={(event) => {
        event.preventDefault();

        if (busy) {
          return;
        }

        onSubmit({ date, startTime });
      }}
    >
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-bold text-ink">
          {t("schedule.move.title")}
        </h3>
        <p className="text-sm text-muted">{t("schedule.move.description")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-ink">
            {t("schedule.move.day")}
          </span>

          <input
            className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface px-4 py-2 text-[1.0625rem] text-ink"
            data-testid="schedule-move-date"
            onChange={(event) => setDate(event.target.value)}
            required
            type="date"
            value={date}
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-ink">
            {t("schedule.add.start")}
          </span>

          <input
            className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface px-4 py-2 text-[1.0625rem] text-ink"
            data-testid="schedule-move-start-time"
            onChange={(event) => setStartTime(event.target.value)}
            type="time"
            value={startTime}
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          data-testid="schedule-move-submit"
          disabled={busy}
          size="sm"
          type="submit"
        >
          {t("schedule.move.submit")}
        </Button>

        <Button
          data-testid="schedule-move-cancel"
          onClick={onCancel}
          size="sm"
          variant="secondary"
        >
          {t("schedule.add.cancel")}
        </Button>
      </div>
    </form>
  );
}
