"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";

import type {
  NutritionDiary,
  ScheduleDayResponse,
  ScheduleItem,
  ScheduleItemType,
  SchedulePreferences,
  ScheduleWeekResponse,
} from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";
import { PLAN_SECTIONS } from "@/src/features/navigation/plan-sections";
import { getMissions } from "@/src/features/missions/api";
import { getDiary } from "@/src/features/nutrition/api";
import {
  createScheduleItem,
  getSchedulePreferences,
  getScheduleToday,
  getScheduleWeek,
  updateScheduleItem,
} from "@/src/features/schedule/api";

import { PlanConflictBanner } from "./plan-conflict-banner";
import { PlanMetrics } from "./plan-metrics";
import { PlanNutritionPanel } from "./plan-nutrition-panel";
import { PlanPreferencesPanel } from "./plan-preferences-panel";
import { PlanQuickAdd } from "./plan-quick-add";
import { PlanTimeline } from "./plan-timeline";
import { PlanWeekOverview } from "./plan-week-overview";

/**
 * The Plan workspace of the Web app.
 *
 * The Plan answers "what should I do?". It is the workspace of the day: the
 * four metrics that say where the day stands, the conflict the engine found,
 * the stream of the activities of the day and the week ahead.
 *
 * Every number comes from the server. The workspace never places an
 * activity, never completes one on its own and never counts the days of the
 * week: the engine owns the plan and the clients render it.
 */
export function PlanScreen() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [day, setDay] = useState<ScheduleDayResponse | null>(null);
  const [week, setWeek] = useState<ScheduleWeekResponse | null>(null);
  const [preferences, setPreferences] = useState<SchedulePreferences | null>(
    null,
  );
  const [diary, setDiary] = useState<NutritionDiary | null>(null);
  const [streakDays, setStreakDays] = useState(0);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * The day.
   *
   * The day is read on its own: a failure of the week or of the nutrition
   * never takes the plan of the day down with it.
   */
  const loadDay = useCallback(() => {
    let active = true;

    void getScheduleToday()
      .then((result) => {
        if (active) {
          setDay(result);
        }
      })
      .catch(() => {
        // The workspace shows what it has: a failed read leaves the rest of
        // the screen alive.
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => loadDay(), [loadDay]);

  /**
   * The week.
   */
  useEffect(() => {
    let active = true;

    void getScheduleWeek()
      .then((result) => {
        if (active) {
          setWeek(result);
        }
      })
      .catch(() => {
        // The week is a summary of the workspace, not the workspace itself.
      });

    return () => {
      active = false;
    };
  }, []);

  /**
   * The preferences of the schedule.
   */
  useEffect(() => {
    let active = true;

    void getSchedulePreferences()
      .then((result) => {
        if (active) {
          setPreferences(result);
        }
      })
      .catch(() => {
        // The card of the preferences stays empty and the day is untouched.
      });

    return () => {
      active = false;
    };
  }, []);

  /**
   * The diary of the day.
   */
  useEffect(() => {
    let active = true;

    void getDiary()
      .then((result) => {
        if (active) {
          setDiary(result);
        }
      })
      .catch(() => {
        // The panel of the nutrition stays empty and the day is untouched.
      });

    return () => {
      active = false;
    };
  }, []);

  /**
   * The streak of the user.
   *
   * The streak is one number of the workspace, so a failed read leaves it
   * at zero instead of taking the screen down.
   */
  useEffect(() => {
    let active = true;

    void getMissions()
      .then((result) => {
        if (active) {
          setStreakDays(result.streak.streak.currentStreak);
        }
      })
      .catch(() => {
        // The discipline card stays empty.
      });

    return () => {
      active = false;
    };
  }, []);

  /**
   * Mark an activity as done.
   *
   * The server owns the state of the activity: the workspace asks and
   * renders the answer.
   */
  const complete = useCallback(
    async (item: ScheduleItem) => {
      setBusyId(item.id);
      setErrorMessage(null);

      try {
        const result = await updateScheduleItem(item.id, { status: "COMPLETED" });

        setDay((current) =>
          current
            ? {
                ...current,
                items: current.items.map((candidate) =>
                  candidate.id === result.item.id ? result.item : candidate,
                ),
              }
            : current,
        );
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "schedule.loadFailed"));
      } finally {
        setBusyId(null);
      }
    },
    [failureMessage],
  );

  /**
   * Add an activity to the day.
   */
  const add = useCallback(
    async (input: {
      date: string;
      type: ScheduleItemType;
      title: string;
      startTime: string;
      durationMinutes: number;
    }) => {
      setIsAdding(true);
      setErrorMessage(null);
      setNotice(null);

      try {
        await createScheduleItem(input);

        setNotice(t("schedule.add.added"));

        loadDay();
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "schedule.add.failed"));
      } finally {
        setIsAdding(false);
      }
    },
    [failureMessage, loadDay, t],
  );

  return (
    <div className="aivo-field-glow min-h-screen bg-canvas px-6 pb-12 text-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 pt-8">
        {/*
          The command strip.

          The strip names the destination and offers the one action that
          creates something: the activity the user wants to add.
        */}
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-surface-alt px-3 py-1 text-[0.6875rem] font-bold tracking-[0.12em] text-brand uppercase">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-brand"
                />
                {t("web.plan.schedulerActive")}
              </span>

              <span className="text-xs font-medium text-muted">
                {t("web.dashboard.eyebrow")}
              </span>
            </div>

            <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
              {t("web.plan.title")}
            </h1>

            <p className="max-w-2xl text-[1.0625rem] leading-relaxed text-muted">
              {t("web.plan.subtitle")}
            </p>
          </div>

          <a
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-brand-surface px-5 text-sm font-semibold text-on-brand-surface transition-colors hover:bg-brand-hover"
            data-testid="plan-add-activity"
            href="#plan-quick-add"
          >
            <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
            {t("web.plan.addActivity")}
          </a>
        </header>

        {/*
          The sections of the plan.

          The sections stay reachable from the workspace, so the user never
          has to go back to find the calendar or the nutrition.
        */}
        <nav aria-label={t("web.plan.sections")}>
          <ul className="flex flex-wrap gap-2">
            {PLAN_SECTIONS.map((section) => (
              <li key={section.id}>
                <Link
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface-alt px-4 text-sm font-semibold text-ink transition-colors hover:bg-mist"
                  data-testid={section.testId}
                  href={section.href}
                >
                  {t(section.labelKey)}
                  <ChevronRight
                    aria-hidden="true"
                    className="h-4 w-4 text-muted"
                    strokeWidth={1.8}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/*
          The metrics of the day.

          The four cards answer the four questions of the day: how far the
          plan is, how much energy is left, how much the body moved and how
          long the discipline held.
        */}
        <PlanMetrics
          completedItems={day?.summary.completedItems ?? 0}
          consumedCalories={day?.energy?.consumedCalories ?? null}
          streakDays={streakDays}
          targetCalories={day?.energy?.targetCalories ?? null}
          testId="plan-metrics"
          totalItems={day?.summary.totalItems ?? 0}
          workoutMinutes={day?.summary.workoutMinutes ?? 0}
        />

        {/*
          The conflict the engine found.

          The banner sends the user to the day, where the conflict is
          resolved: the workspace never moves an activity by itself.
        */}
        <PlanConflictBanner
          conflicts={day?.conflicts ?? []}
          testId="plan-conflicts"
        />

        {errorMessage ? (
          <p
            className="rounded-[var(--radius-control)] border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
            data-testid="plan-error"
            role="status"
          >
            {errorMessage}
          </p>
        ) : null}

        {/*
          The workspace itself.

          The stream of the day takes the wide column and the tools of the
          user take the narrow one, so the day reads first and the tools stay
          within reach.
        */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="flex flex-col gap-6 lg:col-span-8">
            <PlanTimeline
              busyId={busyId}
              items={day?.items ?? []}
              onComplete={(item) => void complete(item)}
              testId="plan-timeline-section"
            />
          </div>

          <aside className="flex flex-col gap-6 lg:col-span-4">
            <PlanQuickAdd
              busy={isAdding}
              date={day?.date ?? ""}
              errorMessage={null}
              notice={notice}
              onSubmit={(input) => void add(input)}
              testId="plan-quick-add"
            />

            <PlanWeekOverview
              days={week?.days ?? []}
              summary={
                week?.summary ?? {
                  totalItems: 0,
                  completedItems: 0,
                  missedItems: 0,
                  remainingItems: 0,
                  workoutMinutes: 0,
                  caloriesBurned: null,
                  workoutItems: 0,
                  recoveryItems: 0,
                }
              }
              testId="plan-week"
            />

            <PlanNutritionPanel diary={diary} testId="plan-nutrition" />

            <PlanPreferencesPanel
              preferences={preferences}
              testId="plan-preferences"
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
