"use client";

import Link from "next/link";
import { Settings2 } from "lucide-react";

import type { SchedulePreferences } from "@aivo/types";
import { scheduleDayKey, scheduleWorkoutTimeKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The summary of the preferences of the schedule.
 *
 * The card shows the rhythm the engine plans with: the moment the user
 * prefers to train, the number of the sessions of the week, the day of rest
 * and the window between getting up and going to bed.
 *
 * Every value comes from the server. The card is a summary: the form that
 * changes a preference lives on its own screen.
 */
export function PlanPreferencesPanel({
  preferences,
  testId,
}: {
  /** The preferences of the schedule, as the server sent them. */
  preferences: SchedulePreferences | null;
  testId?: string;
}) {
  const { t } = useLocale();

  return (
    <section
      className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-line bg-surface/80 p-6 backdrop-blur-xl"
      data-testid={testId}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">
          {t("web.plan.preferences.title")}
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          {t("web.plan.preferences.hint")}
        </p>
      </div>

      {preferences ? (
        <dl className="grid grid-cols-2 gap-3">
          <Entry
            label={t("schedule.preferences.preferredWorkoutTime")}
            testId="plan-preferences-workout-time"
            value={t(scheduleWorkoutTimeKey(preferences.preferredWorkoutTime))}
          />
          <Entry
            label={t("schedule.preferences.workoutsPerWeek")}
            testId="plan-preferences-workouts-per-week"
            value={`${preferences.workoutsPerWeek}`}
          />
          <Entry
            label={t("schedule.preferences.wakeUpTime")}
            testId="plan-preferences-wake-up"
            value={preferences.wakeUpTime}
          />
          <Entry
            label={t("schedule.preferences.sleepTime")}
            testId="plan-preferences-sleep"
            value={preferences.sleepTime}
          />
          <Entry
            label={t("schedule.preferences.preferredRestDay")}
            testId="plan-preferences-rest-day"
            value={
              preferences.preferredRestDay === null
                ? t("web.plan.preferences.restDayNone")
                : t(scheduleDayKey(preferences.preferredRestDay))
            }
          />
          <Entry
            label={t("schedule.preferences.workoutDuration")}
            testId="plan-preferences-duration"
            value={t("schedule.item.duration", {
              minutes: preferences.workoutDurationMinutes,
            })}
          />
        </dl>
      ) : null}

      <Link
        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-line px-5 text-sm font-semibold text-ink transition-colors hover:border-brand/40"
        data-testid="plan-preferences-open"
        href="/plan/schedule/preferences"
      >
        <Settings2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
        {t("web.plan.preferences.open")}
      </Link>
    </section>
  );
}

/**
 * One value of the preferences.
 */
function Entry({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId: string;
}) {
  return (
    <div
      className="flex flex-col gap-1 rounded-[var(--radius-card)] bg-surface-alt px-4 py-3"
      data-testid={testId}
    >
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="text-sm font-semibold text-ink">{value}</dd>
    </div>
  );
}
