import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { paletteFor } from "@aivo/theme";
import { useScheduleToday } from "@/features/schedule/hooks/use-schedule";
import {
  itemExplanation,
  itemState,
  itemTitleKey,
  itemTypeKey,
} from "@/features/schedule/view-model";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

/**
 * The plan of the day.
 *
 * The block shows what the day holds: the exercise and the meal the engine
 * planned, with the reason why each of them sits where it sits.
 *
 * The plan is built by the server from the profile of the user, so the block
 * never places an activity and never rewrites the plan of the day.
 */
export function PlanOfDay() {
  const router = useRouter();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const { day, isLoading, hasError, reload } = useScheduleToday();

  if (isLoading && !day) {
    return (
      <Panel testID="plan-of-day">
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("plan.today.loading")}
        </AivoText>
      </Panel>
    );
  }

  if (hasError && !day) {
    return (
      <Panel testID="plan-of-day">
        <ErrorState
          onRetry={reload}
          retryLabel={t("common.tryAgain")}
          testID="plan-of-day-error"
          title={t("plan.today.failed")}
        />
      </Panel>
    );
  }

  if (!day) {
    return null;
  }

  const items = day.items.filter((item) => item.status !== "CANCELLED");

  return (
    <Panel testID="plan-of-day">
      <AivoText style={[styles.eyebrow, { color: colors.brand }]}>
        {t("plan.today.title")}
      </AivoText>

      <AivoText style={[styles.subtitle, { color: colors.muted }]}>
        {t("plan.today.subtitle")}
      </AivoText>

      {items.length === 0 ? (
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("plan.today.empty")}
        </AivoText>
      ) : (
        <View style={styles.list}>
          {items.map((item) => {
            const titleKey = itemTitleKey(item);
            const explanation = itemExplanation(item);
            const state = itemState(item);

            return (
              <View
                key={item.id}
                style={[styles.row, { borderTopColor: colors.line }]}
                testID={`plan-of-day-item-${item.id}`}
              >
                <View
                  style={[
                    styles.icon,
                    {
                      backgroundColor: colors.mist,
                      opacity: state === "done" ? 0.5 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    color={colors.brand}
                    name={iconFor(item.type)}
                    size={18}
                  />
                </View>

                <View style={styles.rowBody}>
                  <AivoText style={[styles.rowTitle, { color: colors.ink }]}>
                    {titleKey ? t(titleKey) : item.title}
                  </AivoText>

                  <AivoText style={[styles.rowMeta, { color: colors.muted }]}>
                    {t(itemTypeKey(item.type))} · {item.startTime} ·{" "}
                    {item.durationMinutes} {t("dashboard.card.minutes")}
                  </AivoText>

                  {explanation ? (
                    <AivoText
                      style={[styles.rowReason, { color: colors.muted }]}
                    >
                      {explanation.kind === "wording"
                        ? explanation.text
                        : t(explanation.key)}
                    </AivoText>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/plan/today")}
        style={({ pressed }) => [
          styles.open,
          { borderColor: colors.brand },
          pressed ? styles.pressed : null,
        ]}
        testID="plan-of-day-open"
      >
        <AivoText style={[styles.openText, { color: colors.brand }]}>
          {t("plan.today.open")}
        </AivoText>
        <Ionicons color={colors.brand} name="chevron-forward" size={16} />
      </Pressable>
    </Panel>
  );
}

/**
 * The icon of a kind of activity.
 */
function iconFor(type: string): keyof typeof Ionicons.glyphMap {
  switch (type) {
    case "WORKOUT":
      return "barbell";
    case "MEAL":
      return "restaurant";
    case "HYDRATION":
      return "water";
    case "SLEEP":
      return "moon";
    case "RECOVERY":
      return "heart";
    case "WALK":
      return "walk";
    case "COACH":
      return "chatbubble-ellipses";
    case "MISSION":
      return "checkmark-circle";
    case "HABIT":
      return "repeat";
    default:
      return "ellipse";
  }
}

const styles = StyleSheet.create({
  eyebrow: {
    ...Typography.eyebrow,
    textTransform: "uppercase",
  },
  subtitle: {
    ...Typography.small,
  },
  list: {
    gap: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: FeatureSpacing.md,
    paddingTop: FeatureSpacing.md,
    borderTopWidth: 1,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...Typography.body,
    fontWeight: "600",
  },
  rowMeta: {
    ...Typography.caption,
  },
  rowReason: {
    ...Typography.caption,
    opacity: 0.8,
  },
  open: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: FeatureSpacing.xs,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: FeatureRadius.pill,
  },
  openText: {
    ...Typography.body,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.6,
  },
  muted: {
    ...Typography.small,
  },
});
