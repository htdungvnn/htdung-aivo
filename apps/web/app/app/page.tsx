"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/src/features/auth/hooks/use-auth";
import { Dashboard } from "@/src/features/dashboard/dashboard-screen";
import { getOnboardingState } from "@/src/features/onboarding/api";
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

  // Protected content must not be rendered before the session is validated.
  useEffect(() => {
    if (state === "unauthenticated") {
      router.replace("/login");
    }
  }, [state, router]);

  // The server owns the onboarding state, so the home screen asks it before
  // it shows anything.
  useEffect(() => {
    if (state !== "authenticated") {
      return;
    }

    let active = true;
    void getOnboardingState()
      .then((onboarding) => {
        if (!active) {
          return;
        }
        if (onboarding.status !== "COMPLETED") {
          router.replace("/onboarding");
        }
      })
      .catch(() => {
        // A failed lookup must not trap the user on a blank screen; the home
        // screen stays available and the onboarding is offered again.
      });

    return () => {
      active = false;
    };
  }, [router, state]);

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
