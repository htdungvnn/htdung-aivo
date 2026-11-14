"use client";

import { ScheduleWeekScreen } from "@/src/features/schedule/schedule-week-screen";

/**
 * The schedule of the week.
 *
 * The screen shows the seven days of the week the API built. The guard of
 * the signed-in area lives in the layout of the area, so the screen only
 * renders the week.
 */
export default function PlanWeekPage() {
  return <ScheduleWeekScreen />;
}
