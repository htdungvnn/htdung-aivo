"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useLocale } from "@/src/features/settings/locale-provider";

import { getTrial } from "./api";

/** From this many days left the chip asks for attention. */
const URGENT_DAYS = 2;

/**
 * A compact reminder of the running trial, shown on the Home page.
 *
 * It renders nothing unless the trial is active, and a failed read stays
 * silent: a reminder never becomes an error banner.
 */
export function TrialChip() {
  const { t } = useLocale();
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    void getTrial()
      .then((trial) => {
        if (active && trial.active && trial.daysRemaining !== null) {
          setDays(Math.max(0, trial.daysRemaining));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  if (days === null) {
    return null;
  }

  const urgent = days <= URGENT_DAYS;

  return (
    <Link
      className={`flex min-h-11 w-fit items-center rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        urgent
          ? "bg-brand-surface text-on-brand-surface"
          : "border border-brand/30 bg-brand/10 text-brand"
      }`}
      data-testid="trial-chip"
      data-urgent={urgent ? "true" : "false"}
      href="/profile/subscription"
    >
      {t("subscription.trial.chip", { days })}
    </Link>
  );
}
