"use client";

import { useEffect, useRef } from "react";

import type { ScheduleItem } from "@aivo/types";
import {
  SCHEDULE_SKIP_REASONS,
  skipReasonKey,
  type ScheduleSkipReason,
} from "@aivo/schedule-content";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The confirmation of a skip.
 *
 * A skip with the reason "I am tired" replaces the workout with a recovery
 * session. The user must see that before it happens: the sheet says what the
 * day will look like, and the skip only runs when the user confirms it.
 */
export function SkipConfirmSheet({
  item,
  reason,
  replacesWorkout,
  onConfirm,
  onCancel,
}: {
  item: ScheduleItem;
  /** The reason the user gave. */
  reason: ScheduleSkipReason;
  /** True when the workout is replaced by a recovery session. */
  replacesWorkout: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useLocale();
  const confirmRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    confirmRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return (
    <div
      aria-labelledby="skip-confirm-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-6 sm:items-center"
      data-testid="schedule-skip-confirm"
      role="dialog"
    >
      <div className="w-full max-w-md rounded-[var(--radius-panel)] border border-line bg-surface p-6">
        <h2
          className="text-xl font-bold tracking-[-0.02em] text-ink"
          id="skip-confirm-title"
        >
          {t("schedule.skip.confirmTitle")}
        </h2>

        {/*
          The consequence of the skip.

          The day changes when the workout is replaced, so the user is told
          before it happens and never after.
        */}
        <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
          {replacesWorkout
            ? t("schedule.skip.confirmWarning")
            : t("schedule.skip.confirmPlain")}
        </p>

        <p className="mt-2 text-sm text-muted">
          {t(skipReasonKey(reason) as never)}
        </p>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            className="min-h-11 rounded-full border border-line px-5 text-sm font-semibold text-ink hover:border-brand/40"
            data-testid="schedule-skip-confirm-cancel"
            onClick={onCancel}
            type="button"
          >
            {t("schedule.skip.cancel")}
          </button>

          <button
            className="min-h-11 rounded-full bg-brand-surface px-5 text-sm font-semibold text-white"
            data-testid="schedule-skip-confirm-accept"
            onClick={onConfirm}
            ref={confirmRef}
            type="button"
          >
            {t("schedule.skip.confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * The reasons of a skip, as the buttons of the screen.
 */
export function SkipReasonPicker({
  onPick,
}: {
  onPick: (reason: ScheduleSkipReason) => void;
}) {
  const { t } = useLocale();

  return (
    <div className="flex flex-wrap gap-2" data-testid="schedule-skip-reasons">
      {SCHEDULE_SKIP_REASONS.map((reason) => (
        <button
          className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold text-ink hover:border-brand/40"
          data-testid={`schedule-skip-${reason}`}
          key={reason}
          onClick={() => onPick(reason)}
          type="button"
        >
          {t(skipReasonKey(reason) as never)}
        </button>
      ))}
    </div>
  );
}
