import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { SchedulePreferences } from "@aivo/types";
import { scheduleDayKey, scheduleWorkoutTimeKey } from "@aivo/i18n";
import { paletteFor } from "@aivo/theme";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { ScreenHeader } from "@/components/screen-header";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useSchedulePreferences } from "../hooks/use-schedule-preferences";
import { MIN_TOUCH_TARGET } from "../theme";

/**
 * The preferences of the schedule.
 *
 * The screen tells the server when the user is free and when they prefer to
 * train. The server owns the plan: the screen never places an activity and
 * never decides whether a day fits.
 *
 * Only the fields the user changed are sent, so the screen never overwrites
 * a preference it never read.
 */
const WORKOUT_TIMES = [
  "MORNING",
  "AFTERNOON",
  "EVENING",
  "NO_PREFERENCE",
] as const;

export function SchedulePreferencesScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const styles = useStyles(colors);

  const { loadState, preferences, saveState, refresh, save } =
    useSchedulePreferences();

  if (loadState === "loading") {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <AivoText style={{ color: colors.muted }}>{t("schedule.loading")}</AivoText>
      </View>
    );
  }

  if (loadState === "error" || !preferences) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <ErrorState
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          testID="schedule-preferences-error"
          title={t("schedule.loadFailed")}
        />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + FeatureSpacing.xl,
          paddingBottom: insets.bottom + FeatureSpacing.xxl,
        },
      ]}
      style={styles.screen}
      testID="schedule-preferences"
    >
      <ScreenHeader
        description={t("schedule.preferences.availabilityHint")}
        eyebrow={t("navigation.plan")}
        title={t("schedule.preferences.title")}
      />

      <Panel title={t("schedule.preferences.availability")}>
        {preferences.availability.map((_, day) => (
          <AvailabilityDay
            availability={preferences.availability}
            busy={saveState === "saving"}
            day={day}
            key={`availability-${day}`}
            onChange={(availability) => void save({ availability })}
          />
        ))}
      </Panel>

      <Panel title={t("schedule.preferences.title")}>
        <View style={styles.field}>
          <AivoText style={[styles.label, { color: colors.ink }]}>
            {t("schedule.preferences.preferredWorkoutTime")}
          </AivoText>

          <View style={styles.chipRow}>
            {WORKOUT_TIMES.map((time) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: preferences.preferredWorkoutTime === time }}
                key={time}
                onPress={() =>
                  void save({ preferredWorkoutTime: time })
                }
                style={[
                  styles.chip,
                  {
                    borderColor: colors.line,
                    backgroundColor:
                      preferences.preferredWorkoutTime === time
                        ? colors.mist
                        : "transparent",
                  },
                ]}
                testID={`schedule-preferred-workout-time-${time}`}
              >
                <AivoText style={[styles.chipText, { color: colors.ink }]}>
                  {t(scheduleWorkoutTimeKey(time))}
                </AivoText>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <AivoText style={[styles.label, { color: colors.ink }]}>
            {t("schedule.preferences.workoutDuration")}
          </AivoText>

          <AivoInput
            keyboardType="number-pad"
            onChangeText={(value) =>
              void save({ workoutDurationMinutes: Number(value) })
            }
            style={[
              styles.input,
              { backgroundColor: colors.mist, color: colors.ink },
            ]}
            testID="schedule-workout-duration"
            value={String(preferences.workoutDurationMinutes)}
          />
        </View>

        <View style={styles.field}>
          <AivoText style={[styles.label, { color: colors.ink }]}>
            {t("schedule.preferences.workoutsPerWeek")}
          </AivoText>

          <AivoInput
            keyboardType="number-pad"
            onChangeText={(value) =>
              void save({ workoutsPerWeek: Number(value) })
            }
            style={[
              styles.input,
              { backgroundColor: colors.mist, color: colors.ink },
            ]}
            testID="schedule-workouts-per-week"
            value={String(preferences.workoutsPerWeek)}
          />
        </View>

        <View style={styles.field}>
          <AivoText style={[styles.label, { color: colors.ink }]}>
            {t("schedule.preferences.preferredRestDay")}
          </AivoText>

          <View style={styles.chipRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: preferences.preferredRestDay === null }}
              onPress={() => void save({ preferredRestDay: null })}
              style={[
                styles.chip,
                {
                  borderColor: colors.line,
                  backgroundColor:
                    preferences.preferredRestDay === null ? colors.mist : "transparent",
                },
              ]}
              testID="schedule-preferred-rest-day-none"
            >
              <AivoText style={[styles.chipText, { color: colors.ink }]}>
                {t("schedule.preferences.none")}
              </AivoText>
            </Pressable>

            {[0, 1, 2, 3, 4, 5, 6].map((day) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: preferences.preferredRestDay === day }}
                key={day}
                onPress={() => void save({ preferredRestDay: day })}
                style={[
                  styles.chip,
                  {
                    borderColor: colors.line,
                    backgroundColor:
                      preferences.preferredRestDay === day ? colors.mist : "transparent",
                  },
                ]}
                testID={`schedule-preferred-rest-day-${day}`}
              >
                <AivoText style={[styles.chipText, { color: colors.ink }]}>
                  {t(scheduleDayKey(day))}
                </AivoText>
              </Pressable>
            ))}
          </View>
        </View>

        <TimeField
          label={t("schedule.preferences.wakeUpTime")}
          onChange={(wakeUpTime) => void save({ wakeUpTime })}
          testID="schedule-wake-up-time"
          value={preferences.wakeUpTime}
        />

        <TimeField
          label={t("schedule.preferences.sleepTime")}
          onChange={(sleepTime) => void save({ sleepTime })}
          testID="schedule-sleep-time"
          value={preferences.sleepTime}
        />

        <TimeField
          label={t("schedule.preferences.breakfast")}
          onChange={(breakfast) =>
            void save({ mealTimes: { ...preferences.mealTimes, breakfast } })
          }
          testID="schedule-breakfast-time"
          value={preferences.mealTimes.breakfast}
        />

        <TimeField
          label={t("schedule.preferences.lunch")}
          onChange={(lunch) =>
            void save({ mealTimes: { ...preferences.mealTimes, lunch } })
          }
          testID="schedule-lunch-time"
          value={preferences.mealTimes.lunch}
        />

        <TimeField
          label={t("schedule.preferences.dinner")}
          onChange={(dinner) =>
            void save({ mealTimes: { ...preferences.mealTimes, dinner } })
          }
          testID="schedule-dinner-time"
          value={preferences.mealTimes.dinner}
        />

        {saveState === "saved" ? (
          <AivoText
            style={[styles.muted, { color: colors.brand }]}
            testID="schedule-preferences-saved"
          >
            {t("schedule.preferences.saved")}
          </AivoText>
        ) : null}

        {saveState === "error" ? (
          <AivoText
            style={[styles.muted, { color: colors.danger }]}
            testID="schedule-preferences-save-failed"
          >
            {t("schedule.preferences.saveFailed")}
          </AivoText>
        ) : null}
      </Panel>
    </ScrollView>
  );
}

/**
 * One time of the preferences.
 *
 * The field is a plain text field of `HH:mm`, so the keyboard of the device
 * never has to parse a moment itself.
 */
function TimeField({
  label,
  onChange,
  testID,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  testID: string;
  value: string;
}) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const styles = useStyles(colors);

  return (
    <View style={styles.field}>
      <AivoText style={[styles.label, { color: colors.ink }]}>{label}</AivoText>

      <AivoInput
        autoCapitalize="none"
        keyboardType="numbers-and-punctuation"
        maxLength={5}
        onChangeText={onChange}
        style={[styles.input, { backgroundColor: colors.mist, color: colors.ink }]}
        testID={testID}
        value={value}
      />
    </View>
  );
}

/**
 * The free windows of one day.
 *
 * The editor owns the shape of the availability and sends the whole shape
 * to the server. The server decides which of those windows actually fits
 * the plan, so the editor never places an activity.
 */
function AvailabilityDay({
  day,
  availability,
  busy,
  onChange,
}: {
  day: number;
  availability: SchedulePreferences["availability"];
  busy: boolean;
  onChange: (availability: SchedulePreferences["availability"]) => void;
}) {
  const { t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);
  const styles = useStyles(colors);

  const windows = availability[day] ?? [];

  const replaceDay = (
    next: SchedulePreferences["availability"][number],
  ) => {
    onChange(
      availability.map((current, index) => (index === day ? next : current)),
    );
  };

  const addWindow = () => {
    replaceDay([...windows, { start: "07:00", end: "12:00" }]);
  };

  const removeWindow = (index: number) => {
    replaceDay(windows.filter((_, position) => position !== index));
  };

  const updateWindow = (
    index: number,
    change: Partial<{ start: string; end: string }>,
  ) => {
    replaceDay(
      windows.map((window, position) =>
        position === index ? { ...window, ...change } : window,
      ),
    );
  };

  return (
    <View style={styles.availabilityDay} testID={`schedule-availability-${day}`}>
      <View style={styles.availabilityHeader}>
        <AivoText style={[styles.label, { color: colors.ink }]}>
          {t(scheduleDayKey(day))}
        </AivoText>

        <Button
          label={t("schedule.preferences.addWindow")}
          onPress={addWindow}
          size="sm"
          variant="secondary"
        />
      </View>

      {windows.length === 0 ? (
        <AivoText style={[styles.muted, { color: colors.muted }]}>
          {t("schedule.preferences.none")}
        </AivoText>
      ) : null}

      {windows.map((window, index) => (
        <View
          key={`availability-${day}-${index}`}
          style={styles.windowRow}
          testID={`schedule-availability-${day}-${index}`}
        >
          <AivoInput
            accessibilityLabel={t("schedule.preferences.windowStart")}
            autoCapitalize="none"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            onChangeText={(start) => updateWindow(index, { start })}
            style={[styles.input, { backgroundColor: colors.mist, color: colors.ink }]}
            value={window.start}
          />

          <AivoText style={{ color: colors.muted }}>–</AivoText>

          <AivoInput
            accessibilityLabel={t("schedule.preferences.windowEnd")}
            autoCapitalize="none"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            onChangeText={(end) => updateWindow(index, { end })}
            style={[styles.input, { backgroundColor: colors.mist, color: colors.ink }]}
            value={window.end}
          />

          <Button
            disabled={busy}
            label={t("schedule.preferences.removeWindow")}
            onPress={() => removeWindow(index)}
            size="sm"
            variant="ghost"
          />
        </View>
      ))}
    </View>
  );
}

/**
 * The styles of the preferences screen.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function useStyles(colors: ReturnType<typeof paletteFor>) {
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
          paddingHorizontal: FeatureSpacing.xl,
        },
        content: {
          paddingHorizontal: FeatureSpacing.lg,
          gap: FeatureSpacing.md,
        },
        label: {
          ...Typography.small,
          fontWeight: "700",
        },
        muted: {
          ...Typography.small,
        },
        field: {
          gap: FeatureSpacing.sm,
        },
        input: {
          ...Typography.body,
          minHeight: MIN_TOUCH_TARGET,
          borderRadius: FeatureRadius.md,
          paddingHorizontal: FeatureSpacing.md,
        },
        chipRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: FeatureSpacing.sm,
        },
        chip: {
          minHeight: MIN_TOUCH_TARGET,
          borderWidth: 1,
          borderRadius: FeatureRadius.pill,
          paddingHorizontal: FeatureSpacing.lg,
          justifyContent: "center",
        },
        chipText: {
          ...Typography.small,
          fontWeight: "600",
        },
        availabilityDay: {
          gap: FeatureSpacing.sm,
        },
        availabilityHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: FeatureSpacing.md,
        },
        windowRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: FeatureSpacing.sm,
        },
      }),
    [colors],
  );
}
