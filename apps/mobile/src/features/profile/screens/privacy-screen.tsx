import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { PRIVACY_DATA_CATEGORIES } from "@aivo/settings-content";

import { AivoText } from "@/components/aivo-text";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { LegalLinkList } from "@/features/legal/legal-links";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { SettingsSectionLabel } from "@/features/settings/components/settings-section-label";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";

import { ProfileScreenShell } from "../profile-shell";

/**
 * The privacy of the user.
 *
 * The screen names every category of sensitive data AIVO stores and says
 * where the user can see and change it. AIVO treats the health, the
 * nutrition, the weight and the progress of a user as sensitive data, so
 * nothing is stored that the user cannot find.
 *
 * The screen never shows the data itself: it shows the way to reach it.
 */
export function PrivacyScreen() {
  const router = useRouter();
  const { t } = useLocale();
  const colors = useSettingsColors();

  return (
    <ProfileScreenShell
      description={t("settings.privacy.description")}
      title={t("settings.privacy.title")}
    >
      <View style={styles.section}>
        <SettingsSectionLabel>{t("settings.privacy.data")}</SettingsSectionLabel>

        <SettingsCard>
          {PRIVACY_DATA_CATEGORIES.map((category, index) => (
            <View
              key={category.id}
              style={[
                styles.row,
                index === 0 ? null : styles.rowBorder,
                index === 0 ? null : { borderBottomColor: colors.hairline },
              ]}
            >
              <View style={styles.rowText}>
                <AivoText style={[styles.label, { color: colors.ink }]}>
                  {t(category.labelKey)}
                </AivoText>

                <AivoText style={[styles.hint, { color: colors.muted }]}>
                  {t(category.descriptionKey)}
                </AivoText>
              </View>

              {category.href ? (
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => router.push(category.href as never)}
                  style={styles.action}
                >
                  <AivoText style={[styles.actionLabel, { color: colors.brand }]}>
                    {t("common.view")}
                  </AivoText>

                  <Ionicons color={colors.brand} name="chevron-forward" size={18} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </SettingsCard>
      </View>

      <View style={styles.section}>
        <SettingsSectionLabel>{t("settings.privacy.legal")}</SettingsSectionLabel>

        <SettingsCard>
          <AivoText style={[styles.hint, { color: colors.muted }]}>
            {t("settings.privacy.aiNote")}
          </AivoText>

          <AivoText style={[styles.hint, { color: colors.muted }]}>
            {t("settings.privacy.legalDescription")}
          </AivoText>

          <LegalLinkList />
        </SettingsCard>
      </View>
    </ProfileScreenShell>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: FeatureSpacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: FeatureSpacing.md,
    paddingVertical: FeatureSpacing.md,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
    gap: FeatureSpacing.xs,
  },
  label: {
    ...Typography.body,
    fontWeight: "600",
  },
  hint: {
    ...Typography.caption,
    paddingVertical: FeatureSpacing.xs,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.xs,
    minHeight: 44,
  },
  actionLabel: {
    ...Typography.label,
    fontWeight: "600",
  },
});
