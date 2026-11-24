import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { formatNumber } from "@aivo/i18n";
import { measurementField } from "@aivo/units";
import type {
  ProfileBodyResponse,
  ProfilePhysiologicalProfile,
} from "@aivo/types";

import { AivoInput } from "@/components/aivo-input";
import { AivoText } from "@/components/aivo-text";
import { Button } from "@/components/button";
import { ErrorState } from "@/components/error-state";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { SettingsHighlightCard } from "@/features/settings/components/settings-highlight-card";
import { SettingsSectionLabel } from "@/features/settings/components/settings-section-label";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";

import type { ProfileBodyInput } from "../api";
import { useProfileBody } from "../hooks/use-profile-body";
import { ProfileScreenShell } from "../profile-shell";

const AGE_MIN = 13;
const AGE_MAX = 100;

/** A whole number typed by the user, or null when it is empty or not whole. */
function parseWhole(text: string): number | null {
  const trimmed = text.trim();

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  return Number(trimmed);
}

/**
 * The body details of the user: age, physiological profile, height, weight.
 *
 * The user reads and types in the unit of the profile. The form converts to
 * centimeters and kilograms with `measurementField` before it saves, and the
 * server recalculates the target: no number is computed here.
 */
export function BodyInfoScreen() {
  const { t } = useLocale();
  const colors = useSettingsColors();
  const { body, loadState, refresh, save, saveState } = useProfileBody();
  const title = t("settings.body.title");
  const description = t("settings.body.description");

  if (loadState === "error") {
    return (
      <ProfileScreenShell description={description} title={title}>
        <ErrorState
          onRetry={refresh}
          retryLabel={t("common.tryAgain")}
          title={t("settings.body.loadFailed")}
        />
      </ProfileScreenShell>
    );
  }

  if (loadState === "loading" || !body) {
    return (
      <ProfileScreenShell description={description} title={title}>
        <AivoText style={{ color: colors.muted }}>
          {t("common.loading")}
        </AivoText>
      </ProfileScreenShell>
    );
  }

  return <BodyForm body={body} save={save} saveState={saveState} />;
}

function BodyForm({
  body,
  save,
  saveState,
}: {
  body: ProfileBodyResponse;
  save: (input: ProfileBodyInput) => Promise<void>;
  saveState: "idle" | "saving" | "saved" | "error";
}) {
  const { locale, t } = useLocale();
  const colors = useSettingsColors();
  const system = body.units;
  const heightField = useMemo(
    () => measurementField("HEIGHT", system),
    [system],
  );
  const weightField = useMemo(
    () => measurementField("WEIGHT", system),
    [system],
  );

  const [age, setAge] = useState(body.age === null ? "" : String(body.age));
  const [profile, setProfile] = useState<ProfilePhysiologicalProfile | null>(
    body.physiologicalProfile,
  );
  const [height, setHeight] = useState(
    body.heightCm === null ? "" : String(heightField.toDisplay(body.heightCm)),
  );
  const [weight, setWeight] = useState(
    body.weightKg === null ? "" : String(weightField.toDisplay(body.weightKg)),
  );

  const ageValue = parseWhole(age);
  const heightValue = parseWhole(height);
  const weightValue = parseWhole(weight);

  const incomplete =
    ageValue === null ||
    profile === null ||
    heightValue === null ||
    weightValue === null;

  const invalid =
    !incomplete &&
    (ageValue < AGE_MIN ||
      ageValue > AGE_MAX ||
      heightValue < heightField.min ||
      heightValue > heightField.max ||
      weightValue < weightField.min ||
      weightValue > weightField.max);

  const saving = saveState === "saving";
  const canSave = !incomplete && !invalid && !saving;

  const submit = () => {
    if (!canSave) {
      return;
    }

    void save({
      age: ageValue,
      physiologicalProfile: profile,
      heightCm: heightField.fromDisplay(heightValue),
      weightKg: weightField.fromDisplay(weightValue),
    });
  };

  const title = t("settings.body.title");
  const description = t("settings.body.description");

  const choices: { value: ProfilePhysiologicalProfile; label: string }[] = [
    { value: "FEMALE", label: t("settings.body.female") },
    { value: "MALE", label: t("settings.body.male") },
  ];

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.surfaceLow,
      borderColor: colors.hairline,
      color: colors.ink,
    },
  ];

  return (
    <ProfileScreenShell description={description} keyboardAware title={title}>
      <View style={styles.section}>
        <SettingsSectionLabel>
          {t("settings.body.targetTitle")}
        </SettingsSectionLabel>

        <SettingsHighlightCard description={t("settings.body.notMedical")}>
          {body.nutrition
            ? t("settings.body.target", {
                calories: formatNumber(locale, body.nutrition.dailyCalories),
                protein: formatNumber(locale, body.nutrition.proteinGrams),
              })
            : t("settings.body.noTarget")}
        </SettingsHighlightCard>
      </View>

      <View style={styles.section}>
        <SettingsSectionLabel>{title}</SettingsSectionLabel>

        <SettingsCard>
          <View style={styles.field}>
            <AivoText style={{ color: colors.muted }}>
              {t("settings.body.age")}
            </AivoText>
            <AivoInput
              accessibilityLabel={t("settings.body.age")}
              inputMode="numeric"
              keyboardType="number-pad"
              maxLength={3}
              onChangeText={setAge}
              style={inputStyle}
              testID="body-age-input"
              value={age}
            />
          </View>

          <View style={styles.field}>
            <AivoText style={{ color: colors.muted }}>
              {t("settings.body.physiologicalProfile")}
            </AivoText>
            <View accessibilityRole="radiogroup" style={styles.options}>
              {choices.map((choice) => {
                const active = choice.value === profile;

                return (
                  <AivoText
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    key={choice.value}
                    onPress={() => setProfile(choice.value)}
                    style={[
                      styles.option,
                      {
                        backgroundColor: active ? colors.badge : colors.surfaceLow,
                        borderColor: active ? colors.brand : colors.hairline,
                        color: active ? colors.brand : colors.muted,
                      },
                    ]}
                    testID={`body-profile-${choice.value}`}
                  >
                    {choice.label}
                  </AivoText>
                );
              })}
            </View>
            <AivoText style={[styles.hint, { color: colors.muted }]}>
              {t("settings.body.physiologicalProfileHint")}
            </AivoText>
          </View>

          <View style={styles.field}>
            <AivoText style={{ color: colors.muted }}>
              {t("settings.body.height")} ({heightField.unit})
            </AivoText>
            <AivoInput
              accessibilityLabel={t("settings.body.height")}
              inputMode="numeric"
              keyboardType="number-pad"
              maxLength={3}
              onChangeText={setHeight}
              placeholder={String(heightField.typical)}
              style={inputStyle}
              testID="body-height-input"
              value={height}
            />
          </View>

          <View style={styles.field}>
            <AivoText style={{ color: colors.muted }}>
              {t("settings.body.weight")} ({weightField.unit})
            </AivoText>
            <AivoInput
              accessibilityLabel={t("settings.body.weight")}
              inputMode="numeric"
              keyboardType="number-pad"
              maxLength={3}
              onChangeText={setWeight}
              placeholder={String(weightField.typical)}
              style={inputStyle}
              testID="body-weight-input"
              value={weight}
            />
          </View>

          {incomplete ? (
            <AivoText
              style={[styles.hint, { color: colors.muted }]}
              testID="body-incomplete"
            >
              {t("settings.body.incomplete")}
            </AivoText>
          ) : null}

          {invalid ? (
            <AivoText
              accessibilityRole="alert"
              style={{ color: colors.danger }}
              testID="body-invalid"
            >
              {t("settings.body.invalid")}
            </AivoText>
          ) : null}

          <Button
            disabled={!canSave}
            label={saving ? t("settings.body.saving") : t("settings.body.save")}
            loading={saving}
            onPress={submit}
            testID="body-save"
          />
        </SettingsCard>
      </View>

      {saveState === "saved" ? (
        <AivoText
          accessibilityRole="alert"
          style={{ color: colors.brand }}
          testID="body-saved"
        >
          {body.hasPlan
            ? t("settings.body.saved")
            : t("settings.body.savedNoPlan")}
        </AivoText>
      ) : null}

      {saveState === "error" ? (
        <AivoText
          accessibilityRole="alert"
          style={{ color: colors.danger }}
          testID="body-error"
        >
          {t("settings.body.saveFailed")}
        </AivoText>
      ) : null}
    </ProfileScreenShell>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: FeatureSpacing.sm,
  },
  field: {
    gap: FeatureSpacing.sm,
    paddingVertical: FeatureSpacing.md,
  },
  input: {
    minHeight: 44,
    borderRadius: FeatureRadius.md,
    borderWidth: 1,
    paddingHorizontal: FeatureSpacing.lg,
    fontSize: 17,
  },
  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: FeatureSpacing.sm,
  },
  option: {
    minHeight: 44,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: FeatureRadius.pill,
    borderWidth: 1,
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
    overflow: "hidden",
  },
  hint: {
    ...Typography.small,
  },
});
