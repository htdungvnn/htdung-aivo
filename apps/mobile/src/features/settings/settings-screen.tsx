/**
 * The settings screen.
 *
 * The screen is the only place where the theme and the language are chosen.
 * Both preferences are stored on the device only: they are not synced to the
 * account and they never influence an authorization decision.
 */

import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SUPPORTED_LOCALES, type Locale } from "@aivo/i18n";

import { useTheme } from "@/hooks/use-theme";

import { useLocale } from "./locale-provider";
import { useThemeMode } from "./theme-provider";

/** The settings of the app. */
export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { mode, setMode } = useThemeMode();
  const { locale, setLocale, t } = useLocale();
  const colors = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 24,
        },
      ]}
    >
      <Text style={[styles.title, { color: colors.text }]}>
        {t("settings.title")}
      </Text>

      <View
        accessibilityLabel={t("settings.theme")}
        accessibilityRole="radiogroup"
        style={styles.group}
      >
        <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>
          {t("settings.theme")}
        </Text>
        <View style={styles.options}>
          <Option
            active={mode === "dark"}
            colors={colors}
            label={t("settings.themeDark")}
            onSelect={() => setMode("dark")}
          />
          <Option
            active={mode === "light"}
            colors={colors}
            label={t("settings.themeLight")}
            onSelect={() => setMode("light")}
          />
        </View>
      </View>

      <View
        accessibilityLabel={t("settings.language")}
        accessibilityRole="radiogroup"
        style={styles.group}
      >
        <Text style={[styles.groupLabel, { color: colors.textSecondary }]}>
          {t("settings.language")}
        </Text>
        <View style={styles.options}>
          {SUPPORTED_LOCALES.map((option: Locale) => (
            <Option
              active={locale === option}
              colors={colors}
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
      </View>

      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        {t("settings.preferencesStoredLocally")}
      </Text>
    </View>
  );
}

/** The colors of the option, taken from the theme of the app. */
type OptionColors = {
  text: string;
  textSecondary: string;
  surface: string;
  mist: string;
  line: string;
  brand: string;
};

/** One option of a group. */
function Option({
  active,
  colors,
  label,
  onSelect,
}: {
  active: boolean;
  colors: OptionColors;
  label: string;
  onSelect: () => void;
}) {
  return (
    <Text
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
    </Text>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    gap: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
  },
  group: {
    gap: 8,
  },
  groupLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  option: {
    minHeight: 44,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
    overflow: "hidden",
  },
  hint: {
    fontSize: 13,
  },
});
