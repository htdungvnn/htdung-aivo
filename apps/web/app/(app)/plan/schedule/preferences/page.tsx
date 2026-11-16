"use client";

import { SchedulePreferencesScreen } from "@/src/features/schedule/schedule-preferences-screen";

/**
 * The preferences of the schedule.
 *
 * The page tells the server when the user is free and when they prefer to
 * train, so the engine plans the week inside the right windows.
 */
export default function SchedulePreferencesPage() {
  return <SchedulePreferencesScreen />;
}
