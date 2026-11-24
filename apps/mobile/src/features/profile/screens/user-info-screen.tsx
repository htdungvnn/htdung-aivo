import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { formatNumber } from "@aivo/i18n";
import { goalOptions } from "@aivo/onboarding-content";
import { USER_INFO_FIELDS, type UserInfoSectionId } from "@aivo/settings-content";
import { measurementField } from "@aivo/units";
import type { ProfileBodyResponse, ProfilePreferencesResponse } from "@aivo/types";

import { AivoText } from "@/components/aivo-text";
import { ErrorState } from "@/components/error-state";
import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";
import { Typography } from "@/constants/typography";
import { SettingsBackButton } from "@/features/settings/components/settings-back-button";
import { SettingsCard } from "@/features/settings/components/settings-card";
import { SettingsField } from "@/features/settings/components/settings-field";
import { SettingsHeader } from "@/features/settings/components/settings-header";
import { SettingsHighlightCard } from "@/features/settings/components/settings-highlight-card";
import { SettingsSectionLabel } from "@/features/settings/components/settings-section-label";
import { useLocale } from "@/features/settings/locale-provider";
import { useSettingsColors } from "@/features/settings/settings-theme";
import { MaxContentWidth } from "@/constants/theme";

import { useProfileBody } from "../hooks/use-profile-body";
import { useProfilePreferences } from "../hooks/use-profile-preferences";

/** The rows of the goal, in their own card. */
const GOAL_FIELDS: UserInfoSectionId[] = ["goal", "targetWeight"];

/** The rows of the body, in their own card. */
const BODY_FIELDS: UserInfoSectionId[] = [
  "age",
  "physiologicalProfile",
  "height",
  "weight",
];

/**
 * The page of the information of the user.
 *
 * The page shows everything AIVO knows about the body and the health of the
 * user: the goal, the target weight, the age, the physiological profile, the
 * height, the weight and the daily target they produce. Every row carries
 * an action, so the user can change any of them.
 *
 * The page never calculates a number: the body and the preferences come from
 * the server, and the target is the one the server computed. The row that
 * opens the editor never edits the value inline: the value is written on the
 * screen of its own, where the unit and the range of the field are right.
 *
 * The page belongs to the signed-in area: the data of the user never leaves
 * it.
 */
export function UserInfoScreen() {
  const { t } = useLocale();
  const body = useProfileBody();
  const preferences = useProfilePreferences();

  const title = t("userInfo.title");
  const description = t("userInfo.description");

  if (body.loadState === "error" || preferences.loadState === "error") {
    return (
      <UserInfoShell description={description} title={title}>
        <ErrorState
          onRetry={() => {
            body.refresh();
            preferences.refresh();
          }}
          retryLabel={t("common.tryAgain")}
          title={t("userInfo.loadFailed")}
        />
      </UserInfoShell>
    );
  }

  if (
    body.loadState === "loading" ||
    preferences.loadState === "loading" ||
    !body.body ||
    !preferences.preferences
  ) {
    return (
      <UserInfoShell description={description} title={title}>
        <LoadingLabel />
      </UserInfoShell>
    );
  }

  return (
    <UserInfoBody body={body.body} preferences={preferences.preferences} />
  );
}

/**
 * The rows of the page, once the data is there.
 */
function UserInfoBody({
  body,
  preferences,
}: {
  body: ProfileBodyResponse;
  preferences: ProfilePreferencesResponse;
}) {
  const { locale, t } = useLocale();
  const colors = useSettingsColors();
  const router = useRouter();

  const heightField = useMemo(
    () => measurementField("HEIGHT", body.units),
    [body.units],
  );
  const weightField = useMemo(
    () => measurementField("WEIGHT", body.units),
    [body.units],
  );

  const goals = goalOptions(locale);
  const goalLabel =
    goals.find((option) => option.value === preferences.primaryGoal)?.label ??
    t("userInfo.notSet");

  /**
   * The value of a row, in the unit of the user.
   *
   * The value is `null` when the user never answered it, so the row shows
   * that the value is missing instead of showing a zero.
   */
  const valueOf = (id: UserInfoSectionId): string | null => {
    switch (id) {
      case "goal":
        return preferences.primaryGoal === null ? null : goalLabel;
      case "targetWeight":
        return preferences.targetWeightKg === null
          ? null
          : `${formatNumber(
              locale,
              weightField.toDisplay(preferences.targetWeightKg),
            )} ${weightField.unit}`;
      case "age":
        return body.age === null ? null : String(body.age);
      case "physiologicalProfile":
        return body.physiologicalProfile === null
          ? null
          : body.physiologicalProfile === "FEMALE"
            ? t("settings.body.female")
            : t("settings.body.male");
      case "height":
        return body.heightCm === null
          ? null
          : `${formatNumber(
              locale,
              heightField.toDisplay(body.heightCm),
            )} ${heightField.unit}`;
      case "weight":
        return body.weightKg === null
          ? null
          : `${formatNumber(
              locale,
              weightField.toDisplay(body.weightKg),
            )} ${weightField.unit}`;
      case "target":
        // The target is computed by the server, so it is shown in its own
        // card and never in a row.
        return null;
    }
  };

  const rowOf = (id: UserInfoSectionId) => {
    const field = USER_INFO_FIELDS.find((entry) => entry.id === id);

    if (!field) {
      return null;
    }

    return (
      <InfoRow
        key={field.id}
        label={t(field.labelKey)}
        onPress={() => router.push(field.href as never)}
        testID={`user-info-${field.id}`}
        value={valueOf(field.id)}
      />
    );
  };

  return (
    <UserInfoShell
      description={t("userInfo.description")}
      title={t("userInfo.title")}
    >
      <View style={styles.section}>
        <SettingsSectionLabel>{t("userInfo.goal")}</SettingsSectionLabel>

        <SettingsCard>
          {GOAL_FIELDS.map(rowOf)}
        </SettingsCard>
      </View>

      <View style={styles.section}>
        <SettingsSectionLabel>{t("userInfo.body")}</SettingsSectionLabel>

        <SettingsCard>
          {BODY_FIELDS.map(rowOf)}
        </SettingsCard>
      </View>

      <View style={styles.section}>
        <SettingsSectionLabel>{t("userInfo.target")}</SettingsSectionLabel>

        <SettingsHighlightCard description={t("userInfo.notMedical")}>
          {body.nutrition
            ? t("settings.body.target", {
                calories: formatNumber(locale, body.nutrition.dailyCalories),
                protein: formatNumber(locale, body.nutrition.proteinGrams),
              })
            : t("userInfo.targetUnavailable")}
        </SettingsHighlightCard>
      </View>

      <AivoText style={[styles.hint, { color: colors.muted }]}>
        {t("userInfo.sensitive")}
      </AivoText>
    </UserInfoShell>
  );
}

/**
 * One row of the page.
 *
 * The row shows the value and carries the action that edits it. The value is
 * never edited in place: the row opens the screen of the field, where the
 * unit and the range of the field are the ones of the value.
 */
function InfoRow({
  label,
  value,
  onPress,
  testID,
}: {
  label: string;
  value: string | null;
  onPress: () => void;
  testID: string;
}) {
  const { t } = useLocale();
  const colors = useSettingsColors();

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        styles.rowBorder,
        { borderColor: colors.hairline },
        pressed ? styles.pressed : null,
      ]}
      testID={testID}
    >
      <View style={styles.rowText}>
        <AivoText style={[styles.rowLabel, { color: colors.muted }]}>
          {label}
        </AivoText>

        <AivoText
          style={[styles.rowValue, { color: colors.ink }]}
          testID={`${testID}-value`}
        >
          {value ?? t("userInfo.notSet")}
        </AivoText>
      </View>

      <View style={styles.rowAction}>
        <Ionicons color={colors.brand} name="create-outline" size={16} />
      </View>
    </Pressable>
  );
}

/**
 * The label of the loading state.
 */
function LoadingLabel() {
  const { t } = useLocale();
  const colors = useSettingsColors();

  return <AivoText style={{ color: colors.muted }}>{t("common.loading")}</AivoText>;
}

/**
 * The shell of the page.
 *
 * The page belongs to the signed-in area and opens with a back affordance,
 * because it is pushed on the stack of a destination.
 */
function UserInfoShell({
  children,
  description,
  title,
}: {
  children: React.ReactNode;
  description: string;
  title: string;
}) {
  const insets = useSafeAreaInsets();

  return (
    <SettingsField>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + FeatureSpacing.lg,
            paddingBottom: insets.bottom + FeatureSpacing.xl,
          },
        ]}
      >
        <SettingsBackButton testID="user-info-back" />

        <SettingsHeader description={description} title={title} />

        {children}
      </ScrollView>
    </SettingsField>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: FeatureSpacing.xl,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    paddingHorizontal: FeatureSpacing.lg,
  },
  section: {
    gap: FeatureSpacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: FeatureSpacing.md,
    minHeight: 68,
    paddingVertical: FeatureSpacing.md,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    ...Typography.caption,
  },
  rowValue: {
    ...Typography.body,
    fontWeight: "600",
  },
  rowAction: {
    width: 32,
    height: 32,
    borderRadius: FeatureRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  hint: {
    ...Typography.caption,
    textAlign: "center",
    paddingHorizontal: FeatureSpacing.lg,
  },
  pressed: {
    opacity: 0.6,
  },
});
