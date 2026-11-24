import type { TranslationKey } from "@aivo/i18n";

/**
 * One section of the Plan destination.
 *
 * The sections are data, so the page renders them and a test reads them
 * without rendering anything. The Mobile client keeps its own list, in
 * `apps/mobile/src/features/navigation/plan-sections.ts`, because its icons
 * come from another set. The workout is left out: the session by camera is
 * a Mobile feature.
 */
export type PlanSection = {
  id: "today" | "week" | "calendar" | "missions" | "nutrition" | "preferences";
  labelKey: TranslationKey;
  href: string;
  testId: string;
};

/** The sections of the plan, in the order they are rendered. */
export const PLAN_SECTIONS: readonly PlanSection[] = [
  {
    id: "today",
    labelKey: "schedule.today.title",
    href: "/plan/today",
    testId: "plan-section-today",
  },
  {
    id: "week",
    labelKey: "schedule.week.title",
    href: "/plan/week",
    testId: "plan-section-week",
  },
  {
    id: "calendar",
    labelKey: "schedule.calendar.title",
    href: "/plan/calendar",
    testId: "plan-section-calendar",
  },
  {
    id: "missions",
    labelKey: "missions.title",
    href: "/home/missions",
    testId: "plan-section-missions",
  },
  {
    id: "nutrition",
    labelKey: "nav.nutrition",
    href: "/plan/nutrition",
    testId: "plan-section-nutrition",
  },
  {
    id: "preferences",
    labelKey: "schedule.preferences.title",
    href: "/plan/schedule/preferences",
    testId: "plan-section-preferences",
  },
];
