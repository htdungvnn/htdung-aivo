"use client";

import { useCallback, useEffect, useState } from "react";

import type { BodyMeasurement } from "@aivo/types";
import {
  changeSinceLastLabel,
  historyRows,
  measuredAtLabel,
  weightLabel,
} from "@aivo/body-content";
import { parseOptionalNumber } from "@aivo/validation";

import { createBodyMeasurement, listBodyMeasurements } from "./api";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { Button, EmptyState, ErrorState, Panel } from "@aivo/ui";

/**
 * The weight screen of the profile.
 *
 * The screen records the weight of the user and shows the history of the
 * measurements. Every number comes from the server: the screen never
 * calculates a BMI, never decides whether a weight is plausible and never
 * decides which day a measurement belongs to.
 *
 * The form is deliberately short. A user who weighs themselves wants a number
 * and a moment, and everything else is optional.
 */
type LoadState = "loading" | "ready" | "error";
type SaveState = "idle" | "saving" | "saved" | "error";

const BODY_FAT_BOUNDS = { min: 1, max: 70 };
const WAIST_BOUNDS = { min: 30, max: 300 };

export function BodyScreen() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [weight, setWeight] = useState("");
  const [bodyFat, setBodyFat] = useState("");
  const [waist, setWaist] = useState("");
  const [measuredAt, setMeasuredAt] = useState(() => toLocalInputValue(new Date()));

  const [weightError, setWeightError] = useState<string | null>(null);
  const [bodyFatError, setBodyFatError] = useState<string | null>(null);
  const [waistError, setWaistError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);

  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void listBodyMeasurements({ limit: 30 })
      .then((result) => {
        if (!active) {
          return;
        }
        setMeasurements(result);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }
        setLoadError(failureMessage(caught, "body.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  const save = useCallback(async () => {
    setWeightError(null);
    setBodyFatError(null);
    setWaistError(null);
    setDateError(null);
    setSaveError(null);

    const parsedWeight = parseOptionalNumber(weight, {
      min: 20,
      max: 400,
    });

    if (parsedWeight === null || parsedWeight === "invalid") {
      setWeightError(t("body.invalidWeight"));
      return;
    }

    const parsedBodyFat = parseOptionalNumber(bodyFat, BODY_FAT_BOUNDS);
    if (parsedBodyFat === "invalid") {
      setBodyFatError(t("body.invalidBodyFat"));
      return;
    }

    const parsedWaist = parseOptionalNumber(waist, WAIST_BOUNDS);
    if (parsedWaist === "invalid") {
      setWaistError(t("body.invalidWaist"));
      return;
    }

    const moment = new Date(measuredAt);
    if (Number.isNaN(moment.getTime())) {
      setDateError(t("body.invalidDate"));
      return;
    }

    setSaveState("saving");

    try {
      const stored = await createBodyMeasurement({
        weightKg: parsedWeight,
        measuredAt: moment.toISOString(),
        ...(parsedBodyFat === null ? {} : { bodyFatPercent: parsedBodyFat }),
        ...(parsedWaist === null ? {} : { waistCm: parsedWaist }),
      });

      setMeasurements((current) => [...current, stored]);
      setWeight("");
      setBodyFat("");
      setWaist("");
      setMeasuredAt(toLocalInputValue(new Date()));
      setSaveState("saved");
    } catch (caught) {
      setSaveError(failureMessage(caught, "body.saveFailed"));
      setSaveState("error");
    }
  }, [bodyFat, failureMessage, measuredAt, t, waist, weight]);

  const rows = historyRows(measurements);
  const change = changeSinceLastLabel(locale, measurements);

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("body.title")}
        </h1>
        <p className="text-[1.0625rem] text-muted">{t("body.subtitle")}</p>
      </header>

      <Panel title={t("body.addMeasurement")}>
        <form
          className="flex flex-col gap-5"
          data-testid="body-form"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              error={weightError}
              id="body-weight"
              label={t("body.weightKg")}
              onChange={setWeight}
              testId="body-weight-input"
              value={weight}
            />

            <Field
              error={dateError}
              id="body-measured-at"
              label={t("body.measuredAt")}
              onChange={setMeasuredAt}
              testId="body-measured-at-input"
              type="datetime-local"
              value={measuredAt}
            />

            <Field
              error={bodyFatError}
              hint={t("body.optional")}
              id="body-fat"
              label={t("body.bodyFat")}
              onChange={setBodyFat}
              testId="body-fat-input"
              value={bodyFat}
            />

            <Field
              error={waistError}
              hint={t("body.optional")}
              id="body-waist"
              label={t("body.waist")}
              onChange={setWaist}
              testId="body-waist-input"
              value={waist}
            />
          </div>

          {saveError ? (
            <p className="text-sm text-danger" data-testid="body-save-error">
              {saveError}
            </p>
          ) : null}

          {saveState === "saved" ? (
            <p className="text-sm text-brand" data-testid="body-save-success">
              {t("body.saved")}
            </p>
          ) : null}

          <div className="flex items-center gap-4">
            <Button
              data-testid="body-save"
              disabled={saveState === "saving"}
              type="submit"
            >
              {saveState === "saving" ? t("body.saving") : t("body.save")}
            </Button>
          </div>
        </form>
      </Panel>

      <Panel title={t("body.history")}>
        {loadState === "loading" ? (
          <p className="text-sm text-muted">{t("common.loading")}</p>
        ) : null}

        {loadState === "error" ? (
          <ErrorState
            title={loadError ?? t("body.loadFailed")}
            onRetry={load}
            retryLabel={t("common.tryAgain")}
          />
        ) : null}

        {loadState === "ready" && rows.length === 0 ? (
          <EmptyState
            description={t("body.emptyHint")}
            title={t("body.empty")}
          />
        ) : null}

        {loadState === "ready" && rows.length > 0 ? (
          <>
            {change ? (
              <p className="text-sm text-muted" data-testid="body-change">
                {t("body.changeSinceLast")}: {change}
              </p>
            ) : null}

            <ul className="mt-4 flex flex-col" data-testid="body-history">
              {rows.map((measurement) => (
                <li
                  className="flex flex-wrap items-baseline justify-between gap-3 border-t border-line py-3 first:border-t-0"
                  key={measurement.id}
                >
                  <span className="text-[1.0625rem] font-medium text-ink">
                    {weightLabel(locale, measurement)}
                  </span>
                  <span className="text-sm text-muted">
                    {measuredAtLabel(locale, measurement.measuredAt)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </Panel>
    </div>
  );
}

/**
 * One field of the form.
 *
 * The label is always visible and the error is announced, so the form never
 * relies on the color alone to show a problem.
 */
function Field({
  error,
  hint,
  id,
  label,
  onChange,
  testId,
  type = "text",
  value,
}: {
  error: string | null;
  hint?: string;
  id: string;
  label: string;
  onChange: (value: string) => void;
  testId: string;
  type?: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-ink" htmlFor={id}>
        {label}
      </label>

      <input
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={error ? true : undefined}
        className="min-h-11 rounded-[var(--radius-control)] border border-line bg-surface-alt px-4 py-2 text-[1.0625rem] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        data-testid={testId}
        id={id}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        value={value}
      />

      {hint ? <p className="text-xs text-muted">{hint}</p> : null}

      {error ? (
        <p
          className="text-sm text-danger"
          data-testid={`${testId}-error`}
          id={`${id}-error`}
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * A moment, as the value of a `datetime-local` field.
 *
 * The field carries the local time of the device, because that is the
 * calendar the user thinks in.
 */
function toLocalInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
