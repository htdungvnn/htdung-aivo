import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { PLAN_SECTIONS } from "@/features/navigation/plan-sections";
import { useLocale } from "@/features/settings/locale-provider";

import { PlanRadius, PlanSpacing } from "../scale";
import { usePlanColors } from "../theme";

/**
 * The quick links of the Plan page.
 *
 * The block opens the screens of the plan that the page itself does not
 * show: the plan of the week and the missions of the day. The rows are data
 * (`PLAN_SECTIONS`), so the page and the catalog never drift apart.
 */
export function PlanQuickLinks() {
  const router = useRouter();
  const { t } = useLocale();
  const colors = usePlanColors();

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
      testID="plan-quick-links"
    >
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

            <AivoText style={[styles.rowLabel, { color: colors.ink }]}>
              {t(section.labelKey)}
            </AivoText>

            <Ionicons color={colors.muted} name="chevron-forward" size={18} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: PlanRadius.card,
    padding: 0,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingHorizontal: PlanSpacing.lg,
    gap: PlanSpacing.md,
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
