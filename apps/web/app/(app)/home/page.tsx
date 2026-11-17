"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { useLocale } from "@/src/features/settings/locale-provider";
import {
  Dashboard,
  type DashboardView,
} from "@/src/features/dashboard/dashboard-screen";
import { PageTabs } from "@/src/features/navigation/page-tabs";

/**
 * The Home destination.
 *
 * The Home answers the question "what matters today?". The page holds two
 * views: "Hôm nay", the day itself, and "Lịch sử theo tuần", the history of
 * the period. The view lives in the URL (`/home?view=history`), so a link can
 * open the history directly, as on Mobile.
 *
 * The guard of the signed-in area lives in the layout of the area, so the
 * screen only renders the dashboard.
 */
export default function HomePage() {
  return (
    <div className="min-h-screen bg-canvas">
      <Suspense fallback={null}>
        <HomeContent />
      </Suspense>
    </div>
  );
}

function HomeContent() {
  const { t } = useLocale();
  const searchParams = useSearchParams();
  const view: DashboardView =
    searchParams.get("view") === "history" ? "history" : "today";

  return (
    <div className="px-6 pt-10">
      <h1 className="mx-auto max-w-4xl text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
        {t("dashboard.title")}
      </h1>

      <PageTabs
        label={t("dashboard.title")}
        tabs={[
          { id: "today", label: t("common.today"), href: "/home" },
          {
            id: "history",
            label: t("dashboard.view.history"),
            href: "/home?view=history",
          },
        ]}
        testId="home-view"
        value={view}
      />

      <div className="-mx-6 mt-4">
        <Dashboard view={view} />
      </div>
    </div>
  );
}
