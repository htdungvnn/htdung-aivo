import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  ANALYSIS_DIMENSIONS,
  mobileDimensionKey,
  periodKey,
} from "@aivo/analysis-content";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { TABBED_CONTENT_TOP } from "@/components/page-tabs-header";
import { CoachSegments } from "@/features/coach/components/coach-segments";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { ANALYSIS_PERIODS } from "../api";
import { useAnalysis } from "../hooks/use-analysis";
import { MIN_TOUCH_TARGET, useAnalysisColors } from "../theme";
import { AnalysisRadius, AnalysisSpacing } from "../scale";
import {
  BodySection,
  GoalSection,
  InsightsSection,
  MovementSection,
  NutritionSection,
  RecoverySection,
  WorkoutSection,
} from "../sections";

/**
 * The analysis screen.
 *
 * The screen is a report of what the data shows. Every number comes from
 * the server, and a metric that could not be calculated is shown as missing
 * instead of as a zero.
 */
export function AnalysisScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const colors = useAnalysisColors();
  const styles = useStyles();
  const { overview, isLoading, hasError, period, setPeriod, reload } =
    useAnalysis();

  /*
   * The overview is the second view at the root of the AI assistant, next to
   * the chat. The tabs are fixed above every state of the screen, so the
   * user can always go back to the chat, even while the analysis loads or
   * failed to load.
   */
  if (isLoading && !overview) {
    return (
      <View style={styles.screen}>
        <CoachSegments />
        <View style={[styles.screen, styles.centered]}>
          <ActivityIndicator color={colors.accent} />
          <AivoText style={styles.mutedText}>{t("analysis.loading")}</AivoText>
        </View>
      </View>
    );
  }

  if (hasError && !overview) {
    return (
      <View style={styles.screen}>
        <CoachSegments />
        <View style={[styles.screen, styles.centered]}>
          <AivoText style={styles.title}>{t("analysis.loadFailed")}</AivoText>
          <Pressable
            accessibilityRole="button"
            onPress={reload}
            style={styles.retryButton}
            testID="analysis-retry"
          >
            <AivoText style={styles.retryButtonText}>{t("common.tryAgain")}</AivoText>
          </Pressable>
        </View>
      </View>
    );
  }

  if (!overview) {
    return null;
  }

  return (
    <View style={styles.screen}>
    <CoachSegments />

    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: TABBED_CONTENT_TOP,
          paddingBottom: insets.bottom + AnalysisSpacing.xxl,
        },
      ]}
      style={styles.screen}
    >
      <ScreenHeader
        canGoBack={false}
        eyebrow={t("navigation.coach")}
        title={t("analysis.title")}
      />

      {/* The weekly reports and the streak lived in the Progress tab. */}
      <View style={styles.periodRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/coach/reports")}
          style={styles.dimensionButton}
          testID="analysis-open-reports"
        >
          <AivoText style={styles.dimensionButtonText}>
            {t("weeklyReport.history.title")}
          </AivoText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/coach/streak")}
          style={styles.dimensionButton}
          testID="analysis-open-streak"
        >
          <AivoText style={styles.dimensionButtonText}>
            {t("missions.streak.title")}
          </AivoText>
        </Pressable>
      </View>

      <View
        accessibilityLabel={t("analysis.title")}
        accessibilityRole="tablist"
        style={styles.periodRow}
      >
        {ANALYSIS_PERIODS.map((candidate) => (
          <PeriodButton
            active={candidate === period}
            key={candidate}
            label={t(periodKey(candidate))}
            onPress={() => setPeriod(candidate)}
          />
        ))}
      </View>

      {hasError ? (
        <Pressable
          accessibilityRole="button"
          onPress={reload}
          style={styles.notice}
          testID="analysis-error"
        >
          <AivoText style={styles.noticeText}>{t("analysis.loadFailed")}</AivoText>
        </Pressable>
      ) : null}

      <View
        accessibilityLabel={t("mobile.analysis.open")}
        accessibilityRole="tablist"
        style={styles.periodRow}
        testID="analysis-dimensions"
      >
        {ANALYSIS_DIMENSIONS.map((dimension) => (
          <Pressable
            accessibilityRole="button"
            key={dimension}
            onPress={() =>
              router.push({
                pathname: "/coach/analysis/[dimension]",
                params: { dimension },
              })
            }
            style={styles.dimensionButton}
            testID={`analysis-dimension-${dimension}`}
          >
            <AivoText style={styles.dimensionButtonText}>
              {t(mobileDimensionKey(dimension))}
            </AivoText>
          </Pressable>
        ))}
      </View>

      <BodySection body={overview.body} from={overview.from} to={overview.to} />

      <GoalSection goal={overview.goal} />

      <NutritionSection
        from={overview.from}
        nutrition={overview.nutrition}
        to={overview.to}
      />

      <WorkoutSection
        from={overview.from}
        to={overview.to}
        workout={overview.workout}
      />

      <MovementSection
        from={overview.from}
        movement={overview.movement}
        to={overview.to}
      />

      <RecoverySection recovery={overview.recovery} />

      <InsightsSection insights={overview.insights} />
    </ScrollView>
    </View>
  );
}

/**
 * One button of the period selector.
 */
function PeriodButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.periodButton, active && styles.periodButtonActive]}
      testID={`analysis-period-${label}`}
    >
      <AivoText style={[styles.periodButtonText, active && styles.periodButtonTextActive]}>
        {label}
      </AivoText>
    </Pressable>
  );
}

/**
 * The styles of the analysis screen.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function useStyles() {
  const colors = useAnalysisColors();

  return useMemo(
    () =>
      StyleSheet.create({
        screen: {
          flex: 1,
          backgroundColor: colors.canvas,
        },
        centered: {
          alignItems: "center",
          justifyContent: "center",
          gap: AnalysisSpacing.md,
          paddingHorizontal: AnalysisSpacing.xl,
        },
        content: {
          paddingHorizontal: AnalysisSpacing.lg,
          gap: AnalysisSpacing.lg,
        },
        title: {
          ...Typography.title,
          color: colors.ink,
        },
        mutedText: {
          ...Typography.small,
          color: colors.muted,
        },
        periodRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: AnalysisSpacing.sm,
        },
        periodButton: {
          minHeight: MIN_TOUCH_TARGET,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: AnalysisSpacing.lg,
          borderRadius: AnalysisRadius.pill,
          backgroundColor: colors.mist,
        },
        periodButtonActive: {
          backgroundColor: colors.brandSurface,
        },
        periodButtonText: {
          ...Typography.caption,
          fontWeight: "700",
          color: colors.muted,
        },
        periodButtonTextActive: {
          color: colors.onBrand,
        },
        dimensionButton: {
          minHeight: MIN_TOUCH_TARGET,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: AnalysisSpacing.lg,
          borderRadius: AnalysisRadius.pill,
          borderWidth: 1,
          borderColor: colors.line,
        },
        dimensionButtonText: {
          ...Typography.caption,
          fontWeight: "700",
          color: colors.muted,
        },
        notice: {
          backgroundColor: colors.mist,
          borderRadius: AnalysisRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          padding: AnalysisSpacing.md,
        },
        noticeText: {
          color: colors.muted,
          fontSize: 14,
        },
        retryButton: {
          minHeight: MIN_TOUCH_TARGET,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: AnalysisSpacing.xl,
          borderRadius: AnalysisRadius.pill,
          backgroundColor: colors.accent,
        },
        retryButtonText: {
          color: colors.accentInk,
          fontSize: 15,
          fontWeight: "700",
        },
      }),
    [colors],
  );
}
