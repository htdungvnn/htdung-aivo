import { Pressable, ScrollView, StyleSheet } from "react-native";

import type { MuscleFamily } from "@aivo/coach-content";
import type { TranslationKey } from "@aivo/i18n";

import { AivoText } from "@/components/aivo-text";
import { Typography } from "@/constants/typography";
import { ForestRadius, ForestSpacing } from "@/constants/forest-scale";
import { useForestColors } from "@/hooks/use-forest-colors";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The families the filter of the picker knows.
 *
 * The families are the ones of the catalogue of `@aivo/coach-content`, so a
 * filter can never contradict the exercises it filters.
 */
export const EXERCISE_FILTERS: {
  id: MuscleFamily | "ALL";
  labelKey: TranslationKey;
}[] = [
  { id: "ALL", labelKey: "stitch.coach.filters.all" },
  { id: "LOWER_BODY", labelKey: "stitch.coach.filters.lower" },
  { id: "UPPER_BODY", labelKey: "stitch.coach.filters.upper" },
  { id: "CORE", labelKey: "stitch.coach.filters.core" },
  { id: "CARDIO", labelKey: "stitch.coach.filters.cardio" },
];

/**
 * The chips that filter the exercises by family.
 *
 * The row scrolls sideways, so a family never wraps onto a second line and
 * the chips of the design keep the place they are drawn in.
 */
export function ExerciseFilterChips({
  value,
  onChange,
  testID,
}: {
  /** The family the list shows. */
  value: MuscleFamily | "ALL";
  /** What happens when the user picks another family. */
  onChange: (family: MuscleFamily | "ALL") => void;
  testID?: string;
}) {
  const colors = useForestColors();
  const { t } = useLocale();

  return (
    <ScrollView
      accessibilityLabel={t("stitch.coach.filtersLabel")}
      contentContainerStyle={styles.row}
      horizontal
      showsHorizontalScrollIndicator={false}
      testID={testID}
    >
      {EXERCISE_FILTERS.map((candidate) => {
        const active = candidate.id === value;

        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            key={candidate.id}
            onPress={() => onChange(candidate.id)}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: active ? colors.brand : colors.surface,
                borderColor: active ? colors.brand : colors.line,
              },
              pressed ? styles.pressed : null,
            ]}
            testID={`exercise-filter-${candidate.id}`}
          >
            <AivoText
              style={[
                styles.chipText,
                { color: active ? colors.onBrand : colors.muted },
              ]}
            >
              {t(candidate.labelKey)}
            </AivoText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: ForestSpacing.sm,
    paddingVertical: ForestSpacing.xs,
  },
  chip: {
    borderRadius: ForestRadius.pill,
    borderWidth: 1,
    paddingHorizontal: ForestSpacing.lg,
    paddingVertical: ForestSpacing.sm,
    minHeight: 40,
    justifyContent: "center",
  },
  chipText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.7,
  },
});
