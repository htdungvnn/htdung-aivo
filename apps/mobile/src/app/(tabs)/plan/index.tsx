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
import { FinishSetupPrompt } from "@/features/onboarding/components/finish-setup-prompt";
import { GoalOfDay } from "@/features/plan/components/goal-of-day";
import { MealPlanOfDay } from "@/features/plan/components/meal-plan-of-day";
import { PlanOfDay } from "@/features/plan/components/plan-of-day";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The Plan destination.
 *
 * The Plan answers the question "what should I do?". The destination opens
 * with the goal of the day and the plan of the day, because that is what the
 * user came for, and the streak follows, because the plan of the day is
 * decided by how the streak stands.
 *
 * The plan of the day is built by the server from the profile of the user:
 * the meal and the exercise of the day are the ones the engine planned.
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
          description={t("plan.question")}
          eyebrow={t("navigation.plan")}
          title={t("plan.title")}
        />

        <FinishSetupPrompt testID="plan-finish-setup" />

        <GoalOfDay />

        <PlanOfDay />

        <MealPlanOfDay />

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
  rowLabel: {
    ...Typography.body,
    fontWeight: "600",
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
});
