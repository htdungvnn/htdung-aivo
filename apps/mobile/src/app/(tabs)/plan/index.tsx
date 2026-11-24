import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";

import { AivoText } from "@/components/aivo-text";
import { FocusFade, ViewFade } from "@/components/motion";
import { PageTabsHeader, TABBED_CONTENT_TOP } from "@/components/page-tabs-header";
import { UserInfoButton } from "@/components/user-info-button";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { Typography } from "@/constants/typography";
import { CoachHomeContent } from "@/features/coach/screens/coach-home-screen";
import { StreakCard } from "@/features/missions/components/streak-card";
import { FinishSetupPrompt } from "@/features/onboarding/components/finish-setup-prompt";
import { GoalOfDay } from "@/features/plan/components/goal-of-day";
import { MealPlanOfDay } from "@/features/plan/components/meal-plan-of-day";
import { PlanOfDay } from "@/features/plan/components/plan-of-day";
import { PlanQuickLinks } from "@/features/plan/components/plan-quick-links";
import { useLocale } from "@/features/settings/locale-provider";
import { usePlanColors } from "@/features/plan/theme";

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
 * The page carries its own deep forest field, the same direction as the
 * Home page, so the two pages of the app share one visual language.
 *
 * The view lives in the URL (`/plan?view=workout`), so a link and the end of
 * a workout can open the workout view directly.
 */
export default function PlanScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const colors = usePlanColors();
  const params = useLocalSearchParams<{ view?: string }>();
  const view: PlanView = params.view === "workout" ? "workout" : "plan";

  return (
    // The canvas is painted on the page, so the screen never shows the black
    // of the window below a short plan or a bounce.
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {/* Fixed at the top: the tabs never scroll away. */}
      <PageTabsHeader
        background={colors.canvas}
        onChange={(next) => router.setParams({ view: next })}
        palette={{
          track: colors.surfaceLow,
          pill: colors.brandSurface,
          selected: colors.onBrand,
          muted: colors.muted,
        }}
        tabs={[
          { id: "plan", label: t("navigation.plan") },
          { id: "workout", label: t("dashboard.card.workout") },
        ]}
        testID="plan-view"
        trailing={<UserInfoButton />}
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
              {/*
                The hero of the workout: the title of the view and the
                question it answers. The forest palette paints both, so the
                view belongs to the Plan page.
              */}
              <View style={styles.hero}>
                <AivoText style={[styles.heroTitle, { color: colors.ink }]}>
                  {t("plan.workout.title")}
                </AivoText>

                <AivoText style={[styles.heroSubtitle, { color: colors.muted }]}>
                  {t("plan.workout.subtitle")}
                </AivoText>
              </View>

              <CoachHomeContent />
            </ViewFade>
          ) : (
            <ViewFade key="plan">
              {/* The selected tab already names the view: only the question. */}
              <View style={styles.hero}>
                <AivoText style={[styles.heroTitle, { color: colors.ink }]}>
                  {t("plan.question")}
                </AivoText>
              </View>

              <FinishSetupPrompt testID="plan-finish-setup" />

              <GoalOfDay />

              <StreakCard />

              <MealPlanOfDay />

              <PlanOfDay />

              <PlanQuickLinks />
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
  hero: {
    gap: Spacing.one,
  },
  heroTitle: {
    ...Typography.heading,
  },
  heroSubtitle: {
    ...Typography.small,
  },
});
