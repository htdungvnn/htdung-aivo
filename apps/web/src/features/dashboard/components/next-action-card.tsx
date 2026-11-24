"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import type { NextAction } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";

import { nextActionView } from "../view-model";

/**
 * The next action of the day.
 *
 * The Home screen used to open with nine equal cards, so the user had to
 * read all of them and decide what to do. This card answers that question
 * once: it shows the single thing the user should do next, why it matters
 * and a button that starts it.
 *
 * The action comes from the server. The screen never decides what the user
 * should do and never writes the sentence: the dictionary writes it in the
 * language of the visitor.
 */
export function NextActionCard({ action }: { action: NextAction | null }) {
  const { t } = useLocale();

  const view = nextActionView(action);

  if (!view) {
    return (
      <section
        className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
        data-testid="dashboard-next-action-empty"
      >
        <h2 className="text-sm font-semibold tracking-wide text-brand/70">
          {t("dashboard.next.section")}
        </h2>
        <p className="mt-3 text-[1.0625rem] text-muted">
          {t("dashboard.next.empty")}
        </p>
      </section>
    );
  }

  const isComplete = view.titleKey === "dashboard.next.day_complete";

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-brand/25 bg-brand/5 p-8"
      data-testid="dashboard-next-action"
    >
      <h2 className="text-sm font-semibold tracking-wide text-brand/70">
        {t("dashboard.next.section")}
      </h2>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p
            className="flex items-center gap-3 text-[1.375rem] leading-tight font-bold tracking-[-0.02em] text-ink"
            data-testid="dashboard-next-action-title"
          >
            {isComplete ? (
              <CheckCircle2
                aria-hidden="true"
                className="h-6 w-6 shrink-0 text-brand"
                strokeWidth={1.8}
              />
            ) : null}
            {t(view.titleKey, view.values)}
          </p>

          <p
            className="text-[1.0625rem] text-muted"
            data-testid="dashboard-next-action-reason"
          >
            {t(view.reasonKey, view.values)}
          </p>
        </div>

        <Link
          className="inline-flex min-h-13 shrink-0 items-center gap-2 rounded-full bg-brand-surface px-7 py-4 text-base font-semibold text-on-brand-surface transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          data-testid="dashboard-next-action-cta"
          href={view.href}
        >
          {t("dashboard.next.cta")}
          <ArrowRight aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
        </Link>
      </div>
    </section>
  );
}
