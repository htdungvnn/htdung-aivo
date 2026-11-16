import { StyleSheet, View } from "react-native";

import { SUPPORTED_LOCALES, type Locale } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { Panel } from "@/components/panel";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { useLocale } from "@/features/settings/locale-provider";
import { useTheme } from "@/hooks/use-theme";

import { ProfileScreenShell } from "../profile-shell";

/**
 * The language of the app.
 *
 * The language is stored on the device, like the theme: it follows the
 * visitor from one visit to the next and it never travels to the account.
 * A visitor who reads Vietnamese on a shared device therefore finds the
 * app in Vietnamese again the next day.
 *
 * The selected state is never carried by the color alone: every option
 * carries its own state, so a visitor who cannot distinguish the colors
 * still sees which one is active.
 */
export function LanguageScreen() {
  const { locale, setLocale, t } = useLocale();

  return (
    <ProfileScreenShell
      description={t("settings.preferencesStoredLocally")}
      title={t("settings.language")}
    >
      <Panel title={t("settings.language")}>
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
      </Panel>
    </ProfileScreenShell>
  );
}

/**
 * One language option.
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
  const colors = useTheme();

  return (
    <AivoText
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      onPress={onSelect}
      style={[
        styles.option,
        {
          backgroundColor: active ? colors.mist : colors.surface,
          borderColor: active ? colors.brand : colors.line,
          color: active ? colors.brand : colors.textSecondary,
        },
      ]}
    >
      {label}
    </AivoText>
  );
}

const styles = StyleSheet.create({
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: FeatureSpacing.sm,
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
