import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MealType } from "@aivo/types";
import {
  CONFIDENCE_LABELS,
  MEAL_TYPE_LABELS,
  portionUnitLabel,
} from "@aivo/nutrition-content";

import { useFoodScan } from "../hooks/use-food-scan";
import {
  NutritionError,
  NutritionLabel,
  NutritionTitle,
} from "../components/typography";
import {
  MIN_TOUCH_TARGET,
  NutritionColors,
  NutritionRadius,
  NutritionSpacing,
} from "../theme";

const MEAL_SLOTS: MealType[] = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"];

/**
 * The food scan screen of the mobile app.
 *
 * The flow has two steps: take a photo, then confirm what AIVO found. Nothing
 * is written to the diary before the confirmation.
 */
export function NutritionScanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    step,
    scan,
    candidates,
    photoUri,
    isAnalyzing,
    isSaving,
    errorMessage,
    pickPhoto,
    analyze,
    changeGrams,
    removeCandidate,
    confirm,
  } = useFoodScan();

  const [mealType, setMealType] = useState<MealType>("LUNCH");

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
      <NutritionTitle>Scan my food</NutritionTitle>

      {step === "capture" ? (
        <>
          <View style={styles.card}>
            <NutritionLabel>WHICH MEAL IS THIS?</NutritionLabel>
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
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}
                    >
                      {MEAL_TYPE_LABELS[slot]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {photoUri ? (
            <Image
              accessibilityLabel="The meal you are about to scan"
              contentFit="cover"
              source={{ uri: photoUri }}
              style={styles.preview}
              testID="nutrition-photo-preview"
            />
          ) : (
            <View
              style={styles.placeholder}
              testID="nutrition-photo-placeholder"
            >
              <Text style={styles.placeholderText}>📷</Text>
              <Text style={styles.placeholderTitle}>
                Take a photo of your meal
              </Text>
              <Text style={styles.placeholderLead}>
                One clear photo of the whole plate works best.
              </Text>
            </View>
          )}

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
              <Text style={styles.secondaryButtonText}>Camera</Text>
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
              <Text style={styles.secondaryButtonText}>Photos</Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={!photoUri || isAnalyzing}
            onPress={() => void analyze(mealType)}
            style={({ pressed }) => [
              styles.primaryButton,
              (!photoUri || isAnalyzing) && styles.disabled,
              pressed && styles.pressed,
            ]}
            testID="nutrition-analyze"
          >
            <Text style={styles.primaryButtonText}>
              {isAnalyzing ? "Looking at your meal..." : "Analyze my meal"}
            </Text>
          </Pressable>

          <Text style={styles.privacyNote}>
            The photo is analysed and then discarded. AIVO never keeps your food
            photos.
          </Text>
        </>
      ) : (
        <>
          {scan && scan.confidence !== "HIGH" ? (
            <View style={styles.notice} testID="nutrition-review-notice">
              <Text style={styles.noticeTitle}>
                {CONFIDENCE_LABELS[scan.confidence]}
              </Text>
              <Text style={styles.noticeText}>
                Please check the portions below. AIVO estimates the amount from
                the photo, so it is rarely exact.
              </Text>
            </View>
          ) : null}

          {candidates.map((candidate) => (
            <View key={candidate.id} style={styles.card}>
              <View style={styles.candidateHeader}>
                <View style={styles.candidateText}>
                  <Text style={styles.candidateName}>{candidate.name}</Text>
                  <Text style={styles.candidateConfidence}>
                    {CONFIDENCE_LABELS[candidate.confidence]}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel={`Remove ${candidate.name}`}
                  accessibilityRole="button"
                  onPress={() => removeCandidate(candidate.id)}
                  style={styles.removeButton}
                >
                  <Text style={styles.removeButtonText}>Remove</Text>
                </Pressable>
              </View>

              <View style={styles.portionRow}>
                <Text style={styles.portionLabel}>Portion</Text>
                <TextInput
                  accessibilityLabel={`Portion of ${candidate.name} in grams`}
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
                <Text style={styles.portionUnit}>
                  {portionUnitLabel(candidate.amount.unit)}
                </Text>
              </View>
            </View>
          ))}

          {scan ? (
            <View style={styles.card}>
              <NutritionLabel>ESTIMATED FOR THIS MEAL</NutritionLabel>
              <Text style={styles.estimate} testID="nutrition-scan-estimate">
                {scan.estimatedNutrition.calories.toLocaleString("en-US")} kcal
              </Text>
              <Text style={styles.estimateMeta}>
                {scan.estimatedNutrition.protein}g protein ·{" "}
                {scan.estimatedNutrition.carbohydrates}g carbs ·{" "}
                {scan.estimatedNutrition.fat}g fat
              </Text>
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={isSaving || candidates.length === 0}
            onPress={() => {
              void confirm().then((logged) => {
                if (logged) {
                  router.replace("/nutrition");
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
            <Text style={styles.primaryButtonText}>
              {isSaving ? "Saving..." : "Log this meal"}
            </Text>
          </Pressable>
        </>
      )}

      {errorMessage ? <NutritionError>{errorMessage}</NutritionError> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: NutritionColors.canvas,
  },
  content: {
    paddingHorizontal: NutritionSpacing.lg,
    gap: NutritionSpacing.lg,
  },
  card: {
    backgroundColor: NutritionColors.surface,
    borderRadius: NutritionRadius.lg,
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
    borderRadius: NutritionRadius.md,
    borderWidth: 1,
    borderColor: NutritionColors.line,
    backgroundColor: NutritionColors.surface,
  },
  chipSelected: {
    borderColor: NutritionColors.forest,
    backgroundColor: NutritionColors.mist,
  },
  chipText: {
    color: NutritionColors.muted,
    fontSize: 15,
    fontWeight: "700",
  },
  chipTextSelected: {
    color: NutritionColors.forest,
  },
  placeholder: {
    backgroundColor: NutritionColors.surface,
    borderRadius: NutritionRadius.lg,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: NutritionColors.line,
    paddingVertical: NutritionSpacing.xxl,
    alignItems: "center",
    gap: NutritionSpacing.sm,
  },
  placeholderText: {
    fontSize: 40,
  },
  placeholderTitle: {
    color: NutritionColors.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  placeholderLead: {
    color: NutritionColors.muted,
    fontSize: 14,
    textAlign: "center",
  },
  preview: {
    width: "100%",
    height: 240,
    borderRadius: NutritionRadius.lg,
    backgroundColor: NutritionColors.mist,
  },
  actionRow: {
    flexDirection: "row",
    gap: NutritionSpacing.md,
  },
  primaryButton: {
    backgroundColor: NutritionColors.forest,
    borderRadius: NutritionRadius.pill,
    minHeight: MIN_TOUCH_TARGET + 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: NutritionSpacing.xl,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: NutritionColors.surface,
    borderRadius: NutritionRadius.pill,
    borderWidth: 1,
    borderColor: NutritionColors.line,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: NutritionColors.forest,
    fontSize: 15,
    fontWeight: "700",
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.7,
  },
  privacyNote: {
    color: NutritionColors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  notice: {
    backgroundColor: NutritionColors.mist,
    borderRadius: NutritionRadius.lg,
    padding: NutritionSpacing.lg,
    gap: NutritionSpacing.xs,
  },
  noticeTitle: {
    color: NutritionColors.forest,
    fontSize: 14,
    fontWeight: "700",
  },
  noticeText: {
    color: NutritionColors.forest,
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
    color: NutritionColors.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  candidateConfidence: {
    color: NutritionColors.muted,
    fontSize: 13,
  },
  removeButton: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
    paddingHorizontal: NutritionSpacing.sm,
  },
  removeButtonText: {
    color: NutritionColors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  portionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: NutritionSpacing.md,
  },
  portionLabel: {
    color: NutritionColors.muted,
    fontSize: 14,
    fontWeight: "600",
  },
  portionInput: {
    minHeight: MIN_TOUCH_TARGET,
    width: 96,
    borderRadius: NutritionRadius.md,
    borderWidth: 1,
    borderColor: NutritionColors.line,
    backgroundColor: NutritionColors.canvas,
    paddingHorizontal: NutritionSpacing.md,
    color: NutritionColors.ink,
    fontSize: 16,
  },
  portionUnit: {
    color: NutritionColors.muted,
    fontSize: 14,
  },
  estimate: {
    color: NutritionColors.ink,
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -1,
  },
  estimateMeta: {
    color: NutritionColors.muted,
    fontSize: 14,
  },
});
