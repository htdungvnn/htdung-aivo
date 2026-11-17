import { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { BodyMeasurement } from "@aivo/types";
import {
  changeSinceLastLabel,
  historyRows,
  measuredAtLabel,
  weightLabel,
} from "@aivo/body-content";
import { shortDateLabel } from "@aivo/i18n";
import { parseOptionalNumber } from "@aivo/validation";
import { paletteFor } from "@aivo/theme";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Panel } from "@/components/panel";
import { ScreenHeader } from "@/components/screen-header";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { useLocale } from "@/features/settings/locale-provider";
import { useThemeMode } from "@/features/settings/theme-provider";

import { useBodyHistory, useSaveBodyMeasurement } from "../hooks/use-body";
import { MEASUREMENT_DAYS, measurementMoment } from "../measurement-moment";

/**
 * The weight screen of the profile.
 *
 * The screen records the weight of the user and shows the history of the
 * measurements. Every number comes from the server: the screen never
 * calculates a BMI, never decides whether a weight is plausible and never
 * decides which day a measurement belongs to.
 *
 * The form is deliberately short. A user who weighs themselves wants a number
 * and a moment, and everything else is optional.
 */
const BODY_FAT_BOUNDS = { min: 1, max: 70 };
const WAIST_BOUNDS = { min: 30, max: 300 };

export function BodyScreen() {
  const insets = useSafeAreaInsets();
  const { locale, t } = useLocale();
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  const history = useBodyHistory();
  const saver = useSaveBodyMeasurement();

  const [weight, setWeight] = useState("");
  const [bodyFat, setBodyFat] = useState("");
  const [waist, setWaist] = useState("");
  // The day of the measurement, counted back from today. The form used to
  // ask for a typed `datetime-local` string such as "2026-11-17T11:37".
  const [daysAgo, setDaysAgo] = useState<number>(0);

  const [weightError, setWeightError] = useState<string | null>(null);
  const [bodyFatError, setBodyFatError] = useState<string | null>(null);
  const [waistError, setWaistError] = useState<string | null>(null);

  const submit = useCallback(async () => {
    setWeightError(null);
    setBodyFatError(null);
    setWaistError(null);
    saver.reset();

    const parsedWeight = parseOptionalNumber(weight, {
      min: 20,
      max: 400,
    });

    if (parsedWeight === null || parsedWeight === "invalid") {
      setWeightError(t("body.invalidWeight"));
      return;
    }

    const parsedBodyFat = parseOptionalNumber(bodyFat, BODY_FAT_BOUNDS);
    if (parsedBodyFat === "invalid") {
      setBodyFatError(t("body.invalidBodyFat"));
      return;
    }

    const parsedWaist = parseOptionalNumber(waist, WAIST_BOUNDS);
    if (parsedWaist === "invalid") {
      setWaistError(t("body.invalidWaist"));
      return;
    }

    const moment = measurementMoment(new Date(), daysAgo);

    const stored = await saver.save({
      weightKg: parsedWeight,
      measuredAt: moment.toISOString(),
      ...(parsedBodyFat === null ? {} : { bodyFatPercent: parsedBodyFat }),
      ...(parsedWaist === null ? {} : { waistCm: parsedWaist }),
    });

    if (!stored) {
      return;
    }

    setWeight("");
    setBodyFat("");
    setWaist("");
    setDaysAgo(0);
    history.refresh();
  }, [bodyFat, daysAgo, history, saver, t, waist, weight]);

  /** The label of a day of the measurement, in the language of the user. */
  const dayLabel = (days: number): string => {
    if (days === 0) {
      return t("common.today");
    }

    if (days === 1) {
      return t("common.yesterday");
    }

    const date = measurementMoment(new Date(), days);
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    return shortDateLabel(locale, iso);
  };

  const rows = historyRows(history.measurements);
  const change = changeSinceLastLabel(locale, history.measurements);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: colors.canvas }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + FeatureSpacing.lg,
            paddingBottom: insets.bottom + FeatureSpacing.xxl,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          description={t("body.subtitle")}
          eyebrow={t("navigation.profile")}
          title={t("body.title")}
        />

        <Panel title={t("body.addMeasurement")}>
          <View style={styles.form}>
            <Field
              error={weightError}
              label={t("body.weightKg")}
              onChange={setWeight}
              testID="body-weight-input"
              value={weight}
            />

            <View style={styles.field}>
              <AivoText style={[styles.fieldLabel, { color: colors.ink }]}>
                {t("body.measuredAt")}
              </AivoText>

              <View
                accessibilityLabel={t("body.measuredAt")}
                accessibilityRole="radiogroup"
                style={styles.dayRow}
                testID="body-measured-at-input"
              >
                {MEASUREMENT_DAYS.map((days) => (
                  <Button
                    key={days}
                    label={dayLabel(days)}
                    onPress={() => setDaysAgo(days)}
                    size="sm"
                    testID={`body-measured-at-${days}`}
                    variant={daysAgo === days ? "primary" : "secondary"}
                  />
                ))}
              </View>
            </View>

            <Field
              error={bodyFatError}
              hint={t("body.optional")}
              label={t("body.bodyFat")}
              onChange={setBodyFat}
              testID="body-fat-input"
              value={bodyFat}
            />

            <Field
              error={waistError}
              hint={t("body.optional")}
              label={t("body.waist")}
              onChange={setWaist}
              testID="body-waist-input"
              value={waist}
            />

            {saver.errorMessage ? (
              <AivoText
                style={[styles.error, { color: colors.danger }]}
                testID="body-save-error"
              >
                {saver.errorMessage}
              </AivoText>
            ) : null}

            {saver.saved ? (
              <AivoText
                style={[styles.success, { color: colors.brand }]}
                testID="body-save-success"
              >
                {t("body.saved")}
              </AivoText>
            ) : null}

            <Button
              label={saver.isSaving ? t("body.saving") : t("body.save")}
              loading={saver.isSaving}
              onPress={() => void submit()}
              testID="body-save"
            />
          </View>
        </Panel>

        <Panel title={t("body.history")}>
          {history.loadState === "loading" ? (
            <AivoText style={{ color: colors.muted }}>
              {t("common.loading")}
            </AivoText>
          ) : null}

          {history.loadState === "error" ? (
            <ErrorState
              onRetry={history.refresh}
              retryLabel={t("common.tryAgain")}
              testID="body-history-error"
              title={history.errorMessage ?? t("body.loadFailed")}
            />
          ) : null}

          {history.loadState === "ready" && rows.length === 0 ? (
            <EmptyState
              description={t("body.emptyHint")}
              testID="body-empty"
              title={t("body.empty")}
            />
          ) : null}

          {history.loadState === "ready" && rows.length > 0 ? (
            <View style={styles.history}>
              {change ? (
                <AivoText
                  style={[styles.change, { color: colors.muted }]}
                  testID="body-change"
                >
                  {t("body.changeSinceLast")}: {change}
                </AivoText>
              ) : null}

              <MeasurementRow
                locale={locale}
                measurement={rows[0] as BodyMeasurement}
              />

              {rows.slice(1).map((measurement) => (
                <MeasurementRow
                  key={measurement.id}
                  locale={locale}
                  measurement={measurement}
                />
              ))}
            </View>
          ) : null}
        </Panel>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/**
 * One row of the history.
 */
function MeasurementRow({
  locale,
  measurement,
}: {
  locale: "vi" | "en";
  measurement: BodyMeasurement;
}) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View style={[styles.row, { borderTopColor: colors.line }]}>
      <AivoText style={[styles.rowWeight, { color: colors.ink }]}>
        {weightLabel(locale, measurement)}
      </AivoText>

      <AivoText style={[styles.rowDate, { color: colors.muted }]}>
        {measuredAtLabel(locale, measurement.measuredAt)}
      </AivoText>
    </View>
  );
}

/**
 * One field of the form.
 *
 * The label is always visible and the error is announced, so the form never
 * relies on the color alone to show a problem.
 */
function Field({
  error,
  hint,
  label,
  onChange,
  testID,
  value,
}: {
  error: string | null;
  hint?: string;
  label: string;
  onChange: (value: string) => void;
  testID: string;
  value: string;
}) {
  const { mode } = useThemeMode();
  const colors = paletteFor(mode);

  return (
    <View style={styles.field}>
      <AivoText style={[styles.fieldLabel, { color: colors.ink }]}>{label}</AivoText>

      <AivoInput
        accessibilityLabel={label}
        onChangeText={onChange}
        placeholderTextColor={colors.muted}
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: error ? colors.danger : colors.line,
            color: colors.ink,
          },
        ]}
        testID={testID}
        value={value}
      />

      {hint ? (
        <AivoText style={[styles.hint, { color: colors.muted }]}>{hint}</AivoText>
      ) : null}

      {error ? (
        <AivoText
          accessibilityLiveRegion="polite"
          style={[styles.error, { color: colors.danger }]}
          testID={`${testID}-error`}
        >
          {error}
        </AivoText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dayRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: FeatureSpacing.sm,
  },
  container: {
    flex: 1,
  },
  content: {
    gap: FeatureSpacing.lg,
    paddingHorizontal: FeatureSpacing.lg,
  },
  form: {
    gap: FeatureSpacing.md,
  },
  field: {
    gap: FeatureSpacing.xs,
  },
  fieldLabel: {
    ...Typography.caption,
  },
  input: {
    ...Typography.body,
    borderRadius: FeatureRadius.md,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: FeatureSpacing.lg,
    paddingVertical: FeatureSpacing.md,
  },
  hint: {
    ...Typography.caption,
  },
  error: {
    ...Typography.caption,
  },
  success: {
    ...Typography.caption,
  },
  change: {
    ...Typography.small,
  },
  history: {
    gap: FeatureSpacing.sm,
  },
  row: {
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: FeatureSpacing.md,
    paddingVertical: FeatureSpacing.md,
  },
  rowWeight: {
    ...Typography.body,
    fontWeight: "600",
  },
  rowDate: {
    ...Typography.small,
  },
});
