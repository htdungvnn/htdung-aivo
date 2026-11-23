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
  dimensionKey,
  isAnalysisDimension,
  periodKey,
} from "@aivo/analysis-content";

import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { ANALYSIS_PERIODS } from "../api";
import { useAnalysisDimension } from "../hooks/use-analysis";
import { MIN_TOUCH_TARGET, useAnalysisColors } from "../theme";
import { AnalysisRadius, AnalysisSpacing } from "../scale";
import { DimensionSection } from "../sections";

/**
 * The screen of a single dimension of the analysis.
 *
 * The overview shows everything at once, and this screen shows one subject
 * at a time. Both read the same endpoint and the same sections, so a
 * dimension never says one thing here and another thing on the overview.
 */
export function AnalysisDimensionScreen({
  dimension,
}: {
  dimension: string;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useLocale();
  const colors = useAnalysisColors();
  const styles = useStyles();
  const { domain, isLoading, hasError, period, setPeriod, reload } =
    useAnalysisDimension(dimension);

  const title = useMemo(
    () =>
      isAnalysisDimension(dimension)
        ? t(dimensionKey(dimension))
        : t("analysis.title"),
    [dimension, t],
  );

  if (isLoading && !domain) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <ActivityIndicator color={colors.accent} />
        <AivoText style={styles.mutedText}>{t("analysis.loading")}</AivoText>
      </View>
    );
  }

  if (hasError && !domain) {
    return (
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
    );
  }

  if (!domain) {
    return null;
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + AnalysisSpacing.lg,
          paddingBottom: insets.bottom + AnalysisSpacing.xxl,
        },
      ]}
      style={styles.screen}
    >
      <ScreenHeader eyebrow={t("mobile.analysis.open")} title={title} />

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

      <DimensionSection
        dimension={isAnalysisDimension(dimension) ? dimension : "body"}
        domain={domain}
      />

      <Pressable
        accessibilityRole="button"
        // Back to the overview the dimension was opened from. A replace put a
        // second overview on the stack of the Progress tab.
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/coach/analysis")
        }
        style={styles.backButton}
        testID="analysis-dimension-back"
      >
        <AivoText style={styles.backButtonText}>{t("analysis.title")}</AivoText>
      </Pressable>
    </ScrollView>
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
      <AivoText
        style={[styles.periodButtonText, active && styles.periodButtonTextActive]}
      >
        {label}
      </AivoText>
    </Pressable>
  );
}

/**
 * The styles of the screen of a dimension.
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
          backgroundColor: colors.surfaceHigh,
        },
        periodButtonActive: {
          backgroundColor: colors.brand,
        },
        periodButtonText: {
          ...Typography.caption,
          fontWeight: "700",
          color: colors.muted,
        },
        periodButtonTextActive: {
          color: colors.onBrand,
        },
        notice: {
          backgroundColor: colors.surfaceHigh,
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
          backgroundColor: colors.brandSurface,
        },
        retryButtonText: {
          color: colors.onBrand,
          fontSize: 15,
          fontWeight: "700",
        },
        backButton: {
          minHeight: MIN_TOUCH_TARGET,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: AnalysisRadius.pill,
          borderWidth: 1,
          borderColor: colors.line,
        },
        backButtonText: {
          ...Typography.caption,
          fontWeight: "700",
          color: colors.muted,
        },
      }),
    [colors],
  );
}
