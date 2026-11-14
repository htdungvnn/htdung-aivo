"use client";

import { ScheduleTodayScreen } from "@/src/features/schedule/schedule-today-screen";

/**
 * The schedule of the day.
 *
 * The screen shows the plan the API built for the day of the user. The
 * guard of the signed-in area lives in the layout of the area, so the
 * screen only renders the schedule.
 */
export default function PlanTodayPage() {
  return <ScheduleTodayScreen />;
}
