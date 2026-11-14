"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/src/features/auth/hooks/use-auth";
import { Dashboard } from "@/src/features/dashboard/dashboard-screen";
import { useOnboardingGuard } from "@/src/features/onboarding/hooks/use-onboarding-guard";
import { useLocale } from "@/src/features/settings/locale-provider";
import { SettingsMenu } from "@/src/features/settings/settings-menu";

/**
 * The signed-in home screen.
 *
 * The landing page owns `/`; the protected experience lives here. The screen
 * shows the dashboard, because the dashboard is the first thing a user wants
 * to see after they sign in.
 */
export default function AppHome() {
  const router = useRouter();
  const { state } = useAuth();
  const { t } = useLocale();
  const { canShowApp, needsOnboarding } = useOnboardingGuard();

  // Protected content must not be rendered before the session is validated.
  useEffect(() => {
    if (state === "unauthenticated") {
      router.replace("/login");
    }
  }, [state, router]);

  // The server owns the onboarding state, so the home screen asks it before
  // it shows anything. A user who dismissed the onboarding keeps the
  // dashboard and is offered the flow again later.
  useEffect(() => {
    if (needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [needsOnboarding, router]);

  if (state === "unknown") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("common.loading")}</p>
      </main>
    );
  }

  if (state === "unauthenticated") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("app.redirectingToSignIn")}</p>
      </main>
    );
  }

  // The onboarding state is not known yet, so the dashboard waits. Showing it
  // would flash the wrong screen before the server answered.
  if (!canShowApp) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("common.loading")}</p>
      </main>
    );
  }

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
