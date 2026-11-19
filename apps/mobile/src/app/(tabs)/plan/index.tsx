import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { FocusFade, ViewFade } from "@/components/motion";
import { Panel } from "@/components/panel";
import { ScreenHeader } from "@/components/screen-header";
import { PageTabsHeader, TABBED_CONTENT_TOP } from "@/components/page-tabs-header";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { CoachHomeContent } from "@/features/coach/screens/coach-home-screen";
import { StreakCard } from "@/features/missions/components/streak-card";
import { PLAN_SECTIONS } from "@/features/navigation/plan-sections";
import { FinishSetupPrompt } from "@/features/onboarding/components/finish-setup-prompt";
import { GoalOfDay } from "@/features/plan/components/goal-of-day";
import { MealPlanOfDay } from "@/features/plan/components/meal-plan-of-day";
import { PlanOfDay } from "@/features/plan/components/plan-of-day";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/** The two views of the Plan page. */
type PlanView = "plan" | "workout";

/**
 * The Plan destination.
 *
 * The Plan answers the question "what should I do?". The page holds two
 * views side by side: the plan of the day, and the workout (the readiness,
 * the start of a session and the history). The workout used to be a screen
 * pushed from a row of the plan.
 *
 * The view lives in the URL (`/plan?view=workout`), so a link and the end of
 * a workout can open the workout view directly.
 */
export default function PlanScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const params = useLocalSearchParams<{ view?: string }>();
  const view: PlanView = params.view === "workout" ? "workout" : "plan";

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {/* Fixed at the top: the tabs never scroll away. */}
      <PageTabsHeader
        onChange={(next) => router.setParams({ view: next })}
        tabs={[
          { id: "plan", label: t("navigation.plan") },
          { id: "workout", label: t("dashboard.card.workout") },
        ]}
        testID="plan-view"
        value={view}
      />

      {/* The tabs stay still; the page below them fades in on focus. */}
      <FocusFade>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: TABBED_CONTENT_TOP,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.three,
          },
        ]}
      >

        {/* A change of tab mounts the other view and fades it in. */}
        {view === "workout" ? (
          <ViewFade key={view}>
            {/* The selected tab already names the view, so no eyebrow. */}
            <ScreenHeader
              canGoBack={false}
              description={t("navigation.question.coach")}
              title={t("mobile.coach.startSession")}
            />

            <CoachHomeContent />
          </ViewFade>
        ) : (
          <ViewFade key={view}>
            {/* The selected tab already names the view: only the question. */}
            <AivoText
              style={[styles.question, { color: colors.muted }]}
              testID="plan-question"
            >
              {t("plan.question")}
            </AivoText>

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
          </ViewFade>
        )}
      </ScrollView>
      </FocusFade>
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
  question: {
    ...Typography.body,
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
