import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { copyText } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";
import type { InsightRow } from "../view-model";

/**
 * The card of the insights of AIVO.
 *
 * The insights explain a metric, so the server writes them and the client
 * shows them in the language of the visitor. The card offers the way into
 * the weekly report, where the insight is read in full.
 */
export function WeekInsightsCard({
  insights,
  onOpenReport,
  testID,
}: {
  /** The insights of the period. */
  insights: InsightRow[];
  /** Open the weekly report. */
  onOpenReport: () => void;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { locale, t } = useLocale();
  const styles = useStyles();

  return (
    <View style={styles.section} testID={testID}>
      <View style={styles.sectionHeader}>
        <Ionicons color={colors.brand} name="sparkles" size={20} />
        <AivoText style={[styles.sectionTitle, { color: colors.ink }]}>
          {t("dashboard.home.week.insights")}
        </AivoText>
      </View>

      {insights.length === 0 ? (
        <AivoText style={[styles.empty, { color: colors.muted }]}>
          {t("dashboard.insights.empty")}
        </AivoText>
      ) : (
        <View style={styles.list}>
          {insights.map(({ insight }) => (
            <View
              key={insight.id}
              style={[styles.card, { backgroundColor: colors.surface }]}
              testID="home-insight"
            >
              <View
                style={[
                  styles.accent,
                  {
                    backgroundColor:
                      insight.type === "attention"
                        ? colors.tertiary
                        : colors.brandSurface,
                  },
                ]}
              />

              <View style={styles.body}>
                <View style={styles.titleRow}>
                  <Ionicons
                    color={
                      insight.type === "attention" ? colors.tertiary : colors.brand
                    }
                    name={insight.type === "attention" ? "flash" : "checkmark-circle"}
                    size={18}
                  />
                  <AivoText style={[styles.title, { color: colors.ink }]}>
                    {copyText(locale, insight.title)}
                  </AivoText>
                </View>

                <AivoText style={[styles.message, { color: colors.muted }]}>
                  {copyText(locale, insight.message)}
                </AivoText>
              </View>
            </View>
          ))}
        </View>
      )}

      <Pressable
        accessibilityRole="link"
        onPress={onOpenReport}
        style={({ pressed }) => [
          styles.report,
          { backgroundColor: colors.brandSurface },
          pressed ? styles.pressed : null,
        ]}
        testID="home-open-report"
      >
        <AivoText style={[styles.reportText, { color: colors.onBrand }]}>
          {t("dashboard.home.week.report")}
        </AivoText>
        <Ionicons color={colors.onBrand} name="arrow-forward" size={18} />
      </Pressable>
    </View>
  );
}

/**
 * The styles of the card of the insights.
 */
function useStyles() {
  return StyleSheet.create({
    section: {
      gap: HomeSpacing.md,
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.sm,
    },
    sectionTitle: {
      ...Typography.label,
      fontWeight: "700",
      letterSpacing: 0.8,
      textTransform: "uppercase",
    },
    list: {
      gap: HomeSpacing.sm,
    },
    card: {
      flexDirection: "row",
      gap: HomeSpacing.md,
      padding: HomeSpacing.md,
      borderRadius: HomeRadius.lg,
    },
    accent: {
      width: 4,
      borderRadius: 2,
    },
    body: {
      flex: 1,
      gap: 4,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.sm,
    },
    title: {
      ...Typography.label,
      fontWeight: "700",
      flexShrink: 1,
    },
    message: {
      ...Typography.small,
    },
    empty: {
      ...Typography.small,
    },
    report: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: HomeSpacing.sm,
      minHeight: 52,
      borderRadius: HomeRadius.pill,
    },
    reportText: {
      ...Typography.label,
      fontWeight: "700",
    },
    pressed: {
      opacity: 0.8,
    },
  });
}
