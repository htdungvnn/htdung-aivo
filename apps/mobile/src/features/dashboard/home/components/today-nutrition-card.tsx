import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { HomeRadius, HomeSpacing } from "../scale";
import { useHomeColors } from "../theme";
import type { MacroTile } from "../view-model";

import { HomeCard } from "./home-card";

/**
 * The card of the nutrition of the day.
 *
 * The card shows the three macros against their own target and the meal that
 * was logged last, so the user sees the dish they just recorded instead of a
 * number. Every progress comes from the server.
 */
export function TodayNutritionCard({
  macros,
  calorieTarget,
  meal,
  mealName,
  mealType,
  mealSource,
  mealCalories,
  mealProtein,
  onScan,
  testID,
}: {
  /** The three macros of the day. */
  macros: MacroTile[];
  /** The calorie target of the day, already formatted. */
  calorieTarget: string | null;
  /** The meal that was logged last, when there is one. */
  meal: boolean;
  /** The name of the dish of the last meal. */
  mealName: string;
  /** The name of the last meal, such as "Bữa trưa". */
  mealType: string;
  /** The kind of the source of the last meal, when it has one. */
  mealSource: string | null;
  /** The calories of the last meal, already formatted. */
  mealCalories: string;
  /** The protein of the last meal, already formatted. */
  mealProtein: string;
  /** Open the camera to scan a meal. */
  onScan: () => void;
  testID?: string;
}) {
  const colors = useHomeColors();
  const { t } = useLocale();
  const styles = useStyles();

  return (
    <HomeCard
      icon={<Ionicons color={colors.brand} name="restaurant" size={18} />}
      testID={testID}
      title={t("dashboard.home.section.nutrition")}
      trailing={
        calorieTarget ? (
          <AivoText style={[styles.target, { color: colors.brand }]}>
            {t("dashboard.home.nutrition.goal", { target: calorieTarget })}
          </AivoText>
        ) : null
      }
    >
      <View style={styles.macros} testID="home-macros">
        {macros.map((macro) => {
          const fill =
            macro.progress === null ? 0 : Math.min(1, Math.max(0, macro.progress));

          return (
            <View
              key={macro.id}
              style={[styles.macro, { backgroundColor: colors.surfaceLow }]}
            >
              <AivoText style={[styles.macroLabel, { color: colors.muted }]}>
                {macro.label}
              </AivoText>
              <AivoText style={[styles.macroValue, { color: colors.ink }]}>
                {macro.value}
              </AivoText>

              <View
                accessibilityLabel={`${macro.label}: ${macro.value}`}
                accessibilityRole="progressbar"
                accessibilityValue={{
                  min: 0,
                  max: 100,
                  now: Math.round(fill * 100),
                }}
                style={[styles.macroTrack, { backgroundColor: colors.surfaceHighest }]}
              >
                <View
                  style={[
                    styles.macroFill,
                    { backgroundColor: macro.color, width: `${fill * 100}%` },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>

      {meal ? (
        <View style={[styles.meal, { backgroundColor: colors.surfaceLow }]}>
          <View
            style={[styles.mealIcon, { backgroundColor: colors.surfaceHigh }]}
          >
            <Ionicons color={colors.brand} name="fast-food" size={20} />
          </View>

          <View style={styles.mealBody}>
            <View style={styles.mealHeader}>
              <AivoText style={[styles.mealType, { color: colors.brand }]}>
                {mealType}
              </AivoText>
              {mealSource ? (
                <View style={[styles.mealTag, { backgroundColor: colors.surfaceHigh }]}>
                  <AivoText style={[styles.mealTagText, { color: colors.muted }]}>
                    {mealSource}
                  </AivoText>
                </View>
              ) : null}
            </View>

            <AivoText numberOfLines={1} style={[styles.mealName, { color: colors.ink }]}>
              {mealName}
            </AivoText>
            <AivoText style={[styles.mealMeta, { color: colors.muted }]}>
              {t("dashboard.home.meal.kcal", {
                calories: mealCalories,
                protein: mealProtein,
              })}
            </AivoText>
          </View>

          <Pressable
            accessibilityLabel={t("navigation.quickActions.capture_food")}
            accessibilityRole="button"
            onPress={onScan}
            style={[styles.scan, { backgroundColor: colors.brand }]}
            testID="home-scan-meal"
          >
            <Ionicons color={colors.onBrand} name="camera" size={18} />
          </Pressable>
        </View>
      ) : (
        <View style={[styles.meal, { backgroundColor: colors.surfaceLow }]}>
          <AivoText style={[styles.empty, { color: colors.muted }]}>
            {t("dashboard.home.meal.empty")}
          </AivoText>

          <Pressable
            accessibilityLabel={t("navigation.quickActions.capture_food")}
            accessibilityRole="button"
            onPress={onScan}
            style={[styles.scan, { backgroundColor: colors.brand }]}
            testID="home-scan-meal"
          >
            <Ionicons color={colors.onBrand} name="camera" size={18} />
          </Pressable>
        </View>
      )}
    </HomeCard>
  );
}

/**
 * The styles of the card of the nutrition.
 */
function useStyles() {
  return StyleSheet.create({
    target: {
      ...Typography.caption,
      fontWeight: "700",
    },
    macros: {
      flexDirection: "row",
      gap: HomeSpacing.sm,
    },
    macro: {
      flex: 1,
      gap: 4,
      padding: HomeSpacing.sm,
      borderRadius: HomeRadius.lg,
    },
    macroLabel: {
      ...Typography.caption,
    },
    macroValue: {
      ...Typography.caption,
      fontWeight: "700",
    },
    macroTrack: {
      height: 6,
      borderRadius: HomeRadius.pill,
      overflow: "hidden",
      marginTop: 2,
    },
    macroFill: {
      height: "100%",
      borderRadius: HomeRadius.pill,
    },
    meal: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.md,
      padding: HomeSpacing.md,
      borderRadius: HomeRadius.lg,
    },
    mealIcon: {
      width: 40,
      height: 40,
      borderRadius: HomeRadius.md,
      alignItems: "center",
      justifyContent: "center",
    },
    mealBody: {
      flex: 1,
      gap: 2,
    },
    mealHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: HomeSpacing.sm,
    },
    mealType: {
      ...Typography.caption,
      fontWeight: "700",
    },
    mealTag: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: HomeRadius.xs,
    },
    mealTagText: {
      ...Typography.caption,
      fontSize: 11,
    },
    mealName: {
      ...Typography.small,
      fontWeight: "600",
    },
    mealMeta: {
      ...Typography.caption,
    },
    empty: {
      ...Typography.small,
      flex: 1,
    },
    scan: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
    },
  });
}
