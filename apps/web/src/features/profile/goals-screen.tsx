"use client";

import { useCallback, useEffect, useState } from "react";

import type { ProfileGoal } from "@aivo/types";
import { goalOptions } from "@aivo/onboarding-content";
import { formatWeight, parseWeightInput } from "@aivo/units";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { Button, ErrorState, Panel } from "@aivo/ui";

import { getProfilePreferences, saveProfilePreferences } from "./api";
import { ProfileScreenShell } from "./profile-shell";

/**
 * The goals of the user.
 *
 * The screen owns the goal and the target weight of the user. Both live on
 * the server, so the Web app and the Mobile app always show the same goal.
 *
 * The progress towards the goal is not calculated here: the server owns it,
 * and the dashboard is the screen that shows it.
 */
type LoadState = "loading" | "ready" | "error";
type SaveState = "idle" | "saving" | "saved" | "error";

export function GoalsScreen() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [goal, setGoal] = useState<ProfileGoal | null>(null);
  const [targetWeightKg, setTargetWeightKg] = useState<number | null>(null);
  const [units, setUnits] = useState<"METRIC" | "IMPERIAL">("METRIC");

  const [targetWeightInput, setTargetWeightInput] = useState("");
  const [weightError, setWeightError] = useState<string | null>(null);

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

        setGoal(preferences.primaryGoal);
        setTargetWeightKg(preferences.targetWeightKg);
        setUnits(preferences.units);
        setTargetWeightInput(
          preferences.targetWeightKg === null
            ? ""
            : String(preferences.targetWeightKg),
        );
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setSaveError(failureMessage(caught, "settings.goals.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  const saveGoal = useCallback(async () => {
    if (!goal) {
      return;
    }

    setSaveState("saving");
    setSaveError(null);

    try {
      const stored = await saveProfilePreferences({ primaryGoal: goal });

      setGoal(stored.primaryGoal);
      setSaveState("saved");
    } catch (caught) {
      setSaveError(failureMessage(caught, "settings.goals.saveFailed"));
      setSaveState("error");
    }
  }, [failureMessage, goal]);

  const saveTargetWeight = useCallback(async () => {
    setWeightError(null);
    setSaveState("idle");

    const trimmed = targetWeightInput.trim();

    if (trimmed.length === 0) {
      setWeightError(t("settings.goals.notSet"));
      return;
    }

    const parsed = parseWeightInput(trimmed, units);

    if (parsed === null) {
      setWeightError(t("body.invalidWeight"));
      return;
    }

    setSaveState("saving");

    try {
      const stored = await saveProfilePreferences({
        targetWeightKg: parsed,
      });

      setTargetWeightKg(stored.targetWeightKg);
      setSaveState("saved");
    } catch (caught) {
      setSaveError(failureMessage(caught, "settings.goals.saveFailed"));
      setSaveState("error");
    }
  }, [failureMessage, targetWeightInput, t, units]);

  const goalChoices = goalOptions(locale);

  if (loadState === "loading") {
    return (
      <ProfileScreenShell
        description={t("settings.goals.description")}
        title={t("settings.goals.title")}
      >
        <p className="text-sm text-muted">{t("common.loading")}</p>
      </ProfileScreenShell>
    );
  }

  if (loadState === "error") {
    return (
      <ProfileScreenShell
        description={t("settings.goals.description")}
        title={t("settings.goals.title")}
      >
        <ErrorState
          onRetry={load}
          retryLabel={t("common.tryAgain")}
          title={t("settings.goals.loadFailed")}
        />
      </ProfileScreenShell>
    );
  }

  return (
    <ProfileScreenShell
      description={t("settings.goals.description")}
      title={t("settings.goals.title")}
    >
      <Panel title={t("settings.goals.primaryGoal")}>
        <div
          aria-label={t("settings.goals.primaryGoal")}
          className="flex flex-wrap gap-2"
          role="radiogroup"
        >
          {goalChoices.map((choice) => {
            const active = choice.value === goal;

            return (
              <button
                aria-checked={active}
                className={`min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "border-brand bg-mist text-brand"
                    : "border-line bg-surface text-muted hover:bg-mist/50 hover:text-ink"
                }`}
                key={choice.value}
                onClick={() => {
                  setGoal(choice.value);
                  setSaveState("idle");
                }}
                role="radio"
                type="button"
              >
                {choice.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center gap-4">
          <Button
            disabled={saveState === "saving"}
            onClick={() => void saveGoal()}
          >
            {t("settings.goals.edit")}
          </Button>

          {saveState === "saved" ? (
            <p className="text-sm text-brand" data-testid="goals-saved">
              {t("settings.goals.saved")}
            </p>
          ) : null}
        </div>
      </Panel>

      <Panel title={t("settings.goals.targetWeight")}>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-ink" htmlFor="goals-target-weight">
            {t("settings.goals.targetWeight")} (
            {units === "IMPERIAL" ? "lb" : "kg"})
          </label>

          <input
            aria-describedby={weightError ? "goals-weight-error" : undefined}
            aria-invalid={weightError ? true : undefined}
            className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            data-testid="goals-target-weight-input"
            id="goals-target-weight"
            inputMode="decimal"
            onChange={(event) => setTargetWeightInput(event.target.value)}
            type="number"
            value={targetWeightInput}
          />

          {weightError ? (
            <p
              className="text-sm text-danger"
              data-testid="goals-target-weight-error"
              id="goals-weight-error"
              role="alert"
            >
              {weightError}
            </p>
          ) : null}
        </div>

        <p className="mt-4 text-sm text-muted">
          {targetWeightKg === null
            ? t("settings.goals.noTargetWeight")
            : formatWeight(targetWeightKg, units)}
        </p>

        <div className="mt-6 flex items-center gap-4">
          <Button
            disabled={saveState === "saving"}
            onClick={() => void saveTargetWeight()}
          >
            {t("common.save")}
          </Button>
        </div>
      </Panel>

      {saveError ? (
        <p className="text-sm text-danger" data-testid="goals-save-error">
          {saveError}
        </p>
      ) : null}
    </ProfileScreenShell>
  );
}
