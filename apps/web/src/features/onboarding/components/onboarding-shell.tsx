"use client";

import type { ReactNode } from "react";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The frame of every onboarding screen.
 *
 * On a wide screen the frame is split in two: the left side explains why
 * AIVO asks, the right side holds the single decision of the step. The
 * attention stays on one question.
 */
export function OnboardingShell({
  context,
  onSkip,
  children,
}: {
  context?: ReactNode;
  onSkip?: () => void;
  children: ReactNode;
}) {
  const { t } = useLocale();

  return (
    <main className="min-h-screen bg-canvas px-5 py-8 text-ink sm:px-8 lg:py-16">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-[1240px] flex-col">
        <header className="flex items-center justify-between">
          <p className="text-base font-extrabold tracking-[-0.02em] text-brand">
            AIVO
          </p>
          {onSkip ? (
            <button
              className="text-sm font-medium text-muted transition-colors hover:text-brand"
              data-testid="onboarding-skip"
              onClick={onSkip}
              type="button"
            >
              {t("onboarding.continueLater")}
            </button>
          ) : null}
        </header>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-20">
          {context ? <div className="hidden lg:block">{context}</div> : null}
          <div className="w-full max-w-[34rem]">{children}</div>
        </div>
      </div>
    </main>
  );
}
