"use client";

import { useCallback, useEffect, useState } from "react";

import { unitOptions } from "@aivo/onboarding-content";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { Button, ErrorState, Panel } from "@aivo/ui";

import { getProfilePreferences, saveProfilePreferences } from "./api";
import { ProfileScreenShell } from "./profile-shell";

/**
 * The preferences of the user.
 *
 * The unit system is the only server-backed preference that exists today:
 * the client stores the theme and the language on the device, and the
 * weekly report owns the delivery of the report.
 */
type LoadState = "loading" | "ready" | "error";
type SaveState = "idle" | "saving" | "saved" | "error";

export function PreferencesScreen() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [units, setUnits] = useState<"METRIC" | "IMPERIAL">("METRIC");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getProfilePreferences()
      .then((preferences) => {
        if (!active) {
          return;
        }

        setUnits(preferences.units);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setSaveError(failureMessage(caught, "settings.preferences.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  const save = useCallback(
    async (next: "METRIC" | "IMPERIAL") => {
      setSaveState("saving");
      setSaveError(null);

      try {
        const stored = await saveProfilePreferences({ units: next });

        setUnits(stored.units);
        setSaveState("saved");
      } catch (caught) {
        setSaveError(failureMessage(caught, "settings.preferences.saveFailed"));
        setSaveState("error");
      }
    },
    [failureMessage],
  );

  const choices = unitOptions(locale);

  if (loadState === "loading") {
    return (
      <ProfileScreenShell
        description={t("settings.preferences.description")}
        title={t("settings.preferences.title")}
      >
        <p className="text-sm text-muted">{t("common.loading")}</p>
      </ProfileScreenShell>
    );
  }

  if (loadState === "error") {
    return (
      <ProfileScreenShell
        description={t("settings.preferences.description")}
        title={t("settings.preferences.title")}
      >
        <ErrorState
          onRetry={load}
          retryLabel={t("common.tryAgain")}
          title={t("settings.preferences.loadFailed")}
        />
      </ProfileScreenShell>
    );
  }

  return (
    <ProfileScreenShell
      description={t("settings.preferences.description")}
      title={t("settings.preferences.title")}
    >
      <Panel title={t("settings.preferences.units")}>
        <p className="text-sm text-muted">
          {t("settings.preferences.unitsDescription")}
        </p>

        <div
          aria-label={t("settings.preferences.units")}
          className="mt-4 flex flex-wrap gap-2"
          role="radiogroup"
        >
          {choices.map((choice) => {
            const active = choice.value === units;

            return (
              <button
                aria-checked={active}
                className={`min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "border-brand bg-mist text-brand"
                    : "border-line bg-surface text-muted hover:bg-mist/50 hover:text-ink"
                }`}
                key={choice.value}
                onClick={() => void save(choice.value)}
                role="radio"
                type="button"
              >
                {choice.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center gap-4">
          {saveState === "saving" ? (
            <p className="text-sm text-muted">{t("common.loading")}</p>
          ) : null}

          {saveState === "saved" ? (
            <p className="text-sm text-brand" data-testid="preferences-saved">
              {t("settings.preferences.saved")}
            </p>
          ) : null}
        </div>
      </Panel>

      <Panel title={t("settings.preferences.reportPreferences")}>
        <p className="text-sm text-muted">
          {t("settings.preferences.reportPreferencesDescription")}
        </p>

        <div className="mt-6">
          <a
            className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-mist"
            href="/progress/reports/preferences"
          >
            {t("settings.preferences.openReportPreferences")}
          </a>
        </div>
      </Panel>

      {saveError ? (
        <p className="text-sm text-danger" data-testid="preferences-save-error">
          {saveError}
        </p>
      ) : null}
    </ProfileScreenShell>
  );
}
