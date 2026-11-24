import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Constants from "expo-constants";

import { PROFILE_SECTIONS } from "@aivo/settings-content";
import { planLabel } from "@aivo/billing-content";

import { AivoText } from "@/components/aivo-text";
import { FocusFade } from "@/components/motion";
import { BottomTabInset, MaxContentWidth } from "@/constants/theme";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useSubscription } from "@/features/billing/hooks/use-subscription";
import { PROFILE_ICONS } from "@/features/profile/profile-icons";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { SettingsField } from "@/features/settings/components/settings-field";
import { SettingsHeader } from "@/features/settings/components/settings-header";
import { SettingsRow } from "@/features/settings/components/settings-row";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The Profile destination.
 *
 * The Profile answers the question "how is AIVO configured for me?". The
 * sections of the profile are collected here, and the catalog of the
 * sections is shared with the Web app, so a feature never exists on one
 * platform and not on the other.
 *
 * The tab holds the settings of the app and of the account: the theme, the
 * language, the voice of the coach, the notifications, the privacy, the
 * integrations, the email, the subscription and the sign-out.
 *
 * The body and the goals of the user do not live here: they live in the page
 * of the information of the user, which the button at the top right of every
 * page that carries a row of tabs opens. The first row of this tab is that
 * page, so the information of the user is still one press away from here.
 */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const { locale } = useLocale();
  const { logout } = useAuth();
  const { mode } = useThemeMode();
  const colors = useSettingsColors();
  const subscription = useSubscription();

  const language =
    locale === "vi" ? t("settings.languageVi") : t("settings.languageEn");

  const theme = mode === "dark" ? t("settings.themeDark") : t("settings.themeLight");

  const tier = subscription.entitlements
    ? planLabel(subscription.entitlements.plan)
    : undefined;

  return (
    <SettingsField>
      {/* The destination fades in when its tab gains focus. */}
      <FocusFade>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + FeatureSpacing.lg,
              paddingBottom: insets.bottom + BottomTabInset + FeatureSpacing.xl,
            },
          ]}
        >
          <SettingsHeader
            description={t("navigation.question.profile")}
            title={t("navigation.profile")}
          />

          <SettingsCard testID="profile-settings-card">
            {/*
              The information of the user lives on a page of its own, which
              the button at the top right of every page opens. This row is the
              other way to it, so the data of the user is one press away from
              the settings of the app too.
            */}
            <SettingsRow
              icon="body-outline"
              label={t("userInfo.title")}
              onPress={() => router.push("/user-info")}
              testID="profile-user-info-link"
            />

            {PROFILE_SECTIONS.map((section) => (
              <SettingsRow
                icon={PROFILE_ICONS[section.id]}
                key={section.id}
                label={t(section.labelKey)}
                onPress={() => router.push(section.href as never)}
                testID={`profile-${section.id}-link`}
                value={
                  section.id === "appearance"
                    ? theme
                    : section.id === "language"
                      ? language
                      : section.id === "subscription"
                        ? tier
                        : undefined
                }
              />
            ))}
          </SettingsCard>

          <SettingsCard testID="profile-device-card">
            {/*
              The tab itself is named "Cài đặt", so this row names what it
              opens: the coach voice and the choices kept on this device.
            */}
            <SettingsRow
              icon="options-outline"
              label={t("mobile.settings.device")}
              onPress={() => router.push("/profile/settings")}
              testID="profile-settings-link"
            />

            <SettingsRow
              icon="log-out-outline"
              label={t("auth.signOut")}
              onPress={() => {
                void logout();
              }}
              tone="danger"
              testID="profile-sign-out"
            />
          </SettingsCard>

          <AivoText style={[styles.footer, { color: colors.muted }]}>
            {t("app.version", {
              version: Constants.expoConfig?.version ?? "1.0.0",
            })}
          </AivoText>
        </ScrollView>
      </FocusFade>
    </SettingsField>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: FeatureSpacing.lg,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    gap: FeatureSpacing.xl,
  },
  footer: {
    ...Typography.caption,
    textAlign: "center",
  },
});
