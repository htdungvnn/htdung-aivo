"use client";

import type { OnboardingProfile, OnboardingStep } from "@aivo/types";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  formatHeight,
  formatWeight,
  measurementField,
  parseHeightInput,
  parseWeightInput,
} from "@aivo/units";
import { formatNumber } from "@aivo/i18n";

import {
  activityOptions,
  backTo,
  continueTarget,
  DAYS_OPTIONS,
  DURATION_OPTIONS,
  equipmentOptions,
  experienceOptions,
  fieldsetLabels,
  foodContextOptions,
  goalOptions,
  INITIAL_ONBOARDING_FLOW_STATE,
  isStepComplete,
  locationOptions,
  mergeAnswers,
  missingAnswers,
  nutritionOptions,
  onboardingFlowReducer,
  physiologicalOptions,
  preferenceOptions,
  previousStep,
  reviewRows,
  sleepOptions,
  stepContext,
  stepLeads,
  stepNumber,
  stepTitles,
  toggleValue,
  trainingTimeOptions,
  TOTAL_STEPS,
  TYPICAL_ANSWERS,
  unitOptions,
  withShownDefaults,
  type ChoiceOption,
} from "@aivo/onboarding-content";

import {
  ApiError,
  completeOnboarding,
  dismissOnboarding,
  getOnboardingState,
  saveOnboardingDraft,
} from "./api";
import { redeemStoredReferral } from "@/src/features/billing/redeem-stored-referral";
import { ChoiceCard } from "./components/choice-card";
import { NumberStepper } from "./components/number-stepper";
import { OnboardingProgress } from "./components/onboarding-progress";
import { OnboardingShell } from "./components/onboarding-shell";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

/**
 * The onboarding screen.
 *
 * The screen owns the answers of the current session and writes them to the
 * server as the user advances. The server stays authoritative: the state is
 * loaded from the API on mount, never from local storage.
 *
 * The transitions of the flow live in `@aivo/onboarding-content`, so the Web
 * app and the Mobile app cannot drift apart. Only the transport differs:
 * this screen calls the API with the cookie of the session.
 */
export function OnboardingFlow() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [flow, dispatch] = useReducer(
    onboardingFlowReducer,
    INITIAL_ONBOARDING_FLOW_STATE,
  );
  const { loadState, profile, draft, step, isBusy, fixingFromReview } = flow;
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlanReady, setIsPlanReady] = useState(false);
  const [plan, setPlan] = useState<{
    workoutsPerWeek: number;
    averageSessionMinutes: number;
    dailySteps: number;
    nutrition: { dailyCalories: number; proteinGrams: number } | null;
  } | null>(null);

  const loadStateRef = useRef(false);

  useEffect(() => {
    if (loadStateRef.current) {
      return;
    }
    loadStateRef.current = true;

    let active = true;

    void getOnboardingState()
      .then((state) => {
        if (!active) {
          return;
        }
        if (state.status === "COMPLETED") {
          router.replace("/home");
          return;
        }
        dispatch({
          type: "loaded",
          profile: state.profile,
          step: state.currentStep === "WELCOME" ? "WELCOME" : state.currentStep,
        });
      })
      .catch((caught) => {
        if (!active) {
          return;
        }
        if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
          router.replace("/login");
          return;
        }
        setErrorMessage(failureMessage(caught, "common.somethingWentWrong"));
        dispatch({ type: "failed" });
      });

    return () => {
      active = false;
    };
  }, [router, failureMessage]);

  /**
   * Persist the answers and move to the next step.
   */
  const advance = useCallback(
    async (answers: OnboardingProfile, target: OnboardingStep) => {
      dispatch({ type: "busy" });
      setErrorMessage(null);
      try {
        // The answers the screen shows as chosen (the metric units) are saved
        // with the others, so the server receives what the user saw.
        const merged = withShownDefaults(mergeAnswers(profile, answers));
        const state = await saveOnboardingDraft(merged, target);
        dispatch({
          type: "saved",
          profile: state.profile,
          step: target,
        });
      } catch (caught) {
        setErrorMessage(failureMessage(caught, "onboarding.couldNotSave"));
        dispatch({ type: "settled" });
      }
    },
    [profile, failureMessage],
  );

  const goBack = useCallback(() => {
    const previous = backTo(step);
    if (previous) {
      dispatch({ type: "step", step: previous });
    }
  }, [step]);

  const update = useCallback((answers: Partial<OnboardingProfile>) => {
    dispatch({ type: "updated", answers });
  }, []);

  const buildPlan = useCallback(async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    try {
      // A profile saved before the fix may lack the units the screen showed
      // as chosen: they are saved first, so the server can build the plan
      // instead of answering ONBOARDING_INCOMPLETE.
      if (profile.units === undefined) {
        const saved = await saveOnboardingDraft(withShownDefaults(profile), "REVIEW");
        dispatch({ type: "saved", profile: saved.profile, step: "REVIEW" });
      }
      const result = await completeOnboarding();
      // The trial starts with the onboarding, so the invite code the user
      // arrived with can be redeemed now. A refused code never blocks the
      // plan: it is forgotten either way.
      await redeemStoredReferral();
      setPlan({
        workoutsPerWeek: result.plan.workoutsPerWeek,
        averageSessionMinutes: result.plan.averageSessionMinutes,
        dailySteps: result.plan.dailySteps,
        nutrition: result.plan.nutrition
          ? {
              dailyCalories: result.plan.nutrition.dailyCalories,
              proteinGrams: result.plan.nutrition.proteinGrams,
            }
          : null,
      });
      setIsPlanReady(true);
    } catch (caught) {
      setErrorMessage(failureMessage(caught, "onboarding.couldNotFinish"));
    } finally {
      setIsGenerating(false);
    }
  }, [failureMessage, profile]);

  const skip = useCallback(() => {
    void dismissOnboarding()
      .then(() => router.replace("/home"))
      .catch(() => router.replace("/home"));
  }, [router]);

  if (loadState === "loading") {
    return (
      <OnboardingShell>
        <p className="text-sm text-muted">{t("onboarding.loadingYourPlan")}</p>
      </OnboardingShell>
    );
  }

  if (loadState === "error") {
    return (
      <OnboardingShell>
        <h1 className="text-2xl font-bold text-ink">
          {t("onboarding.loadFailed")}
        </h1>
        {errorMessage !== t("onboarding.loadFailed") ? (
          <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
            {errorMessage}
          </p>
        ) : null}
        <button
          className="mt-8 rounded-full bg-brand-surface px-7 py-4 text-base font-semibold text-white transition-colors hover:bg-brand-hover"
          onClick={() => window.location.reload()}
          type="button"
        >
          {t("common.tryAgain")}
        </button>
      </OnboardingShell>
    );
  }

  if (isPlanReady && plan) {
    return <PlanReady plan={plan} onContinue={() => router.replace("/home")} />;
  }

  return (
    <OnboardingShell context={<StepContext step={step} />} onSkip={skip}>
      <OnboardingProgress step={step} />

      <div className="mt-8">
        {step === "WELCOME" ? (
          <Welcome
            onStart={() => dispatch({ type: "step", step: "PRIMARY_GOAL" })}
          />
        ) : (
          <StepView
            draft={draft}
            errorMessage={errorMessage}
            fixingFromReview={fixingFromReview}
            isGenerating={isGenerating}
            isSaving={isBusy}
            onBack={goBack}
            onBuildPlan={buildPlan}
            onGoTo={(target) => dispatch({ type: "step", step: target })}
            onSubmit={advance}
            onUpdate={update}
            step={step}
          />
        )}
      </div>
    </OnboardingShell>
  );
}

/**
 * The welcome screen.
 */
function Welcome({ onStart }: { onStart: () => void }) {
  const { t } = useLocale();

  return (
    <div>
      <h1 className="aivo-headline text-[2.25rem] leading-[1.08] font-extrabold tracking-[-0.035em] text-ink sm:text-[2.75rem]">
        {t("onboarding.welcomeTitle")}
      </h1>
      <p className="aivo-copy mt-5 text-[1.0625rem] leading-[1.7] text-muted">
        {t("onboarding.welcomeLead")}
      </p>
      <button
        className="mt-9 w-full rounded-full bg-brand-surface px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-brand-hover sm:w-auto"
        data-testid="onboarding-start"
        onClick={onStart}
        type="button"
      >
        {t("onboarding.letsGetStarted")}
      </button>
    </div>
  );
}

/**
 * The context panel shown beside the question on a wide screen.
 *
 * It answers the question the user is silently asking: why is AIVO asking
 * this?
 */
function StepContext({ step }: { step: OnboardingStep }) {
  const { locale, t } = useLocale();
  const copy = stepContext(locale)[step];

  if (!copy) {
    return null;
  }

  return (
    <aside className="rounded-[var(--radius-panel)] bg-mist p-8">
      <p className="text-sm font-semibold text-brand/70">
        {t("onboarding.whyAivoAsks")}
      </p>
      <p className="aivo-copy mt-3 text-[1.0625rem] leading-[1.7] text-brand">
        {copy}
      </p>
    </aside>
  );
}

/**
 * The question of the current step.
 */
function StepView({
  step,
  draft,
  errorMessage,
  fixingFromReview,
  isSaving,
  isGenerating,
  onBack,
  onBuildPlan,
  onGoTo,
  onSubmit,
  onUpdate,
}: {
  step: OnboardingStep;
  draft: OnboardingProfile;
  errorMessage: string | null;
  fixingFromReview: boolean;
  isSaving: boolean;
  isGenerating: boolean;
  onBack: () => void;
  onBuildPlan: () => Promise<void>;
  onGoTo: (step: OnboardingStep) => void;
  onSubmit: (
    answers: OnboardingProfile,
    target: OnboardingStep,
  ) => Promise<void>;
  onUpdate: (answers: Partial<OnboardingProfile>) => void;
}) {
  const { locale, t } = useLocale();
  const heightField = measurementField("HEIGHT", draft.units ?? "METRIC");
  const weightField = measurementField("WEIGHT", draft.units ?? "METRIC");

  const update = onUpdate;

  const title = stepTitles(locale)[step] ?? "";
  const lead = stepLeads(locale)[step];

  const submit = useCallback(() => {
    void onSubmit(draft, continueTarget({ step, fixingFromReview }, draft));
  }, [draft, fixingFromReview, onSubmit, step]);

  // The required answers of the step, by the rule shared with Mobile. The
  // units count as chosen because the screen shows them as selected.
  const canContinue = isStepComplete(step, withShownDefaults(draft));

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <h1 className="aivo-headline text-[1.875rem] leading-[1.15] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.25rem]">
          {title}
        </h1>
        {previousStep(step) ? (
          <button
            aria-label={t("a11y.goBack")}
            className="mt-1 shrink-0 rounded-full border border-line px-4 py-2 text-sm font-medium text-muted transition-colors hover:border-brand/40 hover:text-brand"
            data-testid="onboarding-back"
            onClick={onBack}
            type="button"
          >
            {t("common.back")}
          </button>
        ) : null}
      </div>

      {lead ? (
        <p className="aivo-copy mt-3 text-[1.0625rem] leading-[1.7] text-muted">
          {lead}
        </p>
      ) : null}

      <div className="mt-8">
        {step === "PRIMARY_GOAL" ? (
          <ChoiceList
            name="primaryGoal"
            onSelect={(value) => update({ primaryGoal: value })}
            options={goalOptions(locale)}
            selected={draft.primaryGoal}
          />
        ) : null}

        {step === "BASIC_PROFILE" ? (
          <div className="flex flex-col gap-4">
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
              testId="onboarding-age"
              typical={TYPICAL_ANSWERS.age}
              unit={t("onboarding.years")}
              value={draft.age ?? null}
            />
            <fieldset className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <legend className="px-1 text-sm font-semibold text-muted">
                {t("onboarding.physiologicalQuestion")}
              </legend>
              <p className="mt-1 text-sm text-muted">
                {t("onboarding.physiologicalHint")}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                {physiologicalOptions(locale).map((option) => (
                  <ChoiceCard
                    description={option.description}
                    key={option.value}
                    label={option.label}
                    name="physiologicalProfile"
                    onSelect={() =>
                      update({ physiologicalProfile: option.value })
                    }
                    selected={draft.physiologicalProfile === option.value}
                    testId={`onboarding-physiological-${option.value.toLowerCase()}`}
                  />
                ))}
              </div>
            </fieldset>
          </div>
        ) : null}

        {step === "BODY_PROFILE" ? (
          <div className="flex flex-col gap-4">
            <NumberStepper
              label={t("onboarding.height")}
              max={heightField.max}
              min={heightField.min}
              onChange={(value) =>
                update({ heightCm: heightField.fromDisplay(value) })
              }
              testId="onboarding-height"
              typical={heightField.typical}
              unit={heightField.unit}
              value={
                draft.heightCm ? heightField.toDisplay(draft.heightCm) : null
              }
            />
            <NumberStepper
              label={t("onboarding.currentWeight")}
              max={weightField.max}
              min={weightField.min}
              onChange={(value) =>
                update({ weightKg: weightField.fromDisplay(value) })
              }
              testId="onboarding-weight"
              typical={weightField.typical}
              unit={weightField.unit}
              value={
                draft.weightKg ? weightField.toDisplay(draft.weightKg) : null
              }
            />
            <TargetWeight draft={draft} update={update} />
            {draft.heightCm ? (
              <p
                className="text-sm text-muted"
                data-testid="onboarding-height-preview"
              >
                {formatHeight(draft.heightCm, draft.units ?? "METRIC")}
              </p>
            ) : null}
            {draft.weightKg ? (
              <p
                className="text-sm text-muted"
                data-testid="onboarding-weight-preview"
              >
                {formatWeight(draft.weightKg, draft.units ?? "METRIC")}
              </p>
            ) : null}
          </div>
        ) : null}

        {step === "ACTIVITY_LEVEL" ? (
          <ChoiceList
            name="activityLevel"
            onSelect={(value) => update({ activityLevel: value })}
            options={activityOptions(locale)}
            selected={draft.activityLevel}
          />
        ) : null}

        {step === "TRAINING_EXPERIENCE" ? (
          <ChoiceList
            name="trainingExperience"
            onSelect={(value) => update({ trainingExperience: value })}
            options={experienceOptions(locale)}
            selected={draft.trainingExperience}
          />
        ) : null}

        {step === "WORKOUT_LOCATION" ? (
          <div className="flex flex-col gap-6">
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
          </div>
        ) : null}

        {step === "WORKOUT_FREQUENCY" ? (
          <div className="flex flex-col gap-6">
            <fieldset>
              <legend className="text-sm font-semibold text-muted">
                {t("onboarding.trainingDaysQuestion")}
              </legend>
              <p className="mt-1 text-sm text-muted">
                {t("onboarding.trainingDaysHint")}
              </p>
              <div className="mt-4 grid grid-cols-7 gap-2">
                {DAYS_OPTIONS.map((days) => (
                  <button
                    aria-pressed={draft.workoutDaysPerWeek === days}
                    className={`h-12 rounded-[var(--radius-control)] border text-base font-semibold transition-colors ${
                      draft.workoutDaysPerWeek === days
                        ? "border-brand bg-mist text-brand"
                        : "border-line bg-surface text-muted hover:border-brand/40"
                    }`}
                    data-testid={`onboarding-days-${days}`}
                    key={days}
                    onClick={() => update({ workoutDaysPerWeek: days })}
                    type="button"
                  >
                    {days}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold text-muted">
                {t("onboarding.sessionTimeQuestion")}
              </legend>
              <div className="mt-4 flex flex-wrap gap-2">
                {DURATION_OPTIONS.map((minutes) => (
                  <button
                    aria-pressed={draft.workoutDurationMinutes === minutes}
                    className={`h-12 rounded-[var(--radius-control)] border px-5 text-base font-semibold transition-colors ${
                      draft.workoutDurationMinutes === minutes
                        ? "border-brand bg-mist text-brand"
                        : "border-line bg-surface text-muted hover:border-brand/40"
                    }`}
                    data-testid={`onboarding-duration-${minutes}`}
                    key={minutes}
                    onClick={() => update({ workoutDurationMinutes: minutes })}
                    type="button"
                  >
                    {t("onboarding.minutesShortLabel", { minutes })}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        ) : null}

        {step === "NUTRITION_INTRO" ? (
          <div>
            <p className="aivo-copy text-[1.125rem] leading-[1.7] text-ink">
              {t("onboarding.nutritionIntroFirst")}
            </p>
            <p className="aivo-copy mt-3 text-[1.125rem] leading-[1.7] text-ink">
              {t("onboarding.nutritionIntroSecond")}
            </p>
          </div>
        ) : null}

        {step === "NUTRITION_STYLE" ? (
          <div className="flex flex-col gap-6">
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
          </div>
        ) : null}

        {step === "LIFESTYLE" ? (
          <div className="flex flex-col gap-6">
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
          </div>
        ) : null}

        {step === "REVIEW" ? (
          <Review
            draft={draft}
            isGenerating={isGenerating}
            onEdit={onBack}
            onBuildPlan={onBuildPlan}
            onGoTo={onGoTo}
          />
        ) : null}
      </div>

      {errorMessage ? (
        <p
          className="mt-6 text-sm text-danger"
          data-testid="onboarding-error"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      {step !== "REVIEW" ? (
        <>
          {canContinue ? null : (
            <p
              className="mt-6 text-sm text-muted"
              data-testid="onboarding-step-incomplete"
              id="onboarding-step-incomplete"
            >
              {t("onboarding.stepIncomplete")}
            </p>
          )}
          <button
            aria-describedby={
              canContinue ? undefined : "onboarding-step-incomplete"
            }
            className={`${canContinue ? "mt-8" : "mt-3"} w-full rounded-full bg-brand-surface px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60`}
            data-testid="onboarding-continue"
            disabled={isSaving || !canContinue}
            onClick={submit}
            type="button"
          >
            {isSaving ? t("common.saving") : t("common.continue")}
          </button>
        </>
      ) : null}
    </div>
  );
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
  const { t } = useLocale();
  const [isOpen, setIsOpen] = useState(draft.targetWeightKg !== undefined);
  const field = measurementField("WEIGHT", draft.units ?? "METRIC");

  if (!isOpen) {
    return (
      <button
        className="rounded-[var(--radius-card)] border border-dashed border-line bg-surface px-5 py-4 text-left text-[0.9375rem] font-medium text-muted transition-colors hover:border-brand/40 hover:text-brand"
        data-testid="onboarding-target-weight-toggle"
        onClick={() => setIsOpen(true)}
        type="button"
      >
        {t("onboarding.targetWeightQuestion")}{" "}
        <span className="text-brand">{t("onboarding.notSureYet")}</span>
      </button>
    );
  }

  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-muted">
          {t("onboarding.targetWeight")}
        </p>
        <button
          className="text-sm font-medium text-muted hover:text-brand"
          onClick={() => {
            setIsOpen(false);
            update({ targetWeightKg: undefined });
          }}
          type="button"
        >
          {t("onboarding.notSureYet")}
        </button>
      </div>
      <div className="mt-3">
        <NumberStepper
          label={t("onboarding.targetWeight")}
          max={field.max}
          min={field.min}
          onChange={(value) =>
            update({ targetWeightKg: field.fromDisplay(value) })
          }
          testId="onboarding-target-weight"
          typical={field.typical}
          unit={field.unit}
          value={
            draft.targetWeightKg ? field.toDisplay(draft.targetWeightKg) : null
          }
        />
      </div>
    </div>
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
  const { t } = useLocale();
  const [value, setValue] = useState("");

  return (
    <fieldset className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
      <legend className="px-1 text-sm font-semibold text-muted">
        {t("onboarding.restrictionsLegend")}
      </legend>
      <p className="mt-1 text-sm text-muted">
        {t("onboarding.restrictionsHint")}
      </p>
      <div className="mt-4 flex gap-2">
        <input
          aria-label={t("onboarding.foodToAvoid")}
          className="min-h-12 flex-1 rounded-[var(--radius-control)] border border-line bg-canvas px-4 text-base text-ink outline-none focus:border-brand"
          data-testid="onboarding-restriction-input"
          onChange={(event) => setValue(event.target.value)}
          placeholder={t("onboarding.foodToAvoidPlaceholder")}
          type="text"
          value={value}
        />
        <button
          className="min-h-12 rounded-[var(--radius-control)] border border-brand/30 px-5 text-sm font-semibold text-brand transition-colors hover:bg-mist disabled:opacity-50"
          disabled={value.trim().length === 0}
          onClick={() => {
            update({
              dietaryRestrictions: [
                ...(draft.dietaryRestrictions ?? []),
                value.trim(),
              ],
            });
            setValue("");
          }}
          type="button"
        >
          {t("common.add")}
        </button>
      </div>
      {draft.dietaryRestrictions?.length ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {draft.dietaryRestrictions.map((restriction) => (
            <li
              className="rounded-full bg-mist px-3 py-1.5 text-sm font-medium text-brand"
              key={restriction}
            >
              {restriction}
            </li>
          ))}
        </ul>
      ) : null}
    </fieldset>
  );
}

/**
 * The review of the answers before the plan is built.
 */
function Review({
  draft,
  isGenerating,
  onEdit,
  onBuildPlan,
  onGoTo,
}: {
  draft: OnboardingProfile;
  isGenerating: boolean;
  onEdit: () => void;
  onBuildPlan: () => Promise<void>;
  onGoTo: (step: OnboardingStep) => void;
}) {
  const { locale, t } = useLocale();
  const rows = useMemo(() => reviewRows(draft, locale), [draft, locale]);
  // The rule of the server, on the answers the screen shows: the shown
  // units count as chosen, a skipped question does not.
  const missing = useMemo(() => missingAnswers(withShownDefaults(draft)), [draft]);
  const titles = stepTitles(locale);
  const firstMissing = missing[0];

  return (
    <div>
      {firstMissing ? (
        <div
          className="mb-6 rounded-[var(--radius-card)] border border-danger/40 bg-danger/5 p-5"
          data-testid="onboarding-missing"
          role="alert"
        >
          <p className="text-[0.9375rem] font-semibold text-ink">
            {t("onboarding.missingTitle")}
          </p>
          <ul className="mt-2 list-disc pl-5 text-sm text-muted">
            {[...new Set(missing.map((answer) => answer.step))].map((step) => (
              <li key={step}>{titles[step]}</li>
            ))}
          </ul>
          <button
            className="mt-4 min-h-11 rounded-full border border-line bg-surface px-5 text-sm font-semibold text-brand hover:bg-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            data-testid="onboarding-answer-missing"
            onClick={() => onGoTo(firstMissing.step)}
            type="button"
          >
            {t("onboarding.answerMissing")}
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        {rows.map((row) => (
          <div
            className="flex items-center justify-between gap-4 rounded-[var(--radius-card)] border border-line bg-surface px-5 py-4"
            key={row.label}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-muted">{row.label}</p>
              <p className="mt-1 truncate text-[1.0625rem] font-semibold text-ink">
                {row.value ?? "—"}
              </p>
            </div>
            <button
              className="shrink-0 text-sm font-semibold text-brand underline-offset-4 hover:underline"
              onClick={onEdit}
              type="button"
            >
              {t("onboarding.edit")}
            </button>
          </div>
        ))}
      </div>

      <button
        className="mt-8 w-full rounded-full bg-brand-surface px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
        data-testid="onboarding-build-plan"
        disabled={isGenerating || firstMissing !== undefined}
        onClick={() => void onBuildPlan()}
        type="button"
      >
        {isGenerating
          ? t("onboarding.buildingYourPlan")
          : t("onboarding.buildMyPlan")}
      </button>
    </div>
  );
}

/**
 * The screen that shows the generated plan.
 */
function PlanReady({
  plan,
  onContinue,
}: {
  plan: {
    workoutsPerWeek: number;
    averageSessionMinutes: number;
    dailySteps: number;
    nutrition: { dailyCalories: number; proteinGrams: number } | null;
  };
  onContinue: () => void;
}) {
  const { locale, t } = useLocale();

  return (
    <OnboardingShell>
      <p className="text-sm font-semibold text-brand/70">
        {t("onboarding.planIsReady")}
      </p>
      <h1 className="aivo-headline mt-3 text-[2.25rem] leading-[1.08] font-extrabold tracking-[-0.035em] text-ink sm:text-[2.75rem]">
        {t("onboarding.hereIsWhatAivoBuilt")}
      </h1>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-[var(--radius-card)] bg-mist p-6">
          <p className="text-sm font-semibold text-brand/70">
            {t("onboarding.thisWeek")}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-brand">
            {formatNumber(locale, plan.workoutsPerWeek)}{" "}
            {t("onboarding.workouts")}
          </p>
          <p className="mt-1 text-[0.9375rem] text-brand/70">
            {t("onboarding.minAverage", {
              minutes: formatNumber(locale, plan.averageSessionMinutes),
            })}
          </p>
        </div>
        <div className="rounded-[var(--radius-card)] bg-lavender p-6">
          <p className="text-sm font-semibold text-brand/70">
            {t("onboarding.movementGoal")}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-brand">
            {formatNumber(locale, plan.dailySteps)}{" "}
            {t("onboarding.steps")}
          </p>
          <p className="mt-1 text-[0.9375rem] text-brand/70">
            {t("onboarding.aDay")}
          </p>
        </div>
      </div>

      {plan.nutrition ? (
        <div className="mt-3 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <p className="text-sm font-semibold text-muted">
            {t("onboarding.nutritionTarget")}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-ink">
            {formatNumber(locale, plan.nutrition.dailyCalories)} kcal
          </p>
          <p className="mt-1 text-sm text-muted">
            {t("onboarding.proteinPerDay", {
              grams: formatNumber(locale, plan.nutrition.proteinGrams),
            })}
          </p>
        </div>
      ) : null}

      <p
        className="mt-4 text-[0.9375rem] font-medium text-brand"
        data-testid="onboarding-trial-started"
      >
        {t("onboarding.trialStarted")}
      </p>

      <button
        className="mt-8 w-full rounded-full bg-brand-surface px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-brand-hover"
        data-testid="onboarding-continue-home"
        onClick={onContinue}
        type="button"
      >
        {t("onboarding.seeTodaysPlan")}
      </button>
    </OnboardingShell>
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
    <div className="flex flex-col gap-2">
      {options.map((option) => (
        <ChoiceCard
          description={option.description}
          key={option.value}
          label={option.label}
          name={name}
          onSelect={() => onSelect(option.value)}
          selected={selected === option.value}
          testId={`onboarding-${name}-${option.value.toLowerCase()}`}
        />
      ))}
    </div>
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
  const { locale, t } = useLocale();
  const labels = fieldsetLabels(locale);

  return (
    <fieldset>
      <legend className="text-sm font-semibold text-muted">
        {labels[name] ?? name}
      </legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            aria-pressed={selected.includes(option.value)}
            className={`min-h-12 rounded-[var(--radius-control)] border px-5 text-[0.9375rem] font-semibold transition-colors ${
              selected.includes(option.value)
                ? "border-brand bg-mist text-brand"
                : "border-line bg-surface text-muted hover:border-brand/40"
            }`}
            data-testid={`onboarding-${name}-${option.value.toLowerCase()}`}
            key={option.value}
            onClick={() => onToggle(option.value)}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** The number of steps of the flow, re-exported for the tests. */
export { stepNumber, TOTAL_STEPS };
export { parseHeightInput, parseWeightInput };
