"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { formatNumber } from "@aivo/i18n";
import { goalOptions } from "@aivo/onboarding-content";
import { USER_INFO_FIELDS, type UserInfoSectionId } from "@aivo/settings-content";
import { measurementField } from "@aivo/units";
import type { ProfileBodyResponse, ProfilePreferencesResponse } from "@aivo/types";
import { ErrorState, Panel } from "@aivo/ui";

import { useLocale } from "@/src/features/settings/locale-provider";

import { getProfileBody, getProfilePreferences } from "./api";
import { ProfileScreenShell } from "./profile-shell";

/**
 * The information of the user.
 *
 * The screen shows everything AIVO knows about the body and the health of
 * the user: the goal, the target weight, the age, the physiological profile,
 * the height, the weight and the daily target they produce. Every row is a
 * door to the screen that edits it, so the value is never edited in place:
 * the value is written where the unit, the range and the keyboard are the
 * ones of the field.
 *
 * The screen never calculates a number: the body and the preferences come
 * from the server, and the target is the one the server computed.
 */
export function UserInfoScreen() {
  const { locale, t } = useLocale();

  const [body, setBody] = useState<ProfileBodyResponse | null>(null);
  const [preferences, setPreferences] = useState<ProfilePreferencesResponse | null>(
    null,
  );
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;

    void Promise.all([getProfileBody(), getProfilePreferences()])
      .then(([loadedBody, loadedPreferences]) => {
        if (!active) {
          return;
        }

        setBody(loadedBody);
        setPreferences(loadedPreferences);
      })
      .catch(() => {
        if (active) {
          setHasError(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (hasError) {
    return (
      <ProfileScreenShell
        description={t("userInfo.description")}
        title={t("userInfo.title")}
      >
        <ErrorState
          onRetry={() => window.location.reload()}
          retryLabel={t("common.tryAgain")}
          title={t("userInfo.loadFailed")}
        />
      </ProfileScreenShell>
    );
  }

  if (!body || !preferences) {
    return (
      <ProfileScreenShell
        description={t("userInfo.description")}
        title={t("userInfo.title")}
      >
        <p className="text-sm text-muted">{t("common.loading")}</p>
      </ProfileScreenShell>
    );
  }

  const heightField = measurementField("HEIGHT", body.units);
  const weightField = measurementField("WEIGHT", body.units);

  const goalLabel =
    goalOptions(locale).find(
      (option) => option.value === preferences.primaryGoal,
    )?.label ?? t("userInfo.notSet");

  /**
   * The value of a row, in the unit of the user.
   *
   * The value is `null` when the user never answered it, so the row shows
   * that the value is missing instead of showing a zero.
   */
  const valueOf = (id: UserInfoSectionId): string | null => {
    switch (id) {
      case "goal":
        return preferences.primaryGoal === null ? null : goalLabel;
      case "targetWeight":
        return preferences.targetWeightKg === null
          ? null
          : `${formatNumber(
              locale,
              weightField.toDisplay(preferences.targetWeightKg),
            )} ${weightField.unit}`;
      case "age":
        return body.age === null ? null : String(body.age);
      case "physiologicalProfile":
        return body.physiologicalProfile === null
          ? null
          : body.physiologicalProfile === "FEMALE"
            ? t("settings.body.female")
            : t("settings.body.male");
      case "height":
        return body.heightCm === null
          ? null
          : `${formatNumber(
              locale,
              heightField.toDisplay(body.heightCm),
            )} ${heightField.unit}`;
      case "weight":
        return body.weightKg === null
          ? null
          : `${formatNumber(
              locale,
              weightField.toDisplay(body.weightKg),
            )} ${weightField.unit}`;
      case "target":
        // The target is computed by the server, so it is shown in its own
        // panel and never in a row.
        return null;
    }
  };

  const rows = (ids: readonly UserInfoSectionId[]) =>
    ids.map((id) => {
      const field = USER_INFO_FIELDS.find((entry) => entry.id === id);

      if (!field) {
        return null;
      }

      const value = valueOf(field.id);

      return (
        <li key={field.id}>
          <Link
            className="flex items-center justify-between gap-4 py-4 transition-colors hover:bg-mist"
            data-testid={`user-info-${field.id}`}
            href={field.href}
          >
            <span className="flex flex-col gap-1">
              <span className="text-[1.0625rem] font-semibold text-ink">
                {t(field.labelKey)}
              </span>
              <span className="text-sm text-muted">
                {value ?? t("userInfo.notSet")}
              </span>
            </span>

            <span aria-hidden="true" className="text-muted">
              &rarr;
            </span>
          </Link>
        </li>
      );
    });

  return (
    <ProfileScreenShell
      description={t("userInfo.description")}
      title={t("userInfo.title")}
    >
      <Panel title={t("userInfo.goal")}>
        <ul className="flex flex-col divide-y divide-line">
          {rows(["goal", "targetWeight"])}
        </ul>
      </Panel>

      <Panel title={t("userInfo.body")}>
        <ul className="flex flex-col divide-y divide-line">
          {rows(["age", "physiologicalProfile", "height", "weight"])}
        </ul>
      </Panel>

      <Panel title={t("userInfo.target")}>
        <p className="text-base font-semibold text-ink" data-testid="user-info-target">
          {body.nutrition
            ? t("settings.body.target", {
                calories: formatNumber(locale, body.nutrition.dailyCalories),
                protein: formatNumber(locale, body.nutrition.proteinGrams),
              })
            : t("userInfo.targetUnavailable")}
        </p>

        <p className="mt-2 text-sm text-muted">{t("userInfo.notMedical")}</p>
      </Panel>

      <p className="text-sm text-muted">{t("userInfo.sensitive")}</p>
    </ProfileScreenShell>
  );
}
