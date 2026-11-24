import { Modal, Pressable, StyleSheet, View } from "react-native";

import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import {
  SCHEDULE_SKIP_REASONS,
  skipReasonKey,
  type ScheduleSkipReason,
} from "@aivo/schedule-content";
import { useLocale } from "@/features/settings/locale-provider";

import { useScheduleColors } from "../theme";

/**
 * The confirmation of a skip.
 *
 * A skip with the reason "I am tired" replaces the workout with a recovery
 * session. The user must see that before it happens: the sheet says what the
 * day will look like, and the skip only runs when the user confirms it.
 *
 * The component is the Mobile equivalent of `SkipConfirmSheet` of the Web
 * app. The two never share an implementation: one renders DOM elements, the
 * other renders React Native elements.
 */
export function SkipConfirmSheet({
  visible,
  replacesWorkout,
  reason,
  onConfirm,
  onCancel,
}: {
  /** True when the sheet is on the screen. */
  visible: boolean;
  /** True when the workout is replaced by a recovery session. */
  replacesWorkout: boolean;
  /** The reason the user gave. */
  reason: ScheduleSkipReason;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const colors = useScheduleColors();
  const { t } = useLocale();

  return (
    <Modal
      animationType="fade"
      onRequestClose={onCancel}
      transparent
      visible={visible}
    >
      <View style={styles.backdrop}>
        <View
          accessibilityLiveRegion="polite"
          style={[styles.sheet, { backgroundColor: colors.surface }]}
          testID="schedule-skip-confirm"
        >
          <AivoText style={[styles.title, { color: colors.ink }]}>
            {t("schedule.skip.confirmTitle")}
          </AivoText>

          {/*
            The consequence of the skip.

            The day changes when the workout is replaced, so the user is told
            before it happens and never after.
          */}
          <AivoText style={[styles.body, { color: colors.muted }]}>
            {replacesWorkout
              ? t("schedule.skip.confirmWarning")
              : t("schedule.skip.confirmPlain")}
          </AivoText>

          <AivoText style={[styles.caption, { color: colors.muted }]}>
            {t(skipReasonKey(reason) as never)}
          </AivoText>

          <View style={styles.actions}>
            <Button
              label={t("schedule.skip.cancel")}
              onPress={onCancel}
          size="sm"
              testID="schedule-skip-confirm-cancel"
              variant="secondary"
            />

            <Button
              label={t("schedule.skip.confirm")}
              onPress={onConfirm}
              size="sm"
              testID="schedule-skip-confirm-accept"
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/**
 * The reasons of a skip, as the buttons of the row.
 */
export function SkipReasonPicker({
  onPick,
}: {
  onPick: (reason: ScheduleSkipReason) => void;
}) {
  const colors = useScheduleColors();
  const { t } = useLocale();

  return (
    <View style={styles.reasons} testID="schedule-skip-reasons">
      {SCHEDULE_SKIP_REASONS.map((reason) => (
        <Pressable
          accessibilityRole="button"
          key={reason}
          onPress={() => onPick(reason)}
          style={({ pressed }) => [
            styles.reason,
            { borderColor: colors.line },
            pressed && styles.pressed,
          ]}
          testID={`schedule-skip-${reason}`}
        >
          <AivoText style={[styles.reasonText, { color: colors.ink }]}>
            {t(skipReasonKey(reason) as never)}
          </AivoText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: FeatureSpacing.xl,
  },
  sheet: {
    width: "100%",
    maxWidth: 420,
    borderRadius: FeatureRadius.xl,
    padding: FeatureSpacing.lg,
    gap: FeatureSpacing.sm,
  },
  title: {
    ...Typography.subheading,
  },
  body: {
    ...Typography.body,
  },
  caption: {
    ...Typography.caption,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: FeatureSpacing.sm,
    marginTop: FeatureSpacing.sm,
  },
  reasons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: FeatureSpacing.sm,
    marginTop: FeatureSpacing.xs,
  },
  reason: {
    borderWidth: 1,
    borderRadius: FeatureRadius.pill,
    paddingVertical: FeatureSpacing.sm,
    paddingHorizontal: FeatureSpacing.md,
    minHeight: 48,
    justifyContent: "center",
  },
  reasonText: {
    ...Typography.small,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.7,
  },
});
