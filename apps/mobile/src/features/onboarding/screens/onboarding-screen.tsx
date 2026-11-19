import { useCallback, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { formatNumber } from "@aivo/i18n";
import {
  activityOptions,
  DAYS_OPTIONS,
  DURATION_OPTIONS,
  equipmentOptions,
  experienceOptions,
  fieldsetLabels,
  foodContextOptions,
  goalOptions,
  locationOptions,
  nutritionOptions,
  physiologicalOptions,
  preferenceOptions,
  sleepOptions,
  stepContext,
  stepLeads,
  stepTitles,
  trainingTimeOptions,
  unitOptions,
  continueTarget,
  isStepComplete,
  TYPICAL_ANSWERS,
  previousStep,
  reviewRows,
  toggleValue,
  missingAnswers,
  withShownDefaults,
  type ChoiceOption,
} from "@aivo/onboarding-content";
import type {
  OnboardingProfile,
  OnboardingStep,
  PlanSummary,
} from "@aivo/types";
import { formatHeight, formatWeight, measurementField } from "@aivo/units";

import { AivoInput } from "@/components/aivo-input";
import { AivoLogo } from "@/components/aivo-logo";
import { AivoText } from "@/components/aivo-text";
import { useLocale } from "@/features/settings/locale-provider";

import { useOnboarding } from "../hooks/use-onboarding";
import { ChoiceCard, ChoiceChip } from "../components/choice-card";
import { NumberStepper } from "../components/number-stepper";
import { OnboardingProgress } from "../components/onboarding-progress";
import {
  OnboardingContext,
  OnboardingError,
  OnboardingFieldsetLabel,
  OnboardingHint,
  OnboardingLead,
  OnboardingTitle,
} from "../components/typography";
import {
  MIN_TOUCH_TARGET,
  useOnboardingColors,
} from "../theme";
import {
  OnboardingRadius,
  OnboardingSpacing,
} from "../scale";

/**
 * The onboarding screen of the mobile app.
 *
 * One question per screen, a persistent Continue action and a visible progress
 * bar. The answers are written to the server on every step, so the flow can
 * be resumed after the app is closed.
 */
export function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { locale, t } = useLocale();
  const {
    loadState,
    draft,
    step,
    errorMessage,
    isBusy,
    fixingFromReview,
    update,
    setStep,
    goBack,
    saveDraft,
    complete,
    dismiss,
  } = useOnboarding();

  const [plan, setPlan] = useState<PlanSummary | null>(null);

  // The answers still missing before the plan, by the rule of the server.
  const missing = useMemo(
    () => (step === "REVIEW" ? missingAnswers(withShownDefaults(draft)) : []),
    [draft, step],
  );
  const firstMissing = missing[0];
  const hasMissing = firstMissing !== undefined;

  // The required answers of the step, by the rule shared with the Web app.
  const canContinue = isStepComplete(step, withShownDefaults(draft));

  const advance = useCallback(async () => {
    if (!canContinue) {
      return;
    }
    await saveDraft(draft, continueTarget({ step, fixingFromReview }, draft));
  }, [canContinue, draft, fixingFromReview, saveDraft, step]);

  const buildPlan = useCallback(async () => {
    const result = await complete();
    if (!result) {
      return;
    }
    setPlan(result);
  }, [complete]);

  const leave = useCallback(async () => {
    // The current answer is saved before the user leaves, so the flow can be
    // resumed exactly where it was.
    await saveDraft(draft, step);
    await dismiss();
    router.replace("/home");
  }, [dismiss, draft, router, saveDraft, step]);

  if (loadState === "loading") {
    return (
      <View
        style={[styles.screen, styles.centered, { paddingTop: insets.top }]}
      >
        <AivoText style={styles.loadingText}>{t("onboarding.loadingYourPlan")}</AivoText>
      </View>
    );
  }

  if (loadState === "error") {
    return (
      <View
        style={[styles.screen, styles.centered, { paddingTop: insets.top }]}
      >
        <OnboardingTitle>{t("onboarding.loadFailed")}</OnboardingTitle>
        <OnboardingLead>
          {errorMessage ?? t("common.somethingWentWrong")}
        </OnboardingLead>
        <Pressable
          accessibilityRole="button"
          onPress={() => void leave()}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
        >
          <AivoText style={styles.primaryButtonLabel}>
            {t("onboarding.backToTheApp")}
          </AivoText>
        </Pressable>
      </View>
    );
  }

  const context = stepContext(locale)[step];

  if (plan) {
    return <PlanReady onContinue={() => router.replace("/home")} plan={plan} />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.screen}
    >
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + OnboardingSpacing.md },
        ]}
      >
        {previousStep(step) ? (
          <Pressable
            accessibilityLabel={t("a11y.goBack")}
            accessibilityRole="button"
            onPress={goBack}
            style={({ pressed }) => [
              styles.skipButton,
              pressed && styles.pressed,
            ]}
            testID="onboarding-back"
          >
            <AivoText style={styles.skipLabel}>{t("common.back")}</AivoText>
          </Pressable>
        ) : (
          <Pressable
            accessibilityLabel={t("common.continueLater")}
            accessibilityRole="button"
            onPress={() => void leave()}
            style={({ pressed }) => [
              styles.skipButton,
              pressed && styles.pressed,
            ]}
          >
            <AivoText style={styles.skipLabel}>{t("common.later")}</AivoText>
          </Pressable>
        )}
        <View style={styles.progressBox}>
          <OnboardingProgress step={step} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + OnboardingSpacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {step === "WELCOME" ? (
          <Welcome onStart={() => setStep("PRIMARY_GOAL")} />
        ) : (
          <>
            <OnboardingTitle>{stepTitles(locale)[step]}</OnboardingTitle>
            {stepLeads(locale)[step] ? (
              <OnboardingLead>{stepLeads(locale)[step] as string}</OnboardingLead>
            ) : null}
            {context ? <OnboardingContext>{context}</OnboardingContext> : null}

            <View style={styles.stepBody}>
              <StepView draft={draft} step={step} update={update} />
            </View>

            {errorMessage ? (
              <OnboardingError>{errorMessage}</OnboardingError>
            ) : null}

            {/*
              The rule of the server, on the answers the screen shows: the
              shown units count as chosen, a skipped question does not. The
              review names what is missing and leads to it, instead of the
              server refusing the plan with an error that names nothing.
            */}
            {step === "REVIEW" && firstMissing ? (
              <View
                accessibilityLiveRegion="polite"
                style={styles.missing}
                testID="onboarding-missing"
              >
                <AivoText style={styles.missingTitle}>
                  {t("onboarding.missingTitle")}
                </AivoText>
                {[...new Set(missing.map((answer) => answer.step))].map(
                  (missingStep) => (
                    <AivoText key={missingStep} style={styles.missingItem}>
                      {`• ${stepTitles(locale)[missingStep]}`}
                    </AivoText>
                  ),
                )}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setStep(firstMissing.step)}
                  style={({ pressed }) => [
                    styles.missingButton,
                    pressed && styles.pressed,
                  ]}
                  testID="onboarding-answer-missing"
                >
                  <AivoText style={styles.missingButtonLabel}>
                    {t("onboarding.answerMissing")}
                  </AivoText>
                </Pressable>
              </View>
            ) : null}

            {step === "REVIEW" ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: isBusy || hasMissing }}
                disabled={isBusy || hasMissing}
                onPress={() => void buildPlan()}
                style={({ pressed }) => [
                  styles.primaryButton,
                  (isBusy || hasMissing) && styles.disabled,
                  pressed && styles.pressed,
                ]}
                testID="onboarding-build-plan"
              >
                <AivoText style={styles.primaryButtonLabel}>
                  {isBusy
                    ? t("onboarding.buildingYourPlan")
                    : t("onboarding.buildMyPlan")}
                </AivoText>
              </Pressable>
            ) : (
              <>
                {canContinue ? null : (
                  <AivoText
                    accessibilityLiveRegion="polite"
                    style={styles.incompleteHint}
                    testID="onboarding-step-incomplete"
                  >
                    {t("onboarding.stepIncomplete")}
                  </AivoText>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isBusy || !canContinue }}
                  disabled={isBusy || !canContinue}
                  onPress={() => void advance()}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    (isBusy || !canContinue) && styles.disabled,
                    pressed && styles.pressed,
                  ]}
                  testID="onboarding-continue"
                >
                  <AivoText style={styles.primaryButtonLabel}>
                    {isBusy ? t("common.saving") : t("common.continue")}
                  </AivoText>
                </Pressable>
              </>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/**
 * The welcome screen.
 */
function Welcome({ onStart }: { onStart: () => void }) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { locale, t } = useLocale();

  return (
    <View
      style={[
        styles.welcome,
        { paddingTop: insets.top + OnboardingSpacing.xxl },
      ]}
    >
      <AivoLogo withName testID="onboarding-logo" />
      <AivoText style={styles.welcomeTitle}>{stepTitles(locale).WELCOME}</AivoText>
      <AivoText style={styles.welcomeLead}>{t("onboarding.welcomeLead")}</AivoText>
      <Pressable
        accessibilityRole="button"
        onPress={onStart}
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.pressed,
        ]}
        testID="onboarding-start"
      >
        <AivoText style={styles.primaryButtonLabel}>
          {t("onboarding.letsGetStarted")}
        </AivoText>
      </Pressable>
    </View>
  );
}

/**
 * The question of the current step.
 */
function StepView({
  step,
  draft,
  update,
}: {
  step: OnboardingStep;
  draft: OnboardingProfile;
  update: (answers: Partial<OnboardingProfile>) => void;
}) {
  const styles = useStyles();
  const { locale, t } = useLocale();
  const heightField = measurementField("HEIGHT", draft.units ?? "METRIC");
  const weightField = measurementField("WEIGHT", draft.units ?? "METRIC");

  switch (step) {
    case "PRIMARY_GOAL":
      return (
        <ChoiceList
          name="primaryGoal"
          onSelect={(value) => update({ primaryGoal: value })}
          options={goalOptions(locale)}
          selected={draft.primaryGoal}
        />
      );

    case "BASIC_PROFILE":
      return (
        <View style={styles.stack}>
          <ChoiceList
            name="units"
            onSelect={(value) => update({ units: value })}
            options={unitOptions(locale)}
            selected={draft.units ?? "METRIC"}
          />
          <NumberStepper
            label={t("onboarding.age")}
            max={100}
            min={13}
            onChange={(value) => update({ age: value })}
            testID="onboarding-age"
            typical={TYPICAL_ANSWERS.age}
            unit={t("onboarding.years")}
            value={draft.age ?? null}
          />
          <View style={styles.group}>
            <OnboardingFieldsetLabel>
              {t("onboarding.physiologicalQuestion")}
            </OnboardingFieldsetLabel>
            <OnboardingHint>{t("onboarding.physiologicalHint")}</OnboardingHint>
            <View style={styles.groupOptions}>
              {physiologicalOptions(locale).map((option) => (
                <ChoiceCard
                  description={option.description}
                  key={option.value}
                  label={option.label}
                  onPress={() => update({ physiologicalProfile: option.value })}
                  selected={draft.physiologicalProfile === option.value}
                  testID={`onboarding-physiological-${option.value.toLowerCase()}`}
                />
              ))}
            </View>
          </View>
        </View>
      );

    case "BODY_PROFILE":
      return (
        <View style={styles.stack}>
          <NumberStepper
            label={t("onboarding.height")}
            max={heightField.max}
            min={heightField.min}
            onChange={(value) =>
              update({ heightCm: heightField.fromDisplay(value) })
            }
            testID="onboarding-height"
            typical={heightField.typical}
            unit={heightField.unit}
            value={draft.heightCm ? heightField.toDisplay(draft.heightCm) : null}
          />
          <NumberStepper
            label={t("onboarding.currentWeight")}
            max={weightField.max}
            min={weightField.min}
            onChange={(value) =>
              update({ weightKg: weightField.fromDisplay(value) })
            }
            testID="onboarding-weight"
            typical={weightField.typical}
            unit={weightField.unit}
            value={draft.weightKg ? weightField.toDisplay(draft.weightKg) : null}
          />
          <TargetWeight draft={draft} update={update} />
          {draft.heightCm ? (
            <AivoText style={styles.preview}>
              {formatHeight(draft.heightCm, draft.units ?? "METRIC")}
            </AivoText>
          ) : null}
          {draft.weightKg ? (
            <AivoText style={styles.preview}>
              {formatWeight(draft.weightKg, draft.units ?? "METRIC")}
            </AivoText>
          ) : null}
        </View>
      );

    case "ACTIVITY_LEVEL":
      return (
        <ChoiceList
          name="activityLevel"
          onSelect={(value) => update({ activityLevel: value })}
          options={activityOptions(locale)}
          selected={draft.activityLevel}
        />
      );

    case "TRAINING_EXPERIENCE":
      return (
        <ChoiceList
          name="trainingExperience"
          onSelect={(value) => update({ trainingExperience: value })}
          options={experienceOptions(locale)}
          selected={draft.trainingExperience}
        />
      );

    case "WORKOUT_LOCATION":
      return (
        <View style={styles.stack}>
          <MultiChoiceList
            name="workoutLocations"
            onToggle={(value) =>
              update({
                workoutLocations: toggleValue(
                  draft.workoutLocations ?? [],
                  value,
                ),
              })
            }
            options={locationOptions(locale)}
            selected={draft.workoutLocations ?? []}
          />
          <MultiChoiceList
            name="availableEquipment"
            onToggle={(value) =>
              update({
                availableEquipment: toggleValue(
                  draft.availableEquipment ?? [],
                  value,
                ),
              })
            }
            options={equipmentOptions(locale)}
            selected={draft.availableEquipment ?? []}
          />
          <MultiChoiceList
            name="workoutPreferences"
            onToggle={(value) =>
              update({
                workoutPreferences: toggleValue(
                  draft.workoutPreferences ?? [],
                  value,
                ),
              })
            }
            options={preferenceOptions(locale)}
            selected={draft.workoutPreferences ?? []}
          />
        </View>
      );

    case "WORKOUT_FREQUENCY":
      return (
        <View style={styles.stack}>
          <View style={styles.group}>
            <OnboardingFieldsetLabel>
              {t("onboarding.trainingDaysQuestion")}
            </OnboardingFieldsetLabel>
            <OnboardingHint>{t("onboarding.trainingDaysHint")}</OnboardingHint>
            <View style={styles.chipRow}>
              {DAYS_OPTIONS.map((days) => (
                <ChoiceChip
                  key={days}
                  label={String(days)}
                  onPress={() => update({ workoutDaysPerWeek: days })}
                  selected={draft.workoutDaysPerWeek === days}
                  testID={`onboarding-days-${days}`}
                />
              ))}
            </View>
          </View>

          <View style={styles.group}>
            <OnboardingFieldsetLabel>
              {t("onboarding.sessionTimeQuestion")}
            </OnboardingFieldsetLabel>
            <View style={styles.chipRow}>
              {DURATION_OPTIONS.map((minutes) => (
                <ChoiceChip
                  key={minutes}
                  label={t("onboarding.minutesShortLabel", { minutes })}
                  onPress={() => update({ workoutDurationMinutes: minutes })}
                  selected={draft.workoutDurationMinutes === minutes}
                  testID={`onboarding-duration-${minutes}`}
                />
              ))}
            </View>
          </View>
        </View>
      );

    case "NUTRITION_INTRO":
      return (
        <View style={styles.stack}>
          <AivoText style={styles.introText}>
            {t("onboarding.nutritionIntroFirst")}
          </AivoText>
          <AivoText style={styles.introText}>
            {t("onboarding.nutritionIntroSecond")}
          </AivoText>
        </View>
      );

    case "NUTRITION_STYLE":
      return (
        <View style={styles.stack}>
          <ChoiceList
            name="nutritionStyle"
            onSelect={(value) => update({ nutritionStyle: value })}
            options={nutritionOptions(locale)}
            selected={draft.nutritionStyle}
          />
          <ChoiceList
            name="foodContext"
            onSelect={(value) => update({ foodContext: value })}
            options={foodContextOptions(locale)}
            selected={draft.foodContext}
          />
          <RestrictionInput draft={draft} update={update} />
        </View>
      );

    case "LIFESTYLE":
      return (
        <View style={styles.stack}>
          <ChoiceList
            name="sleepRange"
            onSelect={(value) => update({ sleepRange: value })}
            options={sleepOptions(locale)}
            selected={draft.sleepRange}
          />
          <ChoiceList
            name="preferredTrainingTime"
            onSelect={(value) => update({ preferredTrainingTime: value })}
            options={trainingTimeOptions(locale)}
            selected={draft.preferredTrainingTime}
          />
        </View>
      );

    case "REVIEW":
      return <Review draft={draft} />;

    default:
      return null;
  }
}

/**
 * The optional target weight.
 *
 * The user is never forced to invent a target.
 */
function TargetWeight({
  draft,
  update,
}: {
  draft: OnboardingProfile;
  update: (answers: Partial<OnboardingProfile>) => void;
}) {
  const styles = useStyles();
  const { t } = useLocale();
  const [isOpen, setIsOpen] = useState(draft.targetWeightKg !== undefined);
  const field = measurementField("WEIGHT", draft.units ?? "METRIC");

  if (!isOpen) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => setIsOpen(true)}
        style={({ pressed }) => [
          styles.dashedButton,
          pressed && styles.pressed,
        ]}
        testID="onboarding-target-weight-toggle"
      >
        <AivoText style={styles.dashedLabel}>
          {t("onboarding.targetWeightQuestion")}
        </AivoText>
        <AivoText style={styles.dashedAction}>{t("onboarding.notSureYet")}</AivoText>
      </Pressable>
    );
  }

  return (
    <View style={styles.group}>
      <View style={styles.groupHeader}>
        <OnboardingFieldsetLabel>
          {t("onboarding.targetWeight")}
        </OnboardingFieldsetLabel>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setIsOpen(false);
            update({ targetWeightKg: undefined });
          }}
        >
          <AivoText style={styles.dashedAction}>{t("onboarding.notSureYet")}</AivoText>
        </Pressable>
      </View>
      <NumberStepper
        label={t("onboarding.targetWeight")}
        max={field.max}
        min={field.min}
        onChange={(value) =>
          update({ targetWeightKg: field.fromDisplay(value) })
        }
        testID="onboarding-target-weight"
        typical={field.typical}
        unit={field.unit}
        value={
          draft.targetWeightKg ? field.toDisplay(draft.targetWeightKg) : null
        }
      />
    </View>
  );
}

/**
 * The dietary restrictions.
 */
function RestrictionInput({
  draft,
  update,
}: {
  draft: OnboardingProfile;
  update: (answers: Partial<OnboardingProfile>) => void;
}) {
  const styles = useStyles();
  const { t } = useLocale();
  const [value, setValue] = useState("");

  return (
    <View style={styles.group}>
      <OnboardingFieldsetLabel>
        {t("onboarding.restrictionsLegend")}
      </OnboardingFieldsetLabel>
      <OnboardingHint>{t("onboarding.restrictionsHint")}</OnboardingHint>
      <View style={styles.inputRow}>
        <AivoInput
          accessibilityLabel={t("onboarding.foodToAvoid")}
          onChangeText={setValue}
          placeholder={t("onboarding.foodToAvoidPlaceholder")}
          placeholderTextColor={styles.inputPlaceholder.color}
          style={styles.textInput}
          testID="onboarding-restriction-input"
          value={value}
        />
        <Pressable
          accessibilityRole="button"
          disabled={value.trim().length === 0}
          onPress={() => {
            update({
              dietaryRestrictions: [
                ...(draft.dietaryRestrictions ?? []),
                value.trim(),
              ],
            });
            setValue("");
          }}
          style={({ pressed }) => [
            styles.secondaryButton,
            value.trim().length === 0 && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <AivoText style={styles.secondaryButtonLabel}>{t("common.add")}</AivoText>
        </Pressable>
      </View>
      {draft.dietaryRestrictions?.length ? (
        <View style={styles.chipRow}>
          {draft.dietaryRestrictions.map((restriction) => (
            <View key={restriction} style={styles.restrictionChip}>
              <AivoText style={styles.restrictionLabel}>{restriction}</AivoText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * The review of the answers before the plan is built.
 */
function Review({ draft }: { draft: OnboardingProfile }) {
  const styles = useStyles();
  const { locale } = useLocale();
  const rows = useMemo(() => reviewRows(draft, locale), [draft, locale]);

  return (
    <View style={styles.stack}>
      {rows.map((row) => (
        <View key={row.label} style={styles.reviewRow}>
          <AivoText style={styles.reviewLabel}>{row.label}</AivoText>
          <AivoText style={styles.reviewValue}>{row.value ?? "—"}</AivoText>
        </View>
      ))}
    </View>
  );
}

/**
 * The screen that shows the generated plan.
 */
function PlanReady({
  plan,
  onContinue,
}: {
  plan: PlanSummary;
  onContinue: () => void;
}) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { locale, t } = useLocale();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + OnboardingSpacing.xxl,
          paddingBottom: insets.bottom + OnboardingSpacing.xxl,
        },
      ]}
    >
      <AivoText style={styles.eyebrow}>{t("onboarding.planIsReady")}</AivoText>
      <OnboardingTitle>{t("onboarding.hereIsWhatAivoBuilt")}</OnboardingTitle>

      <View style={styles.stack}>
        <View style={styles.planCard}>
          <AivoText style={styles.planLabel}>{t("onboarding.thisWeek")}</AivoText>
          <AivoText style={styles.planValue}>
            {formatNumber(locale, plan.workoutsPerWeek)}{" "}
            {t("onboarding.workouts")}
          </AivoText>
          <AivoText style={styles.planHint}>
            {t("onboarding.minAverage", {
              minutes: formatNumber(locale, plan.averageSessionMinutes),
            })}
          </AivoText>
        </View>
        <View style={[styles.planCard, styles.planCardLavender]}>
          <AivoText style={styles.planLabel}>{t("onboarding.movementGoal")}</AivoText>
          <AivoText style={styles.planValue}>
            {formatNumber(locale, plan.dailySteps)} {t("onboarding.steps")}
          </AivoText>
          <AivoText style={styles.planHint}>{t("onboarding.aDay")}</AivoText>
        </View>
        {plan.nutrition ? (
          <View style={styles.planCard}>
            <AivoText style={styles.planLabel}>
              {t("onboarding.nutritionTarget")}
            </AivoText>
            <AivoText style={styles.planValue}>
              {formatNumber(locale, plan.nutrition.dailyCalories)} kcal
            </AivoText>
            <AivoText style={styles.planHint}>
              {t("onboarding.proteinPerDay", {
                grams: formatNumber(locale, plan.nutrition.proteinGrams),
              })}
            </AivoText>
          </View>
        ) : null}
      </View>

      <AivoText style={styles.trialLine} testID="onboarding-trial-started">
        {t("onboarding.trialStarted")}
      </AivoText>

      <Pressable
        accessibilityRole="button"
        onPress={onContinue}
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.pressed,
        ]}
        testID="onboarding-continue-home"
      >
        <AivoText style={styles.primaryButtonLabel}>
          {t("onboarding.seeTodaysPlan")}
        </AivoText>
      </Pressable>
    </ScrollView>
  );
}

/**
 * A list of single choice options.
 */
function ChoiceList<T extends string>({
  name,
  options,
  selected,
  onSelect,
}: {
  name: string;
  options: ChoiceOption<T>[];
  selected: T | undefined;
  onSelect: (value: T) => void;
}) {
  const styles = useStyles();

  return (
    <View style={styles.groupOptions}>
      {options.map((option) => (
        <ChoiceCard
          description={option.description}
          key={option.value}
          label={option.label}
          onPress={() => onSelect(option.value)}
          selected={selected === option.value}
          testID={`onboarding-${name}-${option.value.toLowerCase()}`}
        />
      ))}
    </View>
  );
}

/**
 * A list of options where several can be selected.
 */
function MultiChoiceList<T extends string>({
  name,
  options,
  selected,
  onToggle,
}: {
  name: string;
  options: ChoiceOption<T>[];
  selected: T[];
  onToggle: (value: T) => void;
}) {
  const styles = useStyles();
  const { locale } = useLocale();

  return (
    <View style={styles.group}>
      <OnboardingFieldsetLabel>
        {fieldsetLabels(locale)[name] ?? name}
      </OnboardingFieldsetLabel>
      <View style={styles.chipRow}>
        {options.map((option) => (
          <ChoiceChip
            key={option.value}
            label={option.label}
            onPress={() => onToggle(option.value)}
            selected={selected.includes(option.value)}
            testID={`onboarding-${name}-${option.value.toLowerCase()}`}
          />
        ))}
      </View>
    </View>
  );
}

/**
 * The styles of the onboarding screen.
 *
 * The colors follow the theme of the app, so the stylesheet is rebuilt when
 * the visitor switches between the dark and the light theme.
 */
function useStyles() {
  const colors = useOnboardingColors();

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
          paddingHorizontal: OnboardingSpacing.xl,
          gap: OnboardingSpacing.lg,
        },
        loadingText: {
          color: colors.muted,
          fontSize: 16,
        },
        header: {
          flexDirection: "row",
          alignItems: "center",
          gap: OnboardingSpacing.lg,
          paddingHorizontal: OnboardingSpacing.xl,
          paddingBottom: OnboardingSpacing.md,
        },
        skipButton: {
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          paddingRight: OnboardingSpacing.sm,
        },
        skipLabel: {
          color: colors.muted,
          fontSize: 15,
          fontWeight: "600",
        },
        progressBox: {
          flex: 1,
        },
        content: {
          paddingHorizontal: OnboardingSpacing.xl,
          paddingTop: OnboardingSpacing.sm,
        },
        welcome: {
          flex: 1,
          paddingHorizontal: OnboardingSpacing.xl,
          paddingBottom: OnboardingSpacing.xxl,
          justifyContent: "center",
          gap: OnboardingSpacing.md,
        },
        welcomeTitle: {
          color: colors.ink,
          fontSize: 34,
          fontWeight: "800",
          letterSpacing: -1,
          lineHeight: 40,
        },
        welcomeLead: {
          color: colors.muted,
          fontSize: 17,
          lineHeight: 27,
          marginTop: OnboardingSpacing.lg,
        },
        stepBody: {
          marginTop: OnboardingSpacing.xl,
        },
        stack: {
          gap: OnboardingSpacing.lg,
        },
        group: {
          gap: OnboardingSpacing.sm,
        },
        groupHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },
        groupOptions: {
          gap: OnboardingSpacing.sm,
        },
        chipRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: OnboardingSpacing.sm,
        },
        introText: {
          color: colors.ink,
          fontSize: 18,
          lineHeight: 28,
        },
        incompleteHint: {
          color: colors.muted,
          fontSize: 14,
          lineHeight: 20,
          marginTop: OnboardingSpacing.lg,
        },
        trialLine: {
          color: colors.brand,
          fontSize: 15,
          fontWeight: "600",
          lineHeight: 22,
          marginTop: OnboardingSpacing.lg,
        },
        preview: {
          color: colors.muted,
          fontSize: 14,
        },
        primaryButton: {
          minHeight: 56,
          borderRadius: OnboardingRadius.pill,
          backgroundColor: colors.brandSurface,
          alignItems: "center",
          justifyContent: "center",
          marginTop: OnboardingSpacing.xl,
          paddingHorizontal: OnboardingSpacing.xl,
        },
        primaryButtonLabel: {
          color: colors.surface,
          fontSize: 16,
          fontWeight: "700",
        },
        missing: {
          marginTop: OnboardingSpacing.lg,
          padding: OnboardingSpacing.lg,
          borderRadius: OnboardingRadius.lg,
          borderWidth: 1,
          borderColor: colors.danger,
          backgroundColor: colors.surface,
          gap: OnboardingSpacing.xs,
        },
        missingTitle: {
          color: colors.ink,
          fontSize: 15,
          fontWeight: "700",
        },
        missingItem: {
          color: colors.muted,
          fontSize: 14,
          lineHeight: 20,
        },
        missingButton: {
          minHeight: MIN_TOUCH_TARGET,
          marginTop: OnboardingSpacing.sm,
          alignSelf: "flex-start",
          justifyContent: "center",
          paddingHorizontal: OnboardingSpacing.lg,
          borderRadius: OnboardingRadius.pill,
          borderWidth: 1.5,
          borderColor: colors.line,
        },
        missingButtonLabel: {
          color: colors.brand,
          fontSize: 15,
          fontWeight: "700",
        },
        secondaryButton: {
          minHeight: MIN_TOUCH_TARGET,
          borderRadius: OnboardingRadius.lg,
          borderWidth: 1.5,
          borderColor: colors.brand,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: OnboardingSpacing.lg,
        },
        secondaryButtonLabel: {
          color: colors.brand,
          fontSize: 15,
          fontWeight: "700",
        },
        disabled: {
          opacity: 0.5,
        },
        pressed: {
          opacity: 0.75,
        },
        dashedButton: {
          minHeight: MIN_TOUCH_TARGET + 8,
          borderRadius: OnboardingRadius.lg,
          borderWidth: 1.5,
          borderStyle: "dashed",
          borderColor: colors.line,
          backgroundColor: colors.surface,
          justifyContent: "center",
          paddingHorizontal: OnboardingSpacing.lg,
        },
        dashedLabel: {
          color: colors.muted,
          fontSize: 15,
          fontWeight: "600",
        },
        dashedAction: {
          color: colors.brand,
          fontSize: 15,
          fontWeight: "700",
        },
        inputRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: OnboardingSpacing.sm,
        },
        textInput: {
          flex: 1,
          minHeight: MIN_TOUCH_TARGET,
          borderRadius: OnboardingRadius.lg,
          borderWidth: 1.5,
          borderColor: colors.line,
          backgroundColor: colors.surface,
          color: colors.ink,
          fontSize: 16,
          paddingHorizontal: OnboardingSpacing.lg,
        },
        inputPlaceholder: {
          color: colors.muted,
        },
        restrictionChip: {
          borderRadius: OnboardingRadius.pill,
          backgroundColor: colors.mist,
          paddingHorizontal: OnboardingSpacing.md,
          paddingVertical: OnboardingSpacing.xs + 2,
        },
        restrictionLabel: {
          color: colors.brand,
          fontSize: 14,
          fontWeight: "600",
        },
        reviewRow: {
          borderRadius: OnboardingRadius.lg,
          borderWidth: 1.5,
          borderColor: colors.line,
          backgroundColor: colors.surface,
          paddingHorizontal: OnboardingSpacing.lg,
          paddingVertical: OnboardingSpacing.lg,
        },
        reviewLabel: {
          color: colors.muted,
          fontSize: 14,
          fontWeight: "700",
        },
        reviewValue: {
          color: colors.ink,
          fontSize: 17,
          fontWeight: "700",
          marginTop: 2,
        },
        eyebrow: {
          color: colors.brand,
          fontSize: 14,
          fontWeight: "700",
          opacity: 0.75,
        },
        planCard: {
          borderRadius: OnboardingRadius.xl,
          backgroundColor: colors.mist,
          padding: OnboardingSpacing.xl,
        },
        planCardLavender: {
          backgroundColor: colors.lavender,
        },
        planLabel: {
          color: colors.brand,
          fontSize: 14,
          fontWeight: "700",
          opacity: 0.7,
        },
        planValue: {
          color: colors.brand,
          fontSize: 30,
          fontWeight: "800",
          letterSpacing: -0.8,
          marginTop: OnboardingSpacing.xs,
        },
        planHint: {
          color: colors.muted,
          fontSize: 14,
          marginTop: 2,
        },
      }),
    [colors],
  );
}
