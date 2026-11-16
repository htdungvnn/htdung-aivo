import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ScheduleDay, ScheduleItem, ScheduleItemType } from "@aivo/types";
import { scheduleDayKey, scheduleDayShortKey, scheduleItemTypeKey } from "@aivo/i18n";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { ErrorState } from "@/components/error-state";
import { ScreenHeader } from "@/components/screen-header";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";

import { useScheduleCalendar } from "../hooks/use-schedule-calendar";
import { ScheduleRadius, ScheduleSpacing } from "../scale";
import { MIN_TOUCH_TARGET, useScheduleColors } from "../theme";
import { itemState, itemTitleKey } from "../view-model";

/**
 * The kinds of activity the user can add.
 *
 * The list is a subset of the kinds the server accepts: the user adds what
 * belongs to their own day, the engine adds the rest.
 */
const ADDABLE_TYPES: readonly ScheduleItemType[] = [
  "WORKOUT",
  "WALK",
  "MEAL",
  "HYDRATION",
  "RECOVERY",
  "SLEEP",
  "COACH",
  "HABIT",
  "OTHER",
];

/**
 * The calendar of the schedule.
 *
 * The screen shows the seven days of the week the API built and lets the
 * user shape the week: add an activity of their own and move an activity to
 * another day.
 *
 * The server owns the plan. The screen never decides whether an activity
 * fits, never resolves a conflict by itself and never moves a pinned
 * activity: it asks, and it renders the answer.
 */
export function ScheduleCalendarScreen() {
  const insets = useSafeAreaInsets();
  const colors = useScheduleColors();
  const styles = useStyles();
  const { t } = useLocale();

  const { loadState, week, busy, refresh, add, move } = useScheduleCalendar();

  const [addingOn, setAddingOn] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (loadState === "loading") {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <AivoText style={[styles.mutedText, { color: colors.muted }]}>
          {t("schedule.loading")}
        </AivoText>
      </View>
    );
  }

  if (loadState === "error" || !week) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <ErrorState
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          testID="schedule-calendar-error"
          title={t("schedule.loadFailed")}
        />
      </View>
    );
  }

  const handleAdd = async (input: {
    date: string;
    type: ScheduleItemType;
    title: string;
    startTime: string;
    durationMinutes: number;
  }) => {
    const succeeded = await add(input);

    if (succeeded) {
      setAddingOn(null);
      setNotice(t("schedule.add.added"));
      setErrorMessage(null);

      return;
    }

    setErrorMessage(t("schedule.add.failed"));
  };

  const handleMove = async (
    itemId: string,
    input: { date: string; startTime: string },
  ) => {
    const succeeded = await move(itemId, input);

    if (succeeded) {
      setMovingId(null);
      setNotice(t("schedule.move.moved"));
      setErrorMessage(null);

      return;
    }

    setErrorMessage(t("schedule.move.failed"));
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + ScheduleSpacing.xl,
          paddingBottom: insets.bottom + ScheduleSpacing.xxl,
        },
      ]}
      style={styles.screen}
      testID="schedule-calendar"
    >
      <ScreenHeader
        description={t("schedule.week.range", { from: week.from, to: week.to })}
        eyebrow={t("navigation.plan")}
        title={t("schedule.calendar.title")}
      />

      {notice ? (
        <AivoText
          style={[styles.mutedText, { color: colors.brand }]}
          testID="schedule-calendar-notice"
        >
          {notice}
        </AivoText>
      ) : null}

      {errorMessage ? (
        <AivoText
          style={[styles.mutedText, { color: colors.danger }]}
          testID="schedule-calendar-failed"
        >
          {errorMessage}
        </AivoText>
      ) : null}

      <View testID="schedule-calendar-days">
        {week.days.map((day) => (
          <DayPanel
            adding={addingOn === day.date}
            busy={busy}
            day={day}
            key={day.date}
            movingId={movingId}
            onAdd={() => setAddingOn(day.date)}
            onCancelAdd={() => setAddingOn(null)}
            onCancelMove={() => setMovingId(null)}
            onMove={(itemId, input) => void handleMove(itemId, input)}
            onStartMove={(itemId) => setMovingId(itemId)}
            onSubmitAdd={(input) => void handleAdd(input)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

/**
 * One day of the calendar.
 *
 * The day carries its activities and the two actions the user owns: add an
 * activity of their own and move an activity that is not pinned.
 */
function DayPanel({
  day,
  adding,
  busy,
  movingId,
  onAdd,
  onCancelAdd,
  onCancelMove,
  onMove,
  onStartMove,
  onSubmitAdd,
}: {
  day: ScheduleDay;
  adding: boolean;
  busy: boolean;
  movingId: string | null;
  onAdd: () => void;
  onCancelAdd: () => void;
  onCancelMove: () => void;
  onMove: (itemId: string, input: { date: string; startTime: string }) => void;
  onStartMove: (itemId: string) => void;
  onSubmitAdd: (input: {
    date: string;
    type: ScheduleItemType;
    title: string;
    startTime: string;
    durationMinutes: number;
  }) => void;
}) {
  const colors = useScheduleColors();
  const styles = useStyles();
  const { t } = useLocale();

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
      testID={`schedule-calendar-day-${day.date}`}
    >
      <View style={styles.dayHeader}>
        <View style={styles.dayTitles}>
          <AivoText style={[styles.dayName, { color: colors.ink }]}>
            {t(scheduleDayKey(day.weekday))}
          </AivoText>

          <AivoText style={[styles.dayDate, { color: colors.muted }]}>
            {t(scheduleDayShortKey(day.weekday))} · {day.date}
          </AivoText>
        </View>

        <Button
          label={t("schedule.add.title")}
          onPress={onAdd}
          size="sm"
          variant="secondary"
        />
      </View>

      {adding ? (
        <AddActivityForm
          busy={busy}
          date={day.date}
          onCancel={onCancelAdd}
          onSubmit={onSubmitAdd}
        />
      ) : null}

      {day.items.length === 0 ? (
        <AivoText style={[styles.mutedText, { color: colors.muted }]}>
          {t("schedule.today.empty")}
        </AivoText>
      ) : (
        <View style={styles.items}>
          {day.items.map((item) => (
            <CalendarItem
              busy={busy}
              item={item}
              key={item.id}
              moving={movingId === item.id}
              onCancelMove={onCancelMove}
              onMove={onMove}
              onStartMove={onStartMove}
            />
          ))}
        </View>
      )}
    </View>
  );
}

/**
 * The form that adds one activity to a day.
 *
 * The form owns the fields the user fills in and hands them to the server.
 * The server decides whether the activity fits and which free window it
 * could take, so the form never places the activity by itself.
 */
function AddActivityForm({
  busy,
  date,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  date: string;
  onCancel: () => void;
  onSubmit: (input: {
    date: string;
    type: ScheduleItemType;
    title: string;
    startTime: string;
    durationMinutes: number;
  }) => void;
}) {
  const colors = useScheduleColors();
  const styles = useStyles();
  const { t } = useLocale();

  const [type, setType] = useState<ScheduleItemType>("WORKOUT");
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("18:00");
  const [durationMinutes, setDurationMinutes] = useState("45");

  const canSubmit = title.trim().length > 0 && !busy;

  return (
    <View
      style={[styles.form, { borderColor: colors.line, backgroundColor: colors.mist }]}
      testID="schedule-add-form"
    >
      <AivoText style={[styles.formTitle, { color: colors.ink }]}>
        {t("schedule.add.title")}
      </AivoText>

      <AivoText style={[styles.mutedText, { color: colors.muted }]}>
        {t("schedule.add.description")}
      </AivoText>

      <AivoInput
        maxLength={160}
        onChangeText={setTitle}
        placeholder={t("schedule.add.namePlaceholder")}
        style={[styles.input, { backgroundColor: colors.surface, color: colors.ink }]}
        testID="schedule-add-name"
        value={title}
      />

      <View style={styles.chipRow}>
        {ADDABLE_TYPES.map((candidate) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: type === candidate }}
            key={candidate}
            onPress={() => setType(candidate)}
            style={[
              styles.chip,
              {
                borderColor: colors.line,
                backgroundColor: type === candidate ? colors.surface : "transparent",
              },
            ]}
            testID={`schedule-add-type-${candidate}`}
          >
            <AivoText style={[styles.chipText, { color: colors.ink }]}>
              {t(scheduleItemTypeKey(candidate))}
            </AivoText>
          </Pressable>
        ))}
      </View>

      <View style={styles.formRow}>
        <View style={styles.formField}>
          <AivoText style={[styles.formLabel, { color: colors.ink }]}>
            {t("schedule.add.start")}
          </AivoText>

          <AivoInput
            autoCapitalize="none"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            onChangeText={setStartTime}
            style={[
              styles.input,
              { backgroundColor: colors.surface, color: colors.ink },
            ]}
            testID="schedule-add-start-time"
            value={startTime}
          />
        </View>

        <View style={styles.formField}>
          <AivoText style={[styles.formLabel, { color: colors.ink }]}>
            {t("schedule.add.duration")}
          </AivoText>

          <AivoInput
            keyboardType="number-pad"
            onChangeText={setDurationMinutes}
            style={[
              styles.input,
              { backgroundColor: colors.surface, color: colors.ink },
            ]}
            testID="schedule-add-duration"
            value={durationMinutes}
          />
        </View>
      </View>

      <View style={styles.formActions}>
        <Button
          disabled={!canSubmit}
          label={
            busy ? t("schedule.add.submitting") : t("schedule.add.submit")
          }
          onPress={() =>
            onSubmit({
              date,
              type,
              title: title.trim(),
              startTime,
              durationMinutes: Number(durationMinutes) || 0,
            })
          }
          size="sm"
          testID="schedule-add-submit"
        />

        <Button
          label={t("schedule.add.cancel")}
          onPress={onCancel}
          size="sm"
          variant="ghost"
        />
      </View>
    </View>
  );
}

/**
 * One activity of the calendar.
 *
 * The activity shows its moment, its kind and its state. A pinned activity
 * never offers the move action: the server would refuse it anyway, so the
 * screen does not ask.
 */
function CalendarItem({
  item,
  moving,
  busy,
  onStartMove,
  onCancelMove,
  onMove,
}: {
  item: ScheduleItem;
  moving: boolean;
  busy: boolean;
  onStartMove: (itemId: string) => void;
  onCancelMove: () => void;
  onMove: (itemId: string, input: { date: string; startTime: string }) => void;
}) {
  const colors = useScheduleColors();
  const styles = useStyles();
  const { t } = useLocale();

  const state = itemState(item);
  const titleKey = itemTitleKey(item);

  return (
    <View
      style={styles.itemRow}
      testID={`schedule-calendar-item-${item.id}`}
    >
      <AivoText style={[styles.itemTime, { color: colors.ink }]}>
        {item.startTime}
      </AivoText>

      <View style={styles.itemText}>
        <AivoText
          style={[
            styles.itemTitle,
            {
              color:
                state === "planned" || state === "active" ? colors.ink : colors.muted,
              textDecorationLine: state === "done" ? "line-through" : "none",
            },
          ]}
        >
          {titleKey ? t(titleKey) : item.title}
        </AivoText>

        <AivoText style={[styles.itemDuration, { color: colors.muted }]}>
          {item.durationMinutes}′
        </AivoText>

        {item.isLocked ? (
          <AivoText style={[styles.itemDuration, { color: colors.muted }]}>
            {t("schedule.locked.badge")}
          </AivoText>
        ) : null}

        {!item.isLocked && item.status !== "COMPLETED" ? (
          <View>
            {moving ? (
              <MoveActivityForm
                busy={busy}
                item={item}
                onCancel={onCancelMove}
                onSubmit={(input) => onMove(item.id, input)}
              />
            ) : (
              <Button
                label={t("schedule.action.move")}
                onPress={() => onStartMove(item.id)}
                size="sm"
                variant="ghost"
                testID={`schedule-calendar-move-${item.id}`}
              />
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/**
 * The form that moves one activity to another day or another moment.
 *
 * The server owns the move: it refuses a pinned activity and it reports the
 * conflicts the move creates, so the form only asks for the target.
 */
function MoveActivityForm({
  busy,
  item,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  item: ScheduleItem;
  onCancel: () => void;
  onSubmit: (input: { date: string; startTime: string }) => void;
}) {
  const colors = useScheduleColors();
  const styles = useStyles();
  const { t } = useLocale();

  const [date, setDate] = useState(item.date);
  const [startTime, setStartTime] = useState(item.startTime);

  return (
    <View
      style={[styles.form, { borderColor: colors.line, backgroundColor: colors.mist }]}
      testID="schedule-move-form"
    >
      <AivoText style={[styles.formTitle, { color: colors.ink }]}>
        {t("schedule.move.title")}
      </AivoText>

      <View style={styles.formRow}>
        <View style={styles.formField}>
          <AivoText style={[styles.formLabel, { color: colors.ink }]}>
            {t("schedule.move.day")}
          </AivoText>

          <AivoInput
            autoCapitalize="none"
            maxLength={10}
            onChangeText={setDate}
            style={[
              styles.input,
              { backgroundColor: colors.surface, color: colors.ink },
            ]}
            testID="schedule-move-date"
            value={date}
          />
        </View>

        <View style={styles.formField}>
          <AivoText style={[styles.formLabel, { color: colors.ink }]}>
            {t("schedule.add.start")}
          </AivoText>

          <AivoInput
            autoCapitalize="none"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            onChangeText={setStartTime}
            style={[
              styles.input,
              { backgroundColor: colors.surface, color: colors.ink },
            ]}
            testID="schedule-move-start-time"
            value={startTime}
          />
        </View>
      </View>

      <View style={styles.formActions}>
        <Button
          disabled={busy}
          label={t("schedule.move.submit")}
          onPress={() => onSubmit({ date, startTime })}
          size="sm"
          testID="schedule-move-submit"
        />

        <Button
          label={t("schedule.add.cancel")}
          onPress={onCancel}
          size="sm"
          variant="ghost"
        />
      </View>
    </View>
  );
}

/**
 * The styles of the calendar of the schedule.
 */
function useStyles() {
  const colors = useScheduleColors();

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
          paddingHorizontal: ScheduleSpacing.xl,
        },
        content: {
          paddingHorizontal: ScheduleSpacing.lg,
          gap: ScheduleSpacing.md,
        },
        mutedText: {
          ...Typography.small,
        },
        card: {
          borderRadius: ScheduleRadius.xl,
          padding: ScheduleSpacing.lg,
          gap: ScheduleSpacing.md,
        },
        dayHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: ScheduleSpacing.sm,
        },
        dayTitles: {
          flex: 1,
          gap: 2,
        },
        dayName: {
          ...Typography.subheading,
          fontWeight: "700",
        },
        dayDate: {
          ...Typography.caption,
        },
        items: {
          gap: ScheduleSpacing.md,
        },
        itemRow: {
          flexDirection: "row",
          gap: ScheduleSpacing.md,
        },
        itemTime: {
          width: 52,
          ...Typography.small,
          fontWeight: "700",
        },
        itemText: {
          flex: 1,
          gap: 2,
        },
        itemTitle: {
          ...Typography.body,
          fontWeight: "500",
        },
        itemDuration: {
          ...Typography.caption,
        },
        form: {
          borderWidth: 1,
          borderRadius: ScheduleRadius.lg,
          padding: ScheduleSpacing.md,
          gap: ScheduleSpacing.sm,
        },
        formTitle: {
          ...Typography.subheading,
          fontWeight: "700",
        },
        formLabel: {
          ...Typography.caption,
          fontWeight: "700",
        },
        formField: {
          flex: 1,
          gap: ScheduleSpacing.xs,
        },
        formRow: {
          flexDirection: "row",
          gap: ScheduleSpacing.sm,
        },
        formActions: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: ScheduleSpacing.sm,
        },
        input: {
          ...Typography.body,
          minHeight: MIN_TOUCH_TARGET,
          borderRadius: ScheduleRadius.md,
          paddingHorizontal: ScheduleSpacing.md,
        },
        chipRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: ScheduleSpacing.sm,
        },
        chip: {
          minHeight: MIN_TOUCH_TARGET,
          borderWidth: 1,
          borderRadius: ScheduleRadius.pill,
          paddingHorizontal: ScheduleSpacing.md,
          justifyContent: "center",
        },
        chipText: {
          ...Typography.caption,
          fontWeight: "600",
        },
      }),
    [colors],
  );
}
