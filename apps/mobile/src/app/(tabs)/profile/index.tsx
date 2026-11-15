import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { Panel } from "@/components/panel";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  PROFILE_ROWS,
  type ProfileRowIcon,
} from "@/features/navigation/home-actions";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The Profile destination.
 *
 * The Profile answers the question "how is AIVO configured for me?". The
 * sections of the profile are collected here as the features are built; the
 * settings are already working.
 *
 * The rows live in a panel and carry an icon, so they read as a settings
 * list and not as a stack of bare links.
 */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const { logout } = useAuth();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.four,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.three,
          },
        ]}
      >
        <ThemedText type="title">{t("navigation.profile")}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {t("navigation.question.profile")}
        </ThemedText>

        <Panel style={styles.panel}>
          {PROFILE_ROWS.map((row, index) => {
            const isLast = index === PROFILE_ROWS.length - 1;

            return (
              <Pressable
                accessibilityRole="button"
                key={row.id}
                onPress={() => {
                  if (row.href) {
                    router.push(row.href);
                  } else {
                    void logout();
                  }
                }}
                style={({ pressed }) => [
                  styles.row,
                  isLast ? null : styles.rowBorder,
                  isLast ? null : { borderBottomColor: colors.line },
                  pressed ? styles.pressed : null,
                ]}
                testID={row.testID}
              >
                <View
                  style={[
                    styles.rowIcon,
                    {
                      backgroundColor:
                        row.id === "sign-out" ? colors.mist : colors.surfaceAlt,
                    },
                  ]}
                >
                  <Ionicons
                    color={row.id === "sign-out" ? colors.danger : colors.brand}
                    name={ICON_NAMES[row.icon]}
                    size={18}
                  />
                </View>

                <AivoText
                  style={[
                    styles.rowLabel,
                    row.id === "sign-out" ? { color: colors.danger } : null,
                  ]}
                >
                  {t(row.labelKey)}
                </AivoText>

                {row.href ? (
                  <Ionicons color={colors.muted} name="chevron-forward" size={18} />
                ) : null}
              </Pressable>
            );
          })}
        </Panel>
      </ScrollView>
    </ThemedView>
  );
}

/**
 * The names of the icons of the rows.
 */
const ICON_NAMES: Record<ProfileRowIcon, keyof typeof Ionicons.glyphMap> = {
  diamond: "diamond-outline",
  options: "options-outline",
  "log-out": "log-out-outline",
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    gap: Spacing.four,
  },
  panel: {
    padding: 0,
    gap: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingHorizontal: FeatureSpacing.lg,
    gap: FeatureSpacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: FeatureRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: {
    ...Typography.body,
    fontWeight: "600",
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
});
