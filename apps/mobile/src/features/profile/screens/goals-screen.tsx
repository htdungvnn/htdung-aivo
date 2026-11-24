import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { goalOptions } from "@aivo/onboarding-content";
import { formatWeight, parseWeightInput } from "@aivo/units";
import type { ProfileGoal } from "@aivo/types";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { ErrorState } from "@/components/error-state";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { SettingsSectionLabel } from "@/features/settings/components/settings-section-label";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";

import { useProfilePreferences } from "../hooks/use-profile-preferences";
import { ProfileScreenShell } from "../profile-shell";

/**
 * The goals of the user.
 *
 * The screen owns the goal and the target weight of the user. Both live on
 * the server, so the Mobile app and the Web app always show the same goal.
 *
 * The progress towards the goal is not calculated here: the server owns it,
 * and the dashboard is the screen that shows it.
 */
export function GoalsScreen() {
  const { locale, t } = useLocale();
  const colors = useSettingsColors();

  const { loadState, preferences, saveState, refresh, save } =
    useProfilePreferences();

  const [goal, setGoal] = useState<ProfileGoal | null>(null);
  const [targetWeightInput, setTargetWeightInput] = useState("");
  const [weightError, setWeightError] = useState<string | null>(null);

  const units = preferences?.units ?? "METRIC";
  const selectedGoal = goal ?? preferences?.primaryGoal ?? null;

  const saveGoal = useCallback(async () => {
    if (!selectedGoal) {
      return;
    }

    await save({ primaryGoal: selectedGoal });
  }, [save, selectedGoal]);

  const saveTargetWeight = useCallback(async () => {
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

    setWeightError(null);

    await save({ targetWeightKg: parsed });
  }, [save, t, targetWeightInput, units]);

  if (loadState === "loading") {
    return (
      <ProfileScreenShell
        description={t("settings.goals.description")}
        title={t("settings.goals.title")}
      >
        <AivoText style={{ color: colors.muted }}>
          {t("common.loading")}
        </AivoText>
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
          onRetry={refresh}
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
      <View style={styles.section}>
        <SettingsSectionLabel>
          {t("settings.goals.primaryGoal")}
        </SettingsSectionLabel>

        <SettingsCard>
          <View style={styles.options}>
            {goalOptions(locale).map((choice) => {
              const active = choice.value === selectedGoal;

              return (
                <AivoText
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  key={choice.value}
                  onPress={() => {
                    setGoal(choice.value);
                  }}
                  style={[
                    styles.option,
                    {
                      backgroundColor: active ? colors.badge : colors.surfaceLow,
                      borderColor: active ? colors.brand : colors.hairline,
                      color: active ? colors.brand : colors.muted,
                    },
                  ]}
                >
                  {choice.label}
                </AivoText>
              );
            })}
          </View>

          <Button
            label={t("settings.goals.edit")}
            onPress={() => void saveGoal()}
            testID="goals-save-goal"
          />
        </SettingsCard>
      </View>

      <View style={styles.section}>
        <SettingsSectionLabel>
          {t("settings.goals.targetWeight")}
        </SettingsSectionLabel>

        <SettingsCard>
          <View style={styles.field}>
            <AivoText style={{ color: colors.muted }}>
              {t("settings.goals.targetWeight")} (
              {units === "IMPERIAL" ? "lb" : "kg"})
            </AivoText>

            <AivoInput
              keyboardType="decimal-pad"
              onChangeText={setTargetWeightInput}
              placeholder={t("settings.goals.notSet")}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceLow,
                  borderColor: weightError ? colors.danger : colors.hairline,
                  color: colors.ink,
                },
              ]}
              testID="goals-target-weight-input"
              value={targetWeightInput}
            />

            {weightError ? (
              <AivoText style={{ color: colors.danger }}>{weightError}</AivoText>
            ) : null}
          </View>

          <AivoText style={[styles.hint, { color: colors.muted }]}>
            {preferences?.targetWeightKg === null ||
            preferences?.targetWeightKg === undefined
              ? t("settings.goals.noTargetWeight")
              : formatWeight(preferences.targetWeightKg, units)}
          </AivoText>

          <Button
            label={t("common.save")}
            onPress={() => void saveTargetWeight()}
            testID="goals-save-weight"
          />
        </SettingsCard>
      </View>

      {saveState === "saved" ? (
        <AivoText style={{ color: colors.brand }} testID="goals-saved">
          {t("settings.goals.saved")}
        </AivoText>
      ) : null}

      {saveState === "error" ? (
        <AivoText style={{ color: colors.danger }} testID="goals-error">
          {t("settings.goals.saveFailed")}
        </AivoText>
      ) : null}
    </ProfileScreenShell>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: FeatureSpacing.sm,
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: FeatureSpacing.sm,
    paddingVertical: FeatureSpacing.md,
  },
  option: {
    minHeight: 44,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: FeatureRadius.pill,
    borderWidth: 1,
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
    overflow: "hidden",
  },
  field: {
    gap: FeatureSpacing.sm,
    paddingVertical: FeatureSpacing.md,
  },
  input: {
    minHeight: 44,
    borderRadius: FeatureRadius.md,
    borderWidth: 1,
    paddingHorizontal: FeatureSpacing.lg,
    fontSize: 17,
  },
  hint: {
    ...Typography.small,
  },
});
