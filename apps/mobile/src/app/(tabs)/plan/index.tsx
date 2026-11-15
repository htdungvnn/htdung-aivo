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
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The sections of the plan.
 *
 * The module holds the sections as data, so the destination renders them and
 * a test can read them without rendering anything.
 */
export type PlanSection = {
  /** The id of the section. */
  id: "today" | "week" | "nutrition" | "workout" | "missions";
  /** The label of the section. */
  labelKey:
    | "schedule.today.title"
    | "schedule.week.title"
    | "nutrition.title"
    | "dashboard.card.workout"
    | "missions.title";
  /** The route the section opens. */
  href: string;
  /** The icon of the section. */
  icon: keyof typeof Ionicons.glyphMap;
  /** The test id of the section. */
  testID: string;
};

/**
 * The sections of the plan, in the order they are rendered.
 *
 * The plan of the day comes first: it is what the destination answers.
 */
export const PLAN_SECTIONS: readonly PlanSection[] = [
  {
    id: "today",
    labelKey: "schedule.today.title",
    href: "/plan/today",
    icon: "today-outline",
    testID: "plan-section-today",
  },
  {
    id: "week",
    labelKey: "schedule.week.title",
    href: "/plan/week",
    icon: "calendar-outline",
    testID: "plan-section-week",
  },
  {
    id: "nutrition",
    labelKey: "nutrition.title",
    href: "/plan/nutrition",
    icon: "restaurant-outline",
    testID: "plan-section-nutrition",
  },
  {
    id: "workout",
    labelKey: "dashboard.card.workout",
    href: "/plan/workout",
    icon: "barbell-outline",
    testID: "plan-section-workout",
  },
  {
    id: "missions",
    labelKey: "missions.title",
    href: "/plan/missions",
    icon: "checkmark-circle-outline",
    testID: "plan-section-missions",
  },
];

/**
 * The Plan destination.
 *
 * The Plan answers the question "what should I do?". The destination opens
 * on the plan of the day, and the other sections of the plan are one tap
 * away.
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
