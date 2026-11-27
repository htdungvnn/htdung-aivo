import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack } from "expo-router";

import { ScreenHeader } from "@/components/screen-header";
import { ForestSpacing } from "@/constants/forest-scale";
import { useForestColors } from "@/hooks/use-forest-colors";
import { useLocale } from "@/features/settings/locale-provider";

import { ExercisePickerList } from "../components/exercise-picker-list";

/**
 * The screen that lets the user choose the exercise.
 *
 * Every exercise carries the camera it needs, so the user knows where to put
 * the phone before the session starts. The guide of the exercise is one tap
 * away: it shows the setup of the camera and the movement itself.
 *
 * The list is the one of the "Tập luyện" tab of the Plan page, so the two
 * never drift apart.
 */
export function ExercisePickerScreen() {
  const colors = useForestColors();
  const insets = useSafeAreaInsets();
  const { t } = useLocale();

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <Stack.Screen options={{ title: t("coach.exercise.pickerTitle") }} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + ForestSpacing.lg,
            paddingBottom: insets.bottom + ForestSpacing.xxl,
          },
        ]}
      >
        <ScreenHeader
          eyebrow={t("coach.exercise.pickerEyebrow")}
          title={t("coach.exercise.pickerQuestion")}
        />

        <ExercisePickerList testID="exercise-picker-list" />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    padding: ForestSpacing.lg,
    gap: ForestSpacing.md,
  },
});
