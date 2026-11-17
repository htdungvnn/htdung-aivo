import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { FocusFade } from "@/components/motion";
import { Panel } from "@/components/panel";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { PROFILE_SECTIONS } from "@aivo/settings-content";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { PROFILE_ICONS } from "@/features/profile/profile-icons";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The Profile destination.
 *
 * The Profile answers the question "how is AIVO configured for me?". The
 * sections of the profile are collected here, and the catalog of the
 * sections is shared with the Web app, so a feature never exists on one
 * platform and not on the other.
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
      {/* The destination fades in when its tab gains focus. */}
      <FocusFade>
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
          {PROFILE_SECTIONS.map((section, index) => {
            const isLast = index === PROFILE_SECTIONS.length - 1;

            return (
              <Pressable
                accessibilityRole="button"
                key={section.id}
                onPress={() => router.push(section.href as never)}
                style={({ pressed }) => [
                  styles.row,
                  isLast ? null : styles.rowBorder,
                  isLast ? null : { borderBottomColor: colors.line },
                  pressed ? styles.pressed : null,
                ]}
                testID={`profile-${section.id}-link`}
              >
                <View style={[styles.rowIcon, { backgroundColor: colors.surfaceAlt }]}>
                  <Ionicons
                    color={colors.brand}
                    name={PROFILE_ICONS[section.id]}
                    size={18}
                  />
                </View>

                <AivoText style={styles.rowLabel}>{t(section.labelKey)}</AivoText>

                <Ionicons color={colors.muted} name="chevron-forward" size={18} />
              </Pressable>
            );
          })}
        </Panel>

        <Panel style={styles.panel}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/profile/settings")}
            style={({ pressed }) => [
              styles.row,
              styles.rowBorder,
              { borderBottomColor: colors.line },
              pressed ? styles.pressed : null,
            ]}
            testID="profile-settings-link"
          >
            <View style={[styles.rowIcon, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons color={colors.brand} name="options-outline" size={18} />
            </View>

            {/*
              The tab itself is named "Cài đặt", so this row names what it
              opens: the coach voice and the choices kept on this device.
            */}
            <AivoText style={styles.rowLabel}>
              {t("mobile.settings.device")}
            </AivoText>

            <Ionicons color={colors.muted} name="chevron-forward" size={18} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void logout();
            }}
            style={({ pressed }) => [
              styles.row,
              pressed ? styles.pressed : null,
            ]}
            testID="profile-sign-out"
          >
            <View style={[styles.rowIcon, { backgroundColor: colors.mist }]}>
              <Ionicons color={colors.danger} name="log-out-outline" size={18} />
            </View>

            <AivoText style={[styles.rowLabel, { color: colors.danger }]}>
              {t("auth.signOut")}
            </AivoText>
          </Pressable>
        </Panel>
      </ScrollView>
      </FocusFade>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    width: "100%",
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
