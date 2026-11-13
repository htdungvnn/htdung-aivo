"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/src/features/auth/hooks/use-auth";
import { getOnboardingState } from "@/src/features/onboarding/api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { SettingsMenu } from "@/src/features/settings/settings-menu";

/**
 * The signed-in home screen.
 *
 * The landing page owns `/`; the protected experience lives here.
 */
export default function AppHome() {
  const router = useRouter();
  const { state, user, logout } = useAuth();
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
    <main className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <section className="mx-auto flex max-w-4xl flex-col gap-8">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-semibold tracking-wide text-brand">
            AIVO
          </p>
          <SettingsMenu />
        </div>

        <div className="flex flex-col gap-4">
          <h1 className="max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">
            {t("app.headline")}
          </h1>
          <p className="text-lg leading-8 text-muted">
            {t("app.signedInAs", {
              account: user?.email ?? user?.displayName ?? t("app.yourAccount"),
            })}
          </p>
        </div>

        <Link
          className="w-fit rounded-full bg-brand-surface px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
          href="/nutrition"
        >
          {t("app.openNutrition")}
        </Link>

        <button
          className="w-fit rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-mist"
          onClick={() => void logout()}
          type="button"
        >
          {t("auth.signOut")}
        </button>
      </section>
    </main>
  );
}
