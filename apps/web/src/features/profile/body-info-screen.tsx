"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { formatNumber } from "@aivo/i18n";
import type {
  ProfileBodyResponse,
  ProfileNutritionTarget,
  ProfilePhysiologicalProfile,
} from "@aivo/types";
import { measurementField } from "@aivo/units";
import { Button, ErrorState, Panel } from "@aivo/ui";

import { ApiError } from "@/src/lib/api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { getProfileBody, saveProfileBody } from "./api";
import { ProfileScreenShell } from "./profile-shell";

/**
 * The body details behind the nutrition target.
 *
 * The screen only collects four values and sends them in cm and kg. The
 * server owns the target, so the screen shows what the response says and
 * never calculates a calorie.
 */
type LoadState = "loading" | "ready" | "error";
type SaveState = "idle" | "saving" | "saved" | "error";

const AGE_MIN = 13;
const AGE_MAX = 100;
// The stored ranges of the API, in cm and kg.
const HEIGHT_CM = { min: 100, max: 250 };
const WEIGHT_KG = { min: 30, max: 300 };

const INPUT_CLASS =
  "min-h-11 w-full rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function parseNumber(raw: string): number | null {
  const trimmed = raw.trim();

  if (trimmed === "") {
    return null;
  }

  const parsed = Number(trimmed);

  return Number.isFinite(parsed) ? parsed : null;
}

export function BodyInfoScreen() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [units, setUnits] = useState<"METRIC" | "IMPERIAL">("METRIC");
  const [ageInput, setAgeInput] = useState("");
  const [profile, setProfile] = useState<ProfilePhysiologicalProfile | null>(
    null,
  );
  const [heightInput, setHeightInput] = useState("");
  const [weightInput, setWeightInput] = useState("");
  const [target, setTarget] = useState<ProfileNutritionTarget | null>(null);

  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [hasPlan, setHasPlan] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const inFlight = useRef(false);

  const heightField = measurementField("HEIGHT", units);
  const weightField = measurementField("WEIGHT", units);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getProfileBody()
      .then((body: ProfileBodyResponse) => {
        if (!active) {
          return;
        }

        const height = measurementField("HEIGHT", body.units);
        const weight = measurementField("WEIGHT", body.units);

        setUnits(body.units);
        setAgeInput(body.age === null ? "" : String(body.age));
        setProfile(body.physiologicalProfile);
        setHeightInput(
          body.heightCm === null ? "" : String(height.toDisplay(body.heightCm)),
        );
        setWeightInput(
          body.weightKg === null ? "" : String(weight.toDisplay(body.weightKg)),
        );
        setTarget(body.nutrition);
        setLoadState("ready");
      })
      .catch(() => {
        if (active) {
          setLoadState("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => load(), [load]);

  const age = parseNumber(ageInput);
  const heightDisplayed = parseNumber(heightInput);
  const weightDisplayed = parseNumber(weightInput);
  const heightCm =
    heightDisplayed === null ? null : heightField.fromDisplay(heightDisplayed);
  const weightKg =
    weightDisplayed === null ? null : weightField.fromDisplay(weightDisplayed);

  const complete =
    age !== null &&
    profile !== null &&
    heightCm !== null &&
    weightKg !== null;
  const inRange =
    complete &&
    Number.isInteger(age) &&
    age >= AGE_MIN &&
    age <= AGE_MAX &&
    heightCm >= HEIGHT_CM.min &&
    heightCm <= HEIGHT_CM.max &&
    weightKg >= WEIGHT_KG.min &&
    weightKg <= WEIGHT_KG.max;
  const isSaving = saveState === "saving";

  const touched = (action: () => void) => () => {
    action();
    setSaveState("idle");
    setErrorText(null);
  };

  const save = useCallback(async () => {
    if (
      inFlight.current ||
      age === null ||
      profile === null ||
      heightCm === null ||
      weightKg === null ||
      !inRange
    ) {
      return;
    }

    inFlight.current = true;
    setSaveState("saving");
    setErrorText(null);

    try {
      const stored = await saveProfileBody({
        age,
        physiologicalProfile: profile,
        heightCm,
        weightKg,
      });

      setTarget(stored.nutrition);
      setHasPlan(stored.hasPlan);
      setSaveState("saved");
    } catch (caught) {
      setErrorText(
        caught instanceof ApiError && caught.code === "INVALID_REQUEST"
          ? t("settings.body.invalid")
          : failureMessage(caught, "settings.body.saveFailed"),
      );
      setSaveState("error");
    } finally {
      inFlight.current = false;
    }
  }, [age, failureMessage, heightCm, inRange, profile, t, weightKg]);

  const shellProps = {
    description: t("settings.body.description"),
    title: t("settings.body.title"),
  };

  if (loadState === "loading") {
    return (
      <ProfileScreenShell {...shellProps}>
        <p className="text-sm text-muted">{t("common.loading")}</p>
      </ProfileScreenShell>
    );
  }

  if (loadState === "error") {
    return (
      <ProfileScreenShell {...shellProps}>
        <ErrorState
          onRetry={load}
          retryLabel={t("common.tryAgain")}
          title={t("settings.body.loadFailed")}
        />
      </ProfileScreenShell>
    );
  }

  const hint = !complete
    ? t("settings.body.incomplete")
    : !inRange
      ? t("settings.body.invalid")
      : null;

  const options: { value: ProfilePhysiologicalProfile; label: string }[] = [
    { value: "FEMALE", label: t("settings.body.female") },
    { value: "MALE", label: t("settings.body.male") },
  ];

  return (
    <ProfileScreenShell {...shellProps}>
      <Panel title={t("settings.body.targetTitle")}>
        <p className="text-base font-semibold text-ink" data-testid="body-target">
          {target
            ? t("settings.body.target", {
                calories: formatNumber(locale, target.dailyCalories),
                protein: formatNumber(locale, target.proteinGrams),
              })
            : t("settings.body.noTarget")}
        </p>
        <p className="mt-2 text-sm text-muted">{t("settings.body.notMedical")}</p>
      </Panel>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <Panel title={t("settings.body.title")}>
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label
                className="text-sm font-semibold text-ink"
                htmlFor="body-age"
              >
                {t("settings.body.age")}
              </label>
              <input
                className={INPUT_CLASS}
                id="body-age"
                inputMode="numeric"
                max={AGE_MAX}
                min={AGE_MIN}
                onChange={(event) =>
                  touched(() => setAgeInput(event.target.value))()
                }
                type="number"
                value={ageInput}
              />
            </div>

            <fieldset
              aria-describedby="body-profile-hint"
              className="flex flex-col gap-2"
            >
              <legend className="text-sm font-semibold text-ink">
                {t("settings.body.physiologicalProfile")}
              </legend>
              <div className="flex flex-wrap gap-2">
                {options.map((option) => (
                  <label
                    className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                      profile === option.value
                        ? "border-brand bg-mist text-brand"
                        : "border-line bg-surface text-muted"
                    }`}
                    key={option.value}
                  >
                    <input
                      checked={profile === option.value}
                      className="accent-[var(--color-brand)]"
                      name="body-physiological-profile"
                      onChange={() => touched(() => setProfile(option.value))()}
                      type="radio"
                      value={option.value}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
              <p className="text-sm text-muted" id="body-profile-hint">
                {t("settings.body.physiologicalProfileHint")}
              </p>
            </fieldset>

            <div className="flex flex-col gap-2">
              <label
                className="text-sm font-semibold text-ink"
                htmlFor="body-height"
              >
                {t("settings.body.height")} ({heightField.unit})
              </label>
              <input
                className={INPUT_CLASS}
                id="body-height"
                inputMode="decimal"
                max={heightField.max}
                min={heightField.min}
                onChange={(event) =>
                  touched(() => setHeightInput(event.target.value))()
                }
                placeholder={String(heightField.typical)}
                type="number"
                value={heightInput}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label
                className="text-sm font-semibold text-ink"
                htmlFor="body-weight"
              >
                {t("settings.body.weight")} ({weightField.unit})
              </label>
              <input
                className={INPUT_CLASS}
                id="body-weight"
                inputMode="decimal"
                max={weightField.max}
                min={weightField.min}
                onChange={(event) =>
                  touched(() => setWeightInput(event.target.value))()
                }
                placeholder={String(weightField.typical)}
                type="number"
                value={weightInput}
              />
            </div>
          </div>

          {hint ? (
            <p className="mt-4 text-sm text-muted" data-testid="body-hint">
              {hint}
            </p>
          ) : null}

          <div className="mt-6">
            <Button disabled={!inRange || isSaving} type="submit">
              {isSaving ? t("settings.body.saving") : t("settings.body.save")}
            </Button>
          </div>
        </Panel>
      </form>

      <div aria-live="polite" role="status">
        {saveState === "saved" ? (
          <p className="text-sm text-brand" data-testid="body-saved">
            {hasPlan ? t("settings.body.saved") : t("settings.body.savedNoPlan")}
          </p>
        ) : null}
      </div>

      {errorText ? (
        <p className="text-sm text-danger" data-testid="body-error" role="alert">
          {errorText}
        </p>
      ) : null}
    </ProfileScreenShell>
  );
}
