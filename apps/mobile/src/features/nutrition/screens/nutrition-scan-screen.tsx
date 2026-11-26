import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatNumber } from "@aivo/i18n";
import { planLabel } from "@aivo/billing-content";
import type { MealType } from "@aivo/types";
import {
  confidenceLabels,
  mealTypeLabels,
  portionUnitLabel,
} from "@aivo/nutrition-content";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { ScreenHeader } from "@/components/screen-header";
import { Typography } from "@/constants/typography";
import { FeaturePaywall } from "@/features/billing/components/feature-paywall";
import { useLocale } from "@/features/settings/locale-provider";

import { useFoodScan } from "../hooks/use-food-scan";
import {
  NutritionError,
  NutritionLabel,
} from "../components/typography";
import {
  MIN_TOUCH_TARGET,
  useNutritionColors,
} from "../theme";
import {
  NutritionRadius,
  NutritionSpacing,
} from "../scale";

const MEAL_SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

/**
 * The food scan screen of the mobile app.
 *
 * The flow has two steps: take a photo, then confirm what AIVO found. Nothing
 * is written to the diary before the confirmation.
 *
 * The capture step is drawn as the viewfinder of the design: the frame of the
 * meal, the capsule of the camera and the badge of the AI. The card of the
 * retention tells the truth about the photo, because the server owns that
 * answer.
 */
export function NutritionScanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const colors = useNutritionColors();
  const { locale, t } = useLocale();
  const {
    step,
    scan,
    candidates,
    photoUri,
    isAnalyzing,
    isSaving,
    errorMessage,
    paywallReason,
    policy,
    pickPhoto,
    analyze,
    changeGrams,
    removeCandidate,
    setMealType,
    mealType,
    confirm,
  } = useFoodScan();

  const mealTypes = mealTypeLabels(locale);
  const confidence = confidenceLabels(locale);

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + NutritionSpacing.xl,
          paddingBottom: insets.bottom + NutritionSpacing.xxl,
        },
      ]}
      keyboardShouldPersistTaps="handled"
      style={styles.screen}
    >
      {/* A pushed screen always has a way back. */}
      <ScreenHeader
        eyebrow={t("stitch.nutrition.scan.eyebrow")}
        title={t("stitch.nutrition.scan.title")}
      />

      {step === "capture" ? (
        <>
          {photoUri ? (
            <Image
              accessibilityLabel={t("a11y.photoPreview")}
              contentFit="cover"
              source={{ uri: photoUri }}
              style={styles.preview}
              testID="nutrition-photo-preview"
            />
          ) : (
            <View
              style={styles.viewfinder}
              testID="nutrition-photo-placeholder"
            >
              {/*
                The four corners of the frame.

                They are the reticles of the design: they say where the dish
                has to sit in the photo.
              */}
              <View
                style={[styles.corner, styles.cornerTopLeft]}
                testID="nutrition-viewfinder-corner"
              />
              <View
                style={[styles.corner, styles.cornerTopRight]}
                testID="nutrition-viewfinder-corner"
              />
              <View
                style={[styles.corner, styles.cornerBottomLeft]}
                testID="nutrition-viewfinder-corner"
              />
              <View
                style={[styles.corner, styles.cornerBottomRight]}
                testID="nutrition-viewfinder-corner"
              />

              <View style={styles.viewfinderBody}>
                {/*
                  The capsule of the camera and the badge of the AI.

                  The badge says what the analysis does, not that the model is
                  ready: AIVO has no state of readiness to show.
                */}
                <View style={styles.capsule}>
                  <Ionicons color={colors.brand} name="camera" size={30} />
                  <View style={styles.aiBadge}>
                    <AivoText style={styles.aiBadgeText}>
                      {t("stitch.nutrition.scan.aiBadge")}
                    </AivoText>
                  </View>
                </View>

                <View style={styles.instantTag}>
                  <View style={styles.instantDot} />
                  <AivoText style={styles.instantText}>
                    {t("stitch.nutrition.scan.instant")}
                  </AivoText>
                </View>

                <AivoText style={styles.viewfinderTitle}>
                  {t("nutrition.takeAPhoto")}
                </AivoText>
                <AivoText style={styles.viewfinderHint}>
                  {t("stitch.nutrition.scan.hint")}
                </AivoText>
              </View>
            </View>
          )}

          {/*
            The two sources of the photo.

            They sit side by side, the way the design draws them.
          */}
          <View style={styles.actionRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => void pickPhoto("camera")}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
              testID="nutrition-take-photo"
            >
              <Ionicons color={colors.brand} name="camera" size={20} />
              <AivoText style={styles.secondaryButtonText}>
                {t("stitch.nutrition.scan.camera")}
              </AivoText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void pickPhoto("library")}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
              testID="nutrition-pick-photo"
            >
              <Ionicons color={colors.brand} name="images" size={20} />
              <AivoText style={styles.secondaryButtonText}>
                {t("stitch.nutrition.scan.library")}
              </AivoText>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={!photoUri || isAnalyzing}
            onPress={() => void analyze()}
            style={({ pressed }) => [
              styles.primaryButton,
              (!photoUri || isAnalyzing) && styles.disabled,
              pressed && styles.pressed,
            ]}
            testID="nutrition-analyze"
          >
            <Ionicons color={colors.onBrandSurface} name="flash" size={18} />
            <AivoText style={styles.primaryButtonText}>
              {isAnalyzing
                ? t("nutrition.lookingAtYourMeal")
                : t("stitch.nutrition.scan.analyze")}
            </AivoText>
          </Pressable>

          {/*
            The card of the retention.

            It says what the plan of the user does with the photo. The answer
            comes from the server: a client that guessed it would promise a
            photo the Free plan drops right away.
          */}
          {policy ? (
            <View style={styles.retentionCard} testID="nutrition-retention-card">
              <View style={styles.retentionIcon}>
                <Ionicons
                  color={colors.brand}
                  name="shield-checkmark"
                  size={18}
                />
              </View>
              <View style={styles.retentionBody}>
                <View style={styles.retentionHeader}>
                  <AivoText style={styles.retentionTitle}>
                    {t("stitch.nutrition.scan.retentionTitle")}
                  </AivoText>
                  <View style={styles.retentionPlan}>
                    <AivoText style={styles.retentionPlanText}>
                      {t("stitch.nutrition.scan.retentionPlan", {
                        plan: planLabel(policy.plan),
                      })}
                    </AivoText>
                  </View>
                </View>
                <AivoText style={styles.retentionText}>
                  {policy.photoKept && policy.photoRetentionDays !== null
                    ? t("stitch.nutrition.scan.retentionKept", {
                        days: policy.photoRetentionDays,
                      })
                    : t("stitch.nutrition.scan.retentionDropped")}
                </AivoText>
              </View>
            </View>
          ) : null}

          <AivoText style={styles.privacyNote}>{t("nutrition.photoDiscarded")}</AivoText>
        </>
      ) : (
        <>
          {/*
            The slot of the meal.

            The user photographs the dish before he knows when he will eat
            it, so the slot is chosen after the analysis and not before the
            photo. The picker is the first thing on the confirmation, because
            the slot decides where the meal lands in the diary.
          */}
          <View style={styles.card}>
            <NutritionLabel>
              {t("nutrition.whichMealIsThis").toUpperCase()}
            </NutritionLabel>
            <View style={styles.chipRow}>
              {MEAL_SLOTS.map((slot) => {
                const selected = mealType === slot;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={slot}
                    onPress={() => setMealType(slot)}
                    style={[styles.chip, selected && styles.chipSelected]}
                    testID={`nutrition-meal-slot-${slot.toLowerCase()}`}
                  >
                    <AivoText
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}
                    >
                      {mealTypes[slot]}
                    </AivoText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {scan && scan.confidence !== "HIGH" ? (
            <View style={styles.notice} testID="nutrition-review-notice">
              <AivoText style={styles.noticeTitle}>
                {confidence[scan.confidence]}
              </AivoText>
              <AivoText style={styles.noticeText}>
                {t("nutrition.checkPortions")}
              </AivoText>
            </View>
          ) : null}

          {candidates.map((candidate) => (
            <View key={candidate.id} style={styles.card}>
              <View style={styles.candidateHeader}>
                <View style={styles.candidateText}>
                  <AivoText style={styles.candidateName}>{candidate.name}</AivoText>
                  <AivoText style={styles.candidateConfidence}>
                    {confidence[candidate.confidence]}
                  </AivoText>
                </View>
                <Pressable
                  accessibilityLabel={t("a11y.removeFood", {
                    name: candidate.name,
                  })}
                  accessibilityRole="button"
                  onPress={() => removeCandidate(candidate.id)}
                  style={styles.removeButton}
                >
                  <AivoText style={styles.removeButtonText}>
                    {t("common.remove")}
                  </AivoText>
                </Pressable>
              </View>

              <View style={styles.portionRow}>
                <AivoText style={styles.portionLabel}>{t("nutrition.portion")}</AivoText>
                <AivoInput
                  accessibilityLabel={t("a11y.portionOf", {
                    name: candidate.name,
                  })}
                  keyboardType="number-pad"
                  onChangeText={(text) => {
                    const parsed = Number.parseInt(
                      text.replace(/[^\d]/g, ""),
                      10,
                    );
                    if (Number.isFinite(parsed) && parsed > 0) {
                      changeGrams(candidate.id, parsed);
                    }
                  }}
                  selectTextOnFocus
                  style={styles.portionInput}
                  testID={`nutrition-grams-${candidate.id}`}
                  value={String(candidate.grams)}
                />
                <AivoText style={styles.portionUnit}>
                  {portionUnitLabel(candidate.amount.unit, locale)}
                </AivoText>
              </View>
            </View>
          ))}

          {scan ? (
            <View style={styles.card}>
              <NutritionLabel>
                {t("nutrition.estimatedForThisMeal").toUpperCase()}
              </NutritionLabel>
              <AivoText style={styles.estimate} testID="nutrition-scan-estimate">
                {formatNumber(locale, scan.estimatedNutrition.calories)} kcal
              </AivoText>
              <AivoText style={styles.estimateMeta}>
                {formatNumber(locale, scan.estimatedNutrition.protein)}g protein ·{" "}
                {formatNumber(locale, scan.estimatedNutrition.carbohydrates)}g{" "}
                {t("nutrition.macroCarbs").toLowerCase()} ·{" "}
                {formatNumber(locale, scan.estimatedNutrition.fat)}g{" "}
                {t("nutrition.macroFat").toLowerCase()}
              </AivoText>
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={isSaving || candidates.length === 0}
            onPress={() => {
              void confirm().then((logged) => {
                if (logged) {
                  // Back to the diary that opened the scan. A replace put a
                  // second diary on the stack, so the back button showed the
                  // diary again.
                  router.dismissTo("/plan/nutrition");
                }
              });
            }}
            style={({ pressed }) => [
              styles.primaryButton,
              (isSaving || candidates.length === 0) && styles.disabled,
              pressed && styles.pressed,
            ]}
            testID="nutrition-confirm"
          >
            <AivoText style={styles.primaryButtonText}>
              {isSaving ? t("common.saving") : t("nutrition.logThisMeal")}
            </AivoText>
          </Pressable>
        </>
      )}

      <FeaturePaywall reason={paywallReason} testID="nutrition-scan-paywall" />

      {errorMessage ? <NutritionError>{errorMessage}</NutritionError> : null}
    </ScrollView>
  );
}

/**
 * The styles of the scan screen.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function useStyles() {
  const colors = useNutritionColors();

  return useMemo(
    () =>
      StyleSheet.create({
        screen: {
          flex: 1,
          backgroundColor: colors.canvas,
        },
        content: {
          paddingHorizontal: NutritionSpacing.lg,
          gap: NutritionSpacing.lg,
        },
        card: {
          backgroundColor: colors.surface,
          borderRadius: NutritionRadius.xl,
          padding: NutritionSpacing.lg,
          gap: NutritionSpacing.md,
        },
        chipRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: NutritionSpacing.sm,
        },
        chip: {
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.lg,
          borderRadius: NutritionRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.surface,
        },
        chipSelected: {
          borderColor: colors.brand,
          backgroundColor: colors.mist,
        },
        chipText: {
          color: colors.muted,
          fontSize: 15,
          fontWeight: "700",
        },
        chipTextSelected: {
          color: colors.brand,
        },
        /*
          The viewfinder of the design.

          The frame is dashed: the dish has to sit inside it, so the frame
          carries the instruction of the shot.
        */
        viewfinder: {
          backgroundColor: colors.surface,
          borderRadius: NutritionRadius.xl,
          borderWidth: 2,
          borderStyle: "dashed",
          borderColor: colors.line,
          paddingVertical: NutritionSpacing.xl,
          paddingHorizontal: NutritionSpacing.lg,
          alignItems: "center",
          gap: NutritionSpacing.sm,
          overflow: "hidden" as const,
        },
        corner: {
          position: "absolute",
          width: 22,
          height: 22,
          borderColor: colors.brand,
        },
        cornerTopLeft: {
          top: 12,
          left: 12,
          borderTopWidth: 3,
          borderLeftWidth: 3,
        },
        cornerTopRight: {
          top: 12,
          right: 12,
          borderTopWidth: 3,
          borderRightWidth: 3,
        },
        cornerBottomLeft: {
          bottom: 12,
          left: 12,
          borderBottomWidth: 3,
          borderLeftWidth: 3,
        },
        cornerBottomRight: {
          bottom: 12,
          right: 12,
          borderBottomWidth: 3,
          borderRightWidth: 3,
        },
        viewfinderBody: {
          alignItems: "center",
          gap: NutritionSpacing.sm,
        },
        capsule: {
          width: 64,
          height: 64,
          borderRadius: NutritionRadius.xl,
          backgroundColor: colors.mist,
          borderWidth: 1,
          borderColor: colors.line,
          alignItems: "center",
          justifyContent: "center",
        },
        aiBadge: {
          position: "absolute",
          top: -6,
          right: -12,
          paddingHorizontal: NutritionSpacing.sm,
          paddingVertical: 2,
          borderRadius: NutritionRadius.pill,
          backgroundColor: colors.brand,
        },
        aiBadgeText: {
          ...Typography.caption,
          fontWeight: "800",
          color: colors.onBrandSurface,
        },
        instantTag: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: NutritionSpacing.md,
          paddingVertical: NutritionSpacing.xs,
          borderRadius: NutritionRadius.pill,
          backgroundColor: colors.mist,
          borderWidth: 1,
          borderColor: colors.line,
        },
        instantDot: {
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: colors.brand,
        },
        instantText: {
          ...Typography.caption,
          color: colors.brand,
        },
        viewfinderTitle: {
          ...Typography.subheading,
          color: colors.ink,
          textAlign: "center",
        },
        viewfinderHint: {
          ...Typography.small,
          color: colors.muted,
          textAlign: "center",
        },
        preview: {
          width: "100%",
          height: 240,
          borderRadius: NutritionRadius.xl,
          backgroundColor: colors.mist,
        },
        actionRow: {
          flexDirection: "row",
          gap: NutritionSpacing.md,
        },
        primaryButton: {
          backgroundColor: colors.brandSurface,
          borderRadius: NutritionRadius.pill,
          minHeight: MIN_TOUCH_TARGET + 8,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: NutritionSpacing.sm,
          paddingHorizontal: NutritionSpacing.xl,
        },
        primaryButtonText: {
          color: colors.onBrandSurface,
          fontSize: 16,
          fontWeight: "700",
        },
        secondaryButton: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: NutritionSpacing.sm,
          backgroundColor: colors.surface,
          borderRadius: NutritionRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          minHeight: MIN_TOUCH_TARGET,
        },
        secondaryButtonText: {
          color: colors.brand,
          fontSize: 15,
          fontWeight: "700",
        },
        disabled: {
          opacity: 0.5,
        },
        pressed: {
          opacity: 0.7,
        },
        /*
          The card of the retention.

          It sits under the action: the plan of the user is a fact of the
          account, not a condition of the shot.
        */
        retentionCard: {
          flexDirection: "row",
          gap: NutritionSpacing.md,
          backgroundColor: colors.surface,
          borderRadius: NutritionRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          padding: NutritionSpacing.md,
        },
        retentionIcon: {
          width: 32,
          height: 32,
          borderRadius: NutritionRadius.md,
          backgroundColor: colors.mist,
          alignItems: "center",
          justifyContent: "center",
        },
        retentionBody: {
          flex: 1,
          gap: NutritionSpacing.xs,
        },
        retentionHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: NutritionSpacing.sm,
        },
        retentionTitle: {
          ...Typography.label,
          color: colors.ink,
          flexShrink: 1,
        },
        retentionPlan: {
          paddingHorizontal: NutritionSpacing.sm,
          paddingVertical: 2,
          borderRadius: NutritionRadius.pill,
          backgroundColor: colors.mist,
          borderWidth: 1,
          borderColor: colors.line,
        },
        retentionPlanText: {
          ...Typography.caption,
          color: colors.brand,
          fontWeight: "700",
        },
        retentionText: {
          ...Typography.caption,
          color: colors.muted,
          lineHeight: 17,
        },
        privacyNote: {
          color: colors.muted,
          fontSize: 14,
          lineHeight: 19,
        },
        notice: {
          backgroundColor: colors.mist,
          borderRadius: NutritionRadius.xl,
          padding: NutritionSpacing.lg,
          gap: NutritionSpacing.xs,
        },
        noticeTitle: {
          color: colors.brand,
          fontSize: 14,
          fontWeight: "700",
        },
        noticeText: {
          color: colors.brand,
          fontSize: 14,
          lineHeight: 21,
          opacity: 0.85,
        },
        candidateHeader: {
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: NutritionSpacing.md,
        },
        candidateText: {
          flex: 1,
          gap: 2,
        },
        candidateName: {
          color: colors.ink,
          fontSize: 16,
          fontWeight: "700",
        },
        candidateConfidence: {
          color: colors.muted,
          fontSize: 14,
        },
        removeButton: {
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          paddingHorizontal: NutritionSpacing.sm,
        },
        removeButtonText: {
          color: colors.muted,
          fontSize: 14,
          fontWeight: "600",
        },
        portionRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: NutritionSpacing.md,
        },
        portionLabel: {
          color: colors.muted,
          fontSize: 14,
          fontWeight: "600",
        },
        portionInput: {
          minHeight: MIN_TOUCH_TARGET,
          width: 96,
          borderRadius: NutritionRadius.lg,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.canvas,
          paddingHorizontal: NutritionSpacing.md,
          color: colors.ink,
          fontSize: 16,
        },
        portionUnit: {
          color: colors.muted,
          fontSize: 14,
        },
        estimate: {
          color: colors.ink,
          fontSize: 30,
          fontWeight: "800",
          letterSpacing: -1,
        },
        estimateMeta: {
          color: colors.muted,
          fontSize: 14,
        },
      }),
    [colors],
  );
}
