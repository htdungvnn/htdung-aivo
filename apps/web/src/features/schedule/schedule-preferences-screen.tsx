"use client";

import { useCallback, useEffect, useState } from "react";

import type { SchedulePreferences } from "@aivo/types";
import { scheduleDayKey, scheduleWorkoutTimeKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { Button, ErrorState, Panel } from "@aivo/ui";

import { getSchedulePreferences, saveSchedulePreferences } from "./api";

/**
 * The preferences of the schedule.
 *
 * The screen tells the server when the user is free and when they prefer to
 * train. The server owns the plan: the screen never places an activity and
 * never decides whether a day fits.
 *
 * Only the fields the user changed are sent, so the screen never overwrites
 * a preference it never read.
 */
type LoadState = "loading" | "ready" | "error";
type SaveState = "idle" | "saving" | "saved" | "error";

const WORKOUT_TIMES = [
  "MORNING",
  "AFTERNOON",
  "EVENING",
  "NO_PREFERENCE",
] as const;

export function SchedulePreferencesScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [preferences, setPreferences] = useState<SchedulePreferences | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getSchedulePreferences()
      .then((result) => {
        if (!active) {
          return;
        }
        setPreferences(result);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }
        setLoadError(failureMessage(caught, "schedule.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  const save = useCallback(
    async (changes: Partial<SchedulePreferences>) => {
      setSaveState("saving");
      setSaveError(null);

      try {
        const stored = await saveSchedulePreferences(changes);

        setPreferences(stored);
        setSaveState("saved");
      } catch (caught) {
        setSaveError(failureMessage(caught, "schedule.preferences.saveFailed"));
        setSaveState("error");
      }
    },
    [failureMessage],
  );

  if (loadState === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("schedule.loading")}</p>
      </div>
    );
  }

  if (loadState === "error" || !preferences) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="max-w-md">
          <ErrorState
            headingLevel={1}
            title={loadError ?? t("schedule.loadFailed")}
            onRetry={() => load()}
            retryLabel={t("common.tryAgain")}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("schedule.preferences.title")}
        </h1>

        <p className="text-[1.0625rem] text-muted">
          {t("schedule.preferences.availabilityHint")}
        </p>
      </header>

      <Panel title={t("schedule.preferences.availability")}>
        <ul className="flex flex-col" data-testid="schedule-availability">
          {preferences.availability.map((windows, index) => (
            <li
              className="flex flex-wrap items-baseline justify-between gap-3 border-t border-line py-3 first:border-t-0"
              key={`availability-${index}`}
            >
              <span className="text-[1.0625rem] font-medium text-ink">
                {t(scheduleDayKey(index))}
              </span>

              <span className="text-sm text-muted">
                {windows.length === 0
                  ? t("schedule.preferences.none")
                  : windows
                      .map(
                        (window) =>
                          `${window.start} – ${window.end}`,
                      )
                      .join(", ")}
              </span>
            </li>
          ))}
        </ul>

        <AvailabilityEditor
          availability={preferences.availability}
          onChange={(availability) => void save({ availability })}
        />
      </Panel>

      <Panel title={t("schedule.preferences.title")}>
        <div className="flex flex-col gap-6">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              {t("schedule.preferences.preferredWorkoutTime")}
            </span>

            <select
              className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink"
              data-testid="schedule-preferred-workout-time"
              onChange={(event) =>
                void save({
                  preferredWorkoutTime: event.target
                    .value as SchedulePreferences["preferredWorkoutTime"],
                })
              }
              value={preferences.preferredWorkoutTime}
            >
              {WORKOUT_TIMES.map((time) => (
                <option key={time} value={time}>
                  {t(scheduleWorkoutTimeKey(time))}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              {t("schedule.preferences.workoutDuration")}
            </span>

            <input
              className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink"
              data-testid="schedule-workout-duration"
              max={240}
              min={10}
              onChange={(event) =>
                void save({
                  workoutDurationMinutes: Number(event.target.value),
                })
              }
              type="number"
              value={preferences.workoutDurationMinutes}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              {t("schedule.preferences.workoutsPerWeek")}
            </span>

            <input
              className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink"
              data-testid="schedule-workouts-per-week"
              max={7}
              min={0}
              onChange={(event) =>
                void save({ workoutsPerWeek: Number(event.target.value) })
              }
              type="number"
              value={preferences.workoutsPerWeek}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink">
              {t("schedule.preferences.preferredRestDay")}
            </span>

            <select
              className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink"
              data-testid="schedule-preferred-rest-day"
              onChange={(event) =>
                void save({
                  preferredRestDay:
                    event.target.value === "none"
                      ? null
                      : Number(event.target.value),
                })
              }
              value={
                preferences.preferredRestDay === null
                  ? "none"
                  : String(preferences.preferredRestDay)
              }
            >
              <option value="none">{t("schedule.preferences.none")}</option>

              {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                <option key={day} value={day}>
                  {t(scheduleDayKey(day))}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <TimeField
              label={t("schedule.preferences.wakeUpTime")}
              onChange={(wakeUpTime) => void save({ wakeUpTime })}
              testId="schedule-wake-up-time"
              value={preferences.wakeUpTime}
            />

            <TimeField
              label={t("schedule.preferences.sleepTime")}
              onChange={(sleepTime) => void save({ sleepTime })}
              testId="schedule-sleep-time"
              value={preferences.sleepTime}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <TimeField
              label={t("schedule.preferences.breakfast")}
              onChange={(breakfast) =>
                void save({
                  mealTimes: { ...preferences.mealTimes, breakfast },
                })
              }
              testId="schedule-breakfast-time"
              value={preferences.mealTimes.breakfast}
            />

            <TimeField
              label={t("schedule.preferences.lunch")}
              onChange={(lunch) =>
                void save({ mealTimes: { ...preferences.mealTimes, lunch } })
              }
              testId="schedule-lunch-time"
              value={preferences.mealTimes.lunch}
            />

            <TimeField
              label={t("schedule.preferences.dinner")}
              onChange={(dinner) =>
                void save({ mealTimes: { ...preferences.mealTimes, dinner } })
              }
              testId="schedule-dinner-time"
              value={preferences.mealTimes.dinner}
            />
          </div>

          {saveError ? (
            <p className="text-sm text-danger" data-testid="schedule-preferences-error">
              {saveError}
            </p>
          ) : null}

          {saveState === "saved" ? (
            <p className="text-sm text-brand" data-testid="schedule-preferences-saved">
              {t("schedule.preferences.saved")}
            </p>
          ) : null}
        </div>
      </Panel>
    </div>
  );
}

/**
 * One time of the preferences.
 *
 * The field is a native time input, so the browser offers the format of the
 * device and the screen never has to parse a moment itself.
 */
function TimeField({
  label,
  onChange,
  testId,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  testId: string;
  value: string;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-ink">{label}</span>

      <input
        className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink"
        data-testid={testId}
        onChange={(event) => onChange(event.target.value)}
        type="time"
        value={value}
      />
    </label>
  );
}

/**
 * The editor of the free windows.
 *
 * The editor owns the shape of the availability and sends the whole shape to
 * the server. The server decides which of those windows actually fits the
 * plan, so the editor never places an activity.
 */
function AvailabilityEditor({
  availability,
  onChange,
}: {
  availability: SchedulePreferences["availability"];
  onChange: (availability: SchedulePreferences["availability"]) => void;
}) {
  const { t } = useLocale();

  const addWindow = (day: number) => {
    const next = availability.map((windows) => [...windows]);

    const current = next[day] ?? [];

    next[day] = [...current, { start: "07:00", end: "12:00" }];

    onChange(next);
  };

  const removeWindow = (day: number, index: number) => {
    const next = availability.map((windows) => [...windows]);

    const current = next[day] ?? [];

    next[day] = current.filter((_, position) => position !== index);

    onChange(next);
  };

  const updateWindow = (
    day: number,
    index: number,
    change: Partial<{ start: string; end: string }>,
  ) => {
    const next = availability.map((windows) => [...windows]);

    const current = next[day] ?? [];

    next[day] = current.map((window, position) =>
      position === index ? { ...window, ...change } : window,
    );

    onChange(next);
  };

  return (
    <div className="mt-6 flex flex-col gap-4" data-testid="schedule-availability-editor">
      {availability.map((windows, day) => (
        <div className="flex flex-col gap-2" key={`availability-editor-${day}`}>
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-ink">
              {t(scheduleDayKey(day))}
            </span>

            <button
              className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand/40"
              data-testid={`schedule-availability-add-${day}`}
              onClick={() => addWindow(day)}
              type="button"
            >
              {t("schedule.preferences.addWindow")}
            </button>
          </div>

          {windows.map((window, index) => (
            <div
              className="flex flex-wrap items-center gap-3"
              key={`availability-${day}-${index}`}
            >
              <input
                aria-label={t("schedule.preferences.windowStart")}
                className="min-h-10 rounded-[var(--radius-control)] border border-line bg-surface-alt px-3 py-2 text-sm text-ink"
                data-testid={`schedule-availability-${day}-${index}-start`}
                onChange={(event) =>
                  updateWindow(day, index, { start: event.target.value })
                }
                type="time"
                value={window.start}
              />

              <span className="text-muted">–</span>

              <input
                aria-label={t("schedule.preferences.windowEnd")}
                className="min-h-10 rounded-[var(--radius-control)] border border-line bg-surface-alt px-3 py-2 text-sm text-ink"
                data-testid={`schedule-availability-${day}-${index}-end`}
                onChange={(event) =>
                  updateWindow(day, index, { end: event.target.value })
                }
                type="time"
                value={window.end}
              />

              <button
                className="text-xs font-semibold text-danger"
                data-testid={`schedule-availability-${day}-${index}-remove`}
                onClick={() => removeWindow(day, index)}
                type="button"
              >
                {t("schedule.preferences.removeWindow")}
              </button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
