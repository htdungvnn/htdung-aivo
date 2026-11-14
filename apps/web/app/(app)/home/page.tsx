"use client";

import { useLocale } from "@/src/features/settings/locale-provider";
import { Dashboard } from "@/src/features/dashboard/dashboard-screen";
import { SettingsMenu } from "@/src/features/settings/settings-menu";

/**
 * The Home destination.
 *
 * The Home answers the question "what matters today?". The screen shows the
 * dashboard, because the dashboard is the first thing a user wants to see
 * after they sign in.
 *
 * The guard of the signed-in area lives in the layout of the area, so the
 * screen only renders the dashboard.
 */
export default function HomePage() {
  const { t } = useLocale();

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 pt-10">
        <p className="text-sm font-semibold tracking-wide text-brand">AIVO</p>
        <SettingsMenu />
      </div>

      <Dashboard />
    </div>
  );
}