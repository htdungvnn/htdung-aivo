import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { Panel } from "@/components/panel";
import { ScreenHeader } from "@/components/screen-header";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { StreakCard } from "@/features/missions/components/streak-card";
import { PLAN_SECTIONS } from "@/features/navigation/plan-sections";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The Plan destination.
 *
 * The Plan answers the question "what should I do?". The destination opens
 * with the sections of the plan, and the plan of the day is the first of
 * them, because it is what the user came for.
 */
export default function PlanScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.four,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.three,
          },
        ]}
      >
        <ScreenHeader
          canGoBack={false}
          description={t("navigation.question.plan")}
          eyebrow={t("navigation.plan")}
          title={t("navigation.plan")}
        />

        <StreakCard />

        <Panel style={styles.panel}>
          {PLAN_SECTIONS.map((section, index) => {
            const isLast = index === PLAN_SECTIONS.length - 1;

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
                testID={section.testID}
              >
                <Ionicons color={colors.brand} name={section.icon} size={20} />

                <AivoText style={styles.rowLabel}>
                  {t(section.labelKey)}
                </AivoText>

                <Ionicons color={colors.muted} name="chevron-forward" size={18} />
              </Pressable>
            );
          })}
        </Panel>
      </ScrollView>
    </View>
  );
}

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
  rowLabel: {
    ...Typography.body,
    fontWeight: "600",
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
});
