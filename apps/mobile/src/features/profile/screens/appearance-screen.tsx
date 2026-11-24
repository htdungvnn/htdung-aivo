import { StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { SettingsSectionLabel } from "@/features/settings/components/settings-section-label";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";
import { useThemeMode } from "@/features/settings/theme-provider";

import { ProfileScreenShell } from "../profile-shell";

/**
 * The appearance of the app.
 *
 * The theme is stored on the device: it follows the visitor from one visit
 * to the next, and it never travels to the account. A device shared by two
 * people therefore shows the theme of the last one who chose it, which is
 * why the setting lives in the profile rather than in the account.
 *
 * The selected state is never carried by the color alone: every option
 * carries its own state, so a visitor who cannot distinguish the colors
 * still sees which one is active.
 */
export function AppearanceScreen() {
  const { t } = useLocale();
  const { mode, setMode } = useThemeMode();

  return (
    <ProfileScreenShell
      description={t("settings.preferencesStoredLocally")}
      title={t("settings.appearance")}
    >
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
    </ProfileScreenShell>
  );
}

/**
 * One theme option.
 */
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
});
