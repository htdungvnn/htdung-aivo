"use client";

import { useLocale } from "@/src/features/settings/locale-provider";
import { Dashboard } from "@/src/features/dashboard/dashboard-screen";

/**
 * The Home destination.
 *
 * The Home answers the question "what matters today?". The screen shows the
 * dashboard, because the dashboard is the first thing a user wants to see
 * after they sign in.
 *
 * The theme and the language live in the profile, so the screen shows the
 * report alone.
 *
 * The guard of the signed-in area lives in the layout of the area, so the
 * screen only renders the dashboard.
 */
export default function HomePage() {
  return (
    <div className="min-h-screen bg-canvas">
      <Dashboard />
    </div>
  );
}
