import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { unitOptions } from "@aivo/onboarding-content";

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
 * The preferences of the user.
 *
 * The unit system is the only server-backed preference that exists today:
 * the client stores the theme and the language on the device, and the
 * weekly report owns the delivery of the report.
 */
export function PreferencesScreen() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const colors = useSettingsColors();

  const { loadState, preferences, saveState, refresh, save } =
    useProfilePreferences();

  if (loadState === "loading") {
    return (
      <ProfileScreenShell
        description={t("settings.preferences.description")}
        title={t("settings.preferences.title")}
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
        description={t("settings.preferences.description")}
        title={t("settings.preferences.title")}
      >
        <ErrorState
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          title={t("settings.preferences.loadFailed")}
        />
      </ProfileScreenShell>
    );
  }

  const units = preferences?.units ?? "METRIC";

  return (
    <ProfileScreenShell
      description={t("settings.preferences.description")}
      title={t("settings.preferences.title")}
    >
      <View style={styles.section}>
        <SettingsSectionLabel>
          {t("settings.preferences.units")}
        </SettingsSectionLabel>

        <SettingsCard>
          <AivoText style={[styles.hint, { color: colors.muted }]}>
            {t("settings.preferences.unitsDescription")}
          </AivoText>

          <View style={styles.options}>
            {unitOptions(locale).map((choice) => {
              const active = choice.value === units;

              return (
                <AivoText
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  key={choice.value}
                  onPress={() => {
                    void save({ units: choice.value });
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

          {saveState === "saved" ? (
            <AivoText style={{ color: colors.brand }} testID="preferences-saved">
              {t("settings.preferences.saved")}
            </AivoText>
          ) : null}

          {saveState === "error" ? (
            <AivoText style={{ color: colors.danger }} testID="preferences-error">
              {t("settings.preferences.saveFailed")}
            </AivoText>
          ) : null}
        </SettingsCard>
      </View>

      <View style={styles.section}>
        <SettingsSectionLabel>
          {t("settings.preferences.reportPreferences")}
        </SettingsSectionLabel>

        <SettingsCard>
          <AivoText style={[styles.hint, { color: colors.muted }]}>
            {t("settings.preferences.reportPreferencesDescription")}
          </AivoText>

          <Button
            label={t("settings.preferences.openReportPreferences")}
            onPress={() => router.push("/profile/notifications/report")}
            variant="secondary"
          />
        </SettingsCard>
      </View>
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
  hint: {
    ...Typography.small,
    paddingVertical: FeatureSpacing.md,
  },
});
