/**
 * The settings of the app.
 *
 * The screen chooses the theme, the language and the voice of the coach.
 * Both preferences are stored on the device only: they are not synced to
 * the account and they never influence an authorization decision.
 */

import { ScrollView, StyleSheet, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SUPPORTED_LOCALES, type Locale } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { MaxContentWidth } from "@/constants/theme";
import { SettingsBackButton } from "@/features/settings/components/settings-back-button";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { SettingsField } from "@/features/settings/components/settings-field";
import { SettingsHeader } from "@/features/settings/components/settings-header";
import { SettingsSectionLabel } from "@/features/settings/components/settings-section-label";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useVoicePreferences } from "../coach/voice-provider";

/**
 * The settings of the app.
 *
 * The screen is the only place where the theme and the language are chosen.
 * Both preferences are stored on the device only: they are not synced to
 * the account and they never influence an authorization decision.
 *
 * The screen lives on the stack of the Profile destination, so it opens with
 * a back affordance.
 */
export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { mode, setMode } = useThemeMode();
  const { locale, setLocale, t } = useLocale();
  const { preferences, setPreferences } = useVoicePreferences();
  const colors = useSettingsColors();

  return (
    <SettingsField>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: insets.top + FeatureSpacing.lg,
            paddingBottom: insets.bottom + FeatureSpacing.xl,
          },
        ]}
      >
        <SettingsBackButton testID="device-settings-back" />

        <SettingsHeader title={t("settings.title")} />

        <View style={styles.section}>
          <SettingsSectionLabel>{t("settings.theme")}</SettingsSectionLabel>

          <SettingsCard>
            <View style={styles.options}>
              <Option
                active={mode === "dark"}
                label={t("settings.themeDark")}
                onSelect={() => setMode("dark")}
              />
              <Option
                active={mode === "light"}
                label={t("settings.themeLight")}
                onSelect={() => setMode("light")}
              />
            </View>
          </SettingsCard>
        </View>

        <View style={styles.section}>
          <SettingsSectionLabel>{t("settings.language")}</SettingsSectionLabel>

          <SettingsCard>
            <View style={styles.options}>
              {SUPPORTED_LOCALES.map((option: Locale) => (
                <Option
                  active={locale === option}
                  key={option}
                  label={
                    option === "vi"
                      ? t("settings.languageVi")
                      : t("settings.languageEn")
                  }
                  onSelect={() => setLocale(option)}
                />
              ))}
            </View>
          </SettingsCard>
        </View>

        <View style={styles.section}>
          <SettingsSectionLabel>{t("settings.coachVoice")}</SettingsSectionLabel>

          <SettingsCard>
            <ToggleRow
              disabled={false}
              label={t("settings.coachVoiceEnabled")}
              onChange={(enabled) =>
                setPreferences({ ...preferences, enabled })
              }
              value={preferences.enabled}
            />

            <ToggleRow
              disabled={!preferences.enabled}
              label={t("settings.coachVoiceAnnounceReps")}
              onChange={(announceReps) =>
                setPreferences({ ...preferences, announceReps })
              }
              value={preferences.announceReps}
            />
          </SettingsCard>
        </View>

        <View style={styles.section}>
          <SettingsSectionLabel>{t("settings.coachVoiceRate")}</SettingsSectionLabel>

          <SettingsCard>
            <View style={styles.options}>
              <Option
                active={preferences.rate <= 0.85}
                label={t("settings.coachVoiceSlow")}
                onSelect={() => setPreferences({ ...preferences, rate: 0.75 })}
              />
              <Option
                active={preferences.rate > 0.85 && preferences.rate < 1.15}
                label={t("settings.coachVoiceNormal")}
                onSelect={() => setPreferences({ ...preferences, rate: 1 })}
              />
              <Option
                active={preferences.rate >= 1.15}
                label={t("settings.coachVoiceFast")}
                onSelect={() => setPreferences({ ...preferences, rate: 1.25 })}
              />
            </View>
          </SettingsCard>
        </View>

        <AivoText style={[styles.hint, { color: colors.muted }]}>
          {t("settings.preferencesStoredLocally")}
        </AivoText>
      </ScrollView>
    </SettingsField>
  );
}

/**
 * One switch of a group.
 */
function ToggleRow({
  disabled,
  label,
  onChange,
  value,
}: {
  disabled: boolean;
  label: string;
  onChange: (value: boolean) => void;
  value: boolean;
}) {
  const colors = useSettingsColors();

  return (
    <View style={styles.toggleRow}>
      <AivoText
        style={[
          styles.toggleLabel,
          {
            color: disabled ? colors.muted : colors.ink,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        {label}
      </AivoText>
      <Switch
        accessibilityLabel={label}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: colors.hairline, true: colors.brand }}
        value={value}
      />
    </View>
  );
}

/** One option of a group. */
function Option({
  active,
  label,
  onSelect,
}: {
  active: boolean;
  label: string;
  onSelect: () => void;
}) {
  const colors = useSettingsColors();

  return (
    <AivoText
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      onPress={onSelect}
      style={[
        styles.option,
        {
          backgroundColor: active ? colors.badge : colors.surfaceLow,
          borderColor: active ? colors.brand : colors.hairline,
          color: active ? colors.brand : colors.muted,
        },
      ]}
    >
      {label}
    </AivoText>
  );
}

const styles = StyleSheet.create({
  scroll: {
    gap: FeatureSpacing.xl,
    paddingHorizontal: FeatureSpacing.lg,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
  },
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
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: FeatureSpacing.md,
    minHeight: 44,
    paddingVertical: FeatureSpacing.md,
  },
  toggleLabel: {
    flex: 1,
    fontSize: 15,
  },
  hint: {
    ...Typography.caption,
    textAlign: "center",
    paddingHorizontal: FeatureSpacing.lg,
  },
});
