/**
 * The settings screen.
 *
 * The screen is the only place where the theme and the language are chosen.
 * Both preferences are stored on the device only: they are not synced to the
 * account and they never influence an authorization decision.
 */

import { StyleSheet, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SUPPORTED_LOCALES, type Locale } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { useTheme } from "@/hooks/use-theme";

import { useVoicePreferences } from "../coach/voice-provider";
import { useLocale } from "./locale-provider";
import { useThemeMode } from "./theme-provider";

/** The settings of the app. */
export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { mode, setMode } = useThemeMode();
  const { locale, setLocale, t } = useLocale();
  const { preferences, setPreferences } = useVoicePreferences();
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
      <AivoText style={[styles.title, { color: colors.text }]}>
        {t("settings.title")}
      </AivoText>

      <View
        accessibilityLabel={t("settings.theme")}
        accessibilityRole="radiogroup"
        style={styles.group}
      >
        <AivoText style={[styles.groupLabel, { color: colors.textSecondary }]}>
          {t("settings.theme")}
        </AivoText>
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
        <AivoText style={[styles.groupLabel, { color: colors.textSecondary }]}>
          {t("settings.language")}
        </AivoText>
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

      <View
        accessibilityLabel={t("settings.coachVoice")}
        style={styles.group}
      >
        <AivoText style={[styles.groupLabel, { color: colors.textSecondary }]}>
          {t("settings.coachVoice")}
        </AivoText>

        <ToggleRow
          colors={colors}
          label={t("settings.coachVoiceEnabled")}
          onChange={(enabled) =>
            setPreferences({ ...preferences, enabled })
          }
          value={preferences.enabled}
        />

        <ToggleRow
          colors={colors}
          disabled={!preferences.enabled}
          label={t("settings.coachVoiceAnnounceReps")}
          onChange={(announceReps) =>
            setPreferences({ ...preferences, announceReps })
          }
          value={preferences.announceReps}
        />

        <AivoText style={[styles.groupLabel, { color: colors.textSecondary }]}>
          {t("settings.coachVoiceRate")}
        </AivoText>
        <View style={styles.options}>
          <Option
            active={preferences.rate <= 0.85}
            colors={colors}
            label={t("settings.coachVoiceSlow")}
            onSelect={() => setPreferences({ ...preferences, rate: 0.75 })}
          />
          <Option
            active={preferences.rate > 0.85 && preferences.rate < 1.15}
            colors={colors}
            label={t("settings.coachVoiceNormal")}
            onSelect={() => setPreferences({ ...preferences, rate: 1 })}
          />
          <Option
            active={preferences.rate >= 1.15}
            colors={colors}
            label={t("settings.coachVoiceFast")}
            onSelect={() => setPreferences({ ...preferences, rate: 1.25 })}
          />
        </View>
      </View>

      <AivoText style={[styles.hint, { color: colors.textSecondary }]}>
        {t("settings.preferencesStoredLocally")}
      </AivoText>
    </View>
  );
}

/**
 * One switch of a group.
 */
function ToggleRow({
  colors,
  disabled,
  label,
  onChange,
  value,
}: {
  colors: OptionColors;
  disabled?: boolean;
  label: string;
  onChange: (value: boolean) => void;
  value: boolean;
}) {
  return (
    <View style={styles.toggleRow}>
      <AivoText
        style={[
          styles.toggleLabel,
          {
            color: disabled ? colors.textSecondary : colors.text,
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
        trackColor={{ false: colors.line, true: colors.brand }}
        value={value}
      />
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
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 44,
  },
  toggleLabel: {
    flex: 1,
    fontSize: 15,
  },
  hint: {
    fontSize: 13,
  },
});
