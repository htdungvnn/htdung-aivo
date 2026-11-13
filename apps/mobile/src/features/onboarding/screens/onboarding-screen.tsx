import { useCallback, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  ACTIVITY_OPTIONS,
  DAYS_OPTIONS,
  DURATION_OPTIONS,
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  FIELDSET_LABELS,
  FOOD_CONTEXT_OPTIONS,
  GOAL_OPTIONS,
  LOCATION_OPTIONS,
  NUTRITION_OPTIONS,
  PHYSIOLOGICAL_OPTIONS,
  PREFERENCE_OPTIONS,
  SLEEP_OPTIONS,
  STEP_CONTEXT,
  STEP_LEADS,
  STEP_TITLES,
  TRAINING_TIME_OPTIONS,
  UNIT_OPTIONS,
  nextStep,
  previousStep,
  reviewRows,
  toggleValue,
  type ChoiceOption,
} from "@aivo/onboarding-content";
import type {
  OnboardingProfile,
  OnboardingStep,
  PlanSummary,
} from "@aivo/types";
import { formatHeight, formatWeight } from "@aivo/units";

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
  OnboardingColors,
  OnboardingRadius,
  OnboardingSpacing,
} from "../theme";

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
  const {
    loadState,
    draft,
    step,
    errorMessage,
    isBusy,
    update,
    setStep,
    saveDraft,
    complete,
    dismiss,
  } = useOnboarding();

  const [plan, setPlan] = useState<PlanSummary | null>(null);

  const advance = useCallback(
    async (target: OnboardingStep) => {
      await saveDraft(draft, target);
    },
    [draft, saveDraft],
  );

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
    router.replace("/");
  }, [dismiss, draft, router, saveDraft, step]);

  if (loadState === "loading") {
    return (
      <View
        style={[styles.screen, styles.centered, { paddingTop: insets.top }]}
      >
        <Text style={styles.loadingText}>Loading your plan...</Text>
      </View>
    );
  }

  if (loadState === "error") {
    return (
      <View
        style={[styles.screen, styles.centered, { paddingTop: insets.top }]}
      >
        <OnboardingTitle>We couldn&apos;t load your answers</OnboardingTitle>
        <OnboardingLead>
          {errorMessage ?? "Something went wrong."}
        </OnboardingLead>
        <Pressable
          accessibilityRole="button"
          onPress={() => void leave()}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryButtonLabel}>Back to the app</Text>
        </Pressable>
      </View>
    );
  }

  const context = STEP_CONTEXT[step];

  if (plan) {
    return <PlanReady onContinue={() => router.replace("/")} plan={plan} />;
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
            accessibilityLabel="Go back"
            accessibilityRole="button"
            onPress={() => setStep(previousStep(step) as OnboardingStep)}
            style={({ pressed }) => [
              styles.skipButton,
              pressed && styles.pressed,
            ]}
            testID="onboarding-back"
          >
            <Text style={styles.skipLabel}>Back</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityLabel="Continue later"
            accessibilityRole="button"
            onPress={() => void leave()}
            style={({ pressed }) => [
              styles.skipButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.skipLabel}>Later</Text>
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
            <OnboardingTitle>{STEP_TITLES[step]}</OnboardingTitle>
            {STEP_LEADS[step] ? (
              <OnboardingLead>{STEP_LEADS[step]}</OnboardingLead>
            ) : null}
            {context ? <OnboardingContext>{context}</OnboardingContext> : null}

            <View style={styles.stepBody}>
              <StepView draft={draft} step={step} update={update} />
            </View>

            {errorMessage ? (
              <OnboardingError>{errorMessage}</OnboardingError>
            ) : null}

            {step === "REVIEW" ? (
              <Pressable
                accessibilityRole="button"
                disabled={isBusy}
                onPress={() => void buildPlan()}
                style={({ pressed }) => [
                  styles.primaryButton,
                  isBusy && styles.disabled,
                  pressed && styles.pressed,
                ]}
                testID="onboarding-build-plan"
              >
                <Text style={styles.primaryButtonLabel}>
                  {isBusy ? "Building your plan..." : "Build my plan"}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                disabled={isBusy}
                onPress={() => void advance(nextStep(step))}
                style={({ pressed }) => [
                  styles.primaryButton,
                  isBusy && styles.disabled,
                  pressed && styles.pressed,
                ]}
                testID="onboarding-continue"
              >
                <Text style={styles.primaryButtonLabel}>
                  {isBusy ? "Saving..." : "Continue"}
                </Text>
              </Pressable>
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

  return (
    <View
      style={[
        styles.welcome,
        { paddingTop: insets.top + OnboardingSpacing.xxl },
      ]}
    >
      <Text style={styles.welcomeTitle}>{STEP_TITLES.WELCOME}</Text>
      <Text style={styles.welcomeLead}>
        AIVO will ask about your goals, lifestyle, nutrition and training
        preferences. It takes about 3–5 minutes.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onStart}
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.pressed,
        ]}
        testID="onboarding-start"
      >
        <Text style={styles.primaryButtonLabel}>Let&apos;s get started</Text>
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
  switch (step) {
    case "PRIMARY_GOAL":
      return (
        <ChoiceList
          name="primaryGoal"
          onSelect={(value) => update({ primaryGoal: value })}
          options={GOAL_OPTIONS}
          selected={draft.primaryGoal}
        />
      );

    case "BASIC_PROFILE":
      return (
        <View style={styles.stack}>
          <ChoiceList
            name="units"
            onSelect={(value) => update({ units: value })}
            options={UNIT_OPTIONS}
            selected={draft.units ?? "METRIC"}
          />
          <NumberStepper
            label="Age"
            max={100}
            min={13}
            onChange={(value) => update({ age: value })}
            testID="onboarding-age"
            unit="years"
            value={draft.age ?? null}
          />
          <View style={styles.group}>
            <OnboardingFieldsetLabel>
              Which physiological profile should AIVO use for energy
              calculations?
            </OnboardingFieldsetLabel>
            <OnboardingHint>
              This is used for the energy estimate only.
            </OnboardingHint>
            <View style={styles.groupOptions}>
              {PHYSIOLOGICAL_OPTIONS.map((option) => (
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
            label="Height"
            max={250}
            min={100}
            onChange={(value) => update({ heightCm: value })}
            testID="onboarding-height"
            unit={draft.units === "IMPERIAL" ? "in" : "cm"}
            value={draft.heightCm ?? null}
          />
          <NumberStepper
            label="Current weight"
            max={300}
            min={30}
            onChange={(value) => update({ weightKg: value })}
            testID="onboarding-weight"
            unit={draft.units === "IMPERIAL" ? "lb" : "kg"}
            value={draft.weightKg ?? null}
          />
          <TargetWeight draft={draft} update={update} />
          {draft.heightCm ? (
            <Text style={styles.preview}>
              {formatHeight(draft.heightCm, draft.units ?? "METRIC")}
            </Text>
          ) : null}
          {draft.weightKg ? (
            <Text style={styles.preview}>
              {formatWeight(draft.weightKg, draft.units ?? "METRIC")}
            </Text>
          ) : null}
        </View>
      );

    case "ACTIVITY_LEVEL":
      return (
        <ChoiceList
          name="activityLevel"
          onSelect={(value) => update({ activityLevel: value })}
          options={ACTIVITY_OPTIONS}
          selected={draft.activityLevel}
        />
      );

    case "TRAINING_EXPERIENCE":
      return (
        <ChoiceList
          name="trainingExperience"
          onSelect={(value) => update({ trainingExperience: value })}
          options={EXPERIENCE_OPTIONS}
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
            options={LOCATION_OPTIONS}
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
            options={EQUIPMENT_OPTIONS}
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
            options={PREFERENCE_OPTIONS}
            selected={draft.workoutPreferences ?? []}
          />
        </View>
      );

    case "WORKOUT_FREQUENCY":
      return (
        <View style={styles.stack}>
          <View style={styles.group}>
            <OnboardingFieldsetLabel>
              How many days can you realistically train each week?
            </OnboardingFieldsetLabel>
            <OnboardingHint>
              Choose what fits your real schedule, not your perfect week.
            </OnboardingHint>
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
              How much time do you have for most workouts?
            </OnboardingFieldsetLabel>
            <View style={styles.chipRow}>
              {DURATION_OPTIONS.map((minutes) => (
                <ChoiceChip
                  key={minutes}
                  label={`${minutes} min`}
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
          <Text style={styles.introText}>
            Training is only part of your plan.
          </Text>
          <Text style={styles.introText}>
            Let&apos;s make nutrition work with your real life.
          </Text>
        </View>
      );

    case "NUTRITION_STYLE":
      return (
        <View style={styles.stack}>
          <ChoiceList
            name="nutritionStyle"
            onSelect={(value) => update({ nutritionStyle: value })}
            options={NUTRITION_OPTIONS}
            selected={draft.nutritionStyle}
          />
          <ChoiceList
            name="foodContext"
            onSelect={(value) => update({ foodContext: value })}
            options={FOOD_CONTEXT_OPTIONS}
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
            options={SLEEP_OPTIONS}
            selected={draft.sleepRange}
          />
          <ChoiceList
            name="preferredTrainingTime"
            onSelect={(value) => update({ preferredTrainingTime: value })}
            options={TRAINING_TIME_OPTIONS}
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
  const [isOpen, setIsOpen] = useState(draft.targetWeightKg !== undefined);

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
        <Text style={styles.dashedLabel}>Do you have a target weight?</Text>
        <Text style={styles.dashedAction}>Not sure yet</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.group}>
      <View style={styles.groupHeader}>
        <OnboardingFieldsetLabel>Target weight</OnboardingFieldsetLabel>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setIsOpen(false);
            update({ targetWeightKg: undefined });
          }}
        >
          <Text style={styles.dashedAction}>Not sure yet</Text>
        </Pressable>
      </View>
      <NumberStepper
        label="Target weight"
        max={300}
        min={30}
        onChange={(value) => update({ targetWeightKg: value })}
        testID="onboarding-target-weight"
        unit={draft.units === "IMPERIAL" ? "lb" : "kg"}
        value={draft.targetWeightKg ?? null}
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
  const [value, setValue] = useState("");

  return (
    <View style={styles.group}>
      <OnboardingFieldsetLabel>
        Anything AIVO should avoid?
      </OnboardingFieldsetLabel>
      <OnboardingHint>
        Always verify ingredients yourself when managing a serious food allergy.
      </OnboardingHint>
      <View style={styles.inputRow}>
        <TextInput
          accessibilityLabel="Food to avoid"
          onChangeText={setValue}
          placeholder="Peanuts, shellfish..."
          placeholderTextColor={OnboardingColors.muted}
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
          <Text style={styles.secondaryButtonLabel}>Add</Text>
        </Pressable>
      </View>
      {draft.dietaryRestrictions?.length ? (
        <View style={styles.chipRow}>
          {draft.dietaryRestrictions.map((restriction) => (
            <View key={restriction} style={styles.restrictionChip}>
              <Text style={styles.restrictionLabel}>{restriction}</Text>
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
  const rows = useMemo(() => reviewRows(draft), [draft]);

  return (
    <View style={styles.stack}>
      {rows.map((row) => (
        <View key={row.label} style={styles.reviewRow}>
          <Text style={styles.reviewLabel}>{row.label}</Text>
          <Text style={styles.reviewValue}>{row.value ?? "—"}</Text>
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
      <Text style={styles.eyebrow}>Your plan is ready.</Text>
      <OnboardingTitle>Here&apos;s what AIVO built for you.</OnboardingTitle>

      <View style={styles.stack}>
        <View style={styles.planCard}>
          <Text style={styles.planLabel}>This week</Text>
          <Text style={styles.planValue}>{plan.workoutsPerWeek} workouts</Text>
          <Text style={styles.planHint}>
            {plan.averageSessionMinutes} min average
          </Text>
        </View>
        <View style={[styles.planCard, styles.planCardLavender]}>
          <Text style={styles.planLabel}>Movement goal</Text>
          <Text style={styles.planValue}>
            {plan.dailySteps.toLocaleString("en-US")} steps
          </Text>
          <Text style={styles.planHint}>a day</Text>
        </View>
        {plan.nutrition ? (
          <View style={styles.planCard}>
            <Text style={styles.planLabel}>Nutrition target</Text>
            <Text style={styles.planValue}>
              {plan.nutrition.dailyCalories.toLocaleString("en-US")} kcal
            </Text>
            <Text style={styles.planHint}>
              {plan.nutrition.proteinGrams} g of protein a day
            </Text>
          </View>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onContinue}
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.pressed,
        ]}
        testID="onboarding-continue-home"
      >
        <Text style={styles.primaryButtonLabel}>See today&apos;s plan</Text>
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
  return (
    <View style={styles.group}>
      <OnboardingFieldsetLabel>
        {FIELDSET_LABELS[name] ?? name}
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: OnboardingColors.canvas,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: OnboardingSpacing.xl,
    gap: OnboardingSpacing.lg,
  },
  loadingText: {
    color: OnboardingColors.muted,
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
    color: OnboardingColors.muted,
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
  },
  welcomeTitle: {
    color: OnboardingColors.ink,
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -1,
    lineHeight: 40,
  },
  welcomeLead: {
    color: OnboardingColors.muted,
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
    color: OnboardingColors.ink,
    fontSize: 18,
    lineHeight: 28,
  },
  preview: {
    color: OnboardingColors.muted,
    fontSize: 14,
  },
  primaryButton: {
    minHeight: 56,
    borderRadius: OnboardingRadius.pill,
    backgroundColor: OnboardingColors.forest,
    alignItems: "center",
    justifyContent: "center",
    marginTop: OnboardingSpacing.xl,
    paddingHorizontal: OnboardingSpacing.xl,
  },
  primaryButtonLabel: {
    color: OnboardingColors.surface,
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryButton: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: OnboardingRadius.md,
    borderWidth: 1.5,
    borderColor: OnboardingColors.forest,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: OnboardingSpacing.lg,
  },
  secondaryButtonLabel: {
    color: OnboardingColors.forest,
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
    borderRadius: OnboardingRadius.md,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: OnboardingColors.line,
    backgroundColor: OnboardingColors.surface,
    justifyContent: "center",
    paddingHorizontal: OnboardingSpacing.lg,
  },
  dashedLabel: {
    color: OnboardingColors.muted,
    fontSize: 15,
    fontWeight: "600",
  },
  dashedAction: {
    color: OnboardingColors.forest,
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
    borderRadius: OnboardingRadius.md,
    borderWidth: 1.5,
    borderColor: OnboardingColors.line,
    backgroundColor: OnboardingColors.surface,
    color: OnboardingColors.ink,
    fontSize: 16,
    paddingHorizontal: OnboardingSpacing.lg,
  },
  restrictionChip: {
    borderRadius: OnboardingRadius.pill,
    backgroundColor: OnboardingColors.mist,
    paddingHorizontal: OnboardingSpacing.md,
    paddingVertical: OnboardingSpacing.xs + 2,
  },
  restrictionLabel: {
    color: OnboardingColors.forest,
    fontSize: 14,
    fontWeight: "600",
  },
  reviewRow: {
    borderRadius: OnboardingRadius.md,
    borderWidth: 1.5,
    borderColor: OnboardingColors.line,
    backgroundColor: OnboardingColors.surface,
    paddingHorizontal: OnboardingSpacing.lg,
    paddingVertical: OnboardingSpacing.lg,
  },
  reviewLabel: {
    color: OnboardingColors.muted,
    fontSize: 13,
    fontWeight: "700",
  },
  reviewValue: {
    color: OnboardingColors.ink,
    fontSize: 17,
    fontWeight: "700",
    marginTop: 2,
  },
  eyebrow: {
    color: OnboardingColors.forest,
    fontSize: 14,
    fontWeight: "700",
    opacity: 0.75,
  },
  planCard: {
    borderRadius: OnboardingRadius.lg,
    backgroundColor: OnboardingColors.mist,
    padding: OnboardingSpacing.xl,
  },
  planCardLavender: {
    backgroundColor: OnboardingColors.lavender,
  },
  planLabel: {
    color: OnboardingColors.forest,
    fontSize: 13,
    fontWeight: "700",
    opacity: 0.7,
  },
  planValue: {
    color: OnboardingColors.forest,
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.8,
    marginTop: OnboardingSpacing.xs,
  },
  planHint: {
    color: OnboardingColors.muted,
    fontSize: 14,
    marginTop: 2,
  },
});
