"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@/src/features/auth/hooks/use-auth";
import { saveReturnPath } from "@/src/features/auth/hooks/use-return-path";
import { useOnboardingGuard } from "@/src/features/onboarding/hooks/use-onboarding-guard";
import { useLocale } from "@/src/features/settings/locale-provider";

import { AppShell } from "@/src/features/navigation/app-shell";
import { NavigationProvider } from "@/src/features/navigation/navigation-events";

/**
 * The layout of the signed-in area.
 *
 * The layout renders the navigation around every screen of the app, so the
 * five destinations are reachable from everywhere and the information
 * architecture stays the same on every screen.
 *
 * The layout also guards the area: a visitor without a session is sent to the
 * sign-in screen and comes back to the screen they were on, and a user whose
 * onboarding is not finished is sent to the onboarding. The guard runs once
 * per area, not once per screen.
 */
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { state } = useAuth();
  const { t } = useLocale();
  const { canShowApp, needsOnboarding } = useOnboardingGuard();

  // Protected content must not be rendered before the session is validated.
  useEffect(() => {
    if (state === "unauthenticated") {
      // The screen the visitor was on is remembered, so the sign-in returns
      // them there instead of to the home screen.
      saveReturnPath(pathname);
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [pathname, state, router]);

  // The server owns the onboarding state, so the app area is only offered
  // once it is known.
  useEffect(() => {
    if (needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [needsOnboarding, router]);

  if (state === "unknown" || !canShowApp) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-sm text-muted">{t("common.loading")}</p>
      </main>
    );
  }

  return (
    <NavigationProvider>
      <AppShell>{children}</AppShell>
    </NavigationProvider>
  );
}