"use client";

import type { OnboardingProfile, OnboardingStep } from "@aivo/types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  formatHeight,
  formatWeight,
  parseHeightInput,
  parseWeightInput,
} from "@aivo/units";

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
  stepNumber,
  toggleValue,
  TOTAL_STEPS,
  type ChoiceOption,
} from "@aivo/onboarding-content";

import {
  ApiError,
  completeOnboarding,
  dismissOnboarding,
  getOnboardingState,
  saveOnboardingDraft,
} from "./api";
import { ChoiceCard } from "./components/choice-card";
import { NumberStepper } from "./components/number-stepper";
import { OnboardingProgress } from "./components/onboarding-progress";
import { OnboardingShell } from "./components/onboarding-shell";

/** The state of the onboarding screen. */
type LoadState = "loading" | "ready" | "error";

/**
 * The onboarding screen.
 *
 * The screen owns the answers of the current session and writes them to the
 * server as the user advances. The server stays authoritative: the state is
 * loaded from the API on mount, never from local storage.
 */
export function OnboardingFlow() {
  const router = useRouter();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [profile, setProfile] = useState<OnboardingProfile>({});
  const [step, setStep] = useState<OnboardingStep>("WELCOME");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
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
          router.replace("/app");
          return;
        }
        setProfile(state.profile);
        setStep(
          state.currentStep === "WELCOME" ? "WELCOME" : state.currentStep,
        );
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }
        if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
          router.replace("/login");
          return;
        }
        setErrorMessage(
          caught instanceof Error ? caught.message : "Something went wrong.",
        );
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [router]);

  /**
   * Persist the answers and move to the next step.
   */
  const advance = useCallback(
    async (answers: OnboardingProfile, target: OnboardingStep) => {
      setIsSaving(true);
      setErrorMessage(null);
      try {
        const merged = { ...profile, ...answers };
        const state = await saveOnboardingDraft(merged, target);
        setProfile(state.profile);
        setStep(target);
      } catch (caught) {
        setErrorMessage(
          caught instanceof Error
            ? caught.message
            : "We couldn't save your answer. Your progress is still here.",
        );
      } finally {
        setIsSaving(false);
      }
    },
    [profile],
  );

  const goBack = useCallback(() => {
    const previous = previousStep(step);
    if (previous) {
      setStep(previous);
    }
  }, [step]);

  const buildPlan = useCallback(async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    try {
      const result = await completeOnboarding();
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
      setErrorMessage(
        caught instanceof Error
          ? caught.message
          : "We couldn't finish your plan yet. Your answers have been saved.",
      );
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const skip = useCallback(() => {
    void dismissOnboarding()
      .then(() => router.replace("/app"))
      .catch(() => router.replace("/app"));
  }, [router]);

  if (loadState === "loading") {
    return (
      <OnboardingShell>
        <p className="text-sm text-muted">Loading your plan...</p>
      </OnboardingShell>
    );
  }

  if (loadState === "error") {
    return (
      <OnboardingShell>
        <h1 className="text-2xl font-bold text-ink">
          We couldn't load your answers
        </h1>
        <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
          {errorMessage}
        </p>
        <button
          className="mt-8 rounded-full bg-forest px-7 py-4 text-base font-semibold text-white transition-colors hover:bg-forest-deep"
          onClick={() => window.location.reload()}
          type="button"
        >
          Try again
        </button>
      </OnboardingShell>
    );
  }

  if (isPlanReady && plan) {
    return <PlanReady plan={plan} onContinue={() => router.replace("/app")} />;
  }

  return (
    <OnboardingShell context={<StepContext step={step} />} onSkip={skip}>
      <OnboardingProgress step={step} />

      <div className="mt-8">
        {step === "WELCOME" ? (
          <Welcome onStart={() => setStep("PRIMARY_GOAL")} />
        ) : (
          <StepView
            errorMessage={errorMessage}
            isGenerating={isGenerating}
            isSaving={isSaving}
            onBack={goBack}
            onBuildPlan={buildPlan}
            onSubmit={advance}
            profile={profile}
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
  return (
    <div>
      <h1 className="aivo-headline text-[2.25rem] leading-[1.08] font-extrabold tracking-[-0.035em] text-ink sm:text-[2.75rem]">
        Let&rsquo;s build a plan around your life.
      </h1>
      <p className="aivo-copy mt-5 text-[1.0625rem] leading-[1.7] text-muted">
        AIVO will ask about your goals, lifestyle, nutrition and training
        preferences. It takes about 3&ndash;5 minutes.
      </p>
      <button
        className="mt-9 w-full rounded-full bg-forest px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-forest-deep sm:w-auto"
        data-testid="onboarding-start"
        onClick={onStart}
        type="button"
      >
        Let&rsquo;s get started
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
  const copy = STEP_CONTEXT[step];

  if (!copy) {
    return null;
  }

  return (
    <aside className="rounded-[1.75rem] bg-mist p-8">
      <p className="text-sm font-semibold text-forest/70">Why AIVO asks</p>
      <p className="aivo-copy mt-3 text-[1.0625rem] leading-[1.7] text-forest">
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
  profile,
  errorMessage,
  isSaving,
  isGenerating,
  onBack,
  onBuildPlan,
  onSubmit,
}: {
  step: OnboardingStep;
  profile: OnboardingProfile;
  errorMessage: string | null;
  isSaving: boolean;
  isGenerating: boolean;
  onBack: () => void;
  onBuildPlan: () => Promise<void>;
  onSubmit: (
    answers: OnboardingProfile,
    target: OnboardingStep,
  ) => Promise<void>;
}) {
  const [draft, setDraft] = useState<OnboardingProfile>(profile);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const update = useCallback((answers: Partial<OnboardingProfile>) => {
    setDraft((current) => ({ ...current, ...answers }));
  }, []);

  const title = STEP_TITLES[step] ?? "";
  const lead = STEP_LEADS[step];

  const submit = useCallback(() => {
    void onSubmit(draft, nextStep(step));
  }, [draft, onSubmit, step]);

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <h1 className="aivo-headline text-[1.875rem] leading-[1.15] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.25rem]">
          {title}
        </h1>
        {previousStep(step) ? (
          <button
            aria-label="Go back"
            className="mt-1 shrink-0 rounded-full border border-line px-4 py-2 text-sm font-medium text-muted transition-colors hover:border-forest/40 hover:text-forest"
            data-testid="onboarding-back"
            onClick={onBack}
            type="button"
          >
            Back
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
            options={GOAL_OPTIONS}
            selected={draft.primaryGoal}
          />
        ) : null}

        {step === "BASIC_PROFILE" ? (
          <div className="flex flex-col gap-4">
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
              testId="onboarding-age"
              unit="years"
              value={draft.age ?? null}
            />
            <fieldset className="rounded-2xl border border-line bg-surface p-5">
              <legend className="px-1 text-sm font-semibold text-muted">
                Which physiological profile should AIVO use for energy
                calculations?
              </legend>
              <p className="mt-1 text-sm text-muted">
                This is used for the energy estimate only.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                {PHYSIOLOGICAL_OPTIONS.map((option) => (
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
              label="Height"
              max={250}
              min={100}
              onChange={(value) =>
                update({
                  heightCm: value,
                })
              }
              testId="onboarding-height"
              unit={draft.units === "IMPERIAL" ? "in" : "cm"}
              value={draft.heightCm ?? null}
            />
            <NumberStepper
              label="Current weight"
              max={300}
              min={30}
              onChange={(value) => update({ weightKg: value })}
              testId="onboarding-weight"
              unit={draft.units === "IMPERIAL" ? "lb" : "kg"}
              value={draft.weightKg ?? null}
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
            options={ACTIVITY_OPTIONS}
            selected={draft.activityLevel}
          />
        ) : null}

        {step === "TRAINING_EXPERIENCE" ? (
          <ChoiceList
            name="trainingExperience"
            onSelect={(value) => update({ trainingExperience: value })}
            options={EXPERIENCE_OPTIONS}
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
          </div>
        ) : null}

        {step === "WORKOUT_FREQUENCY" ? (
          <div className="flex flex-col gap-6">
            <fieldset>
              <legend className="text-sm font-semibold text-muted">
                How many days can you realistically train each week?
              </legend>
              <p className="mt-1 text-sm text-muted">
                Choose what fits your real schedule, not your perfect week.
              </p>
              <div className="mt-4 grid grid-cols-7 gap-2">
                {DAYS_OPTIONS.map((days) => (
                  <button
                    aria-pressed={draft.workoutDaysPerWeek === days}
                    className={`h-12 rounded-xl border text-base font-semibold transition-colors ${
                      draft.workoutDaysPerWeek === days
                        ? "border-forest bg-mist text-forest"
                        : "border-line bg-surface text-muted hover:border-forest/40"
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
                How much time do you have for most workouts?
              </legend>
              <div className="mt-4 flex flex-wrap gap-2">
                {DURATION_OPTIONS.map((minutes) => (
                  <button
                    aria-pressed={draft.workoutDurationMinutes === minutes}
                    className={`h-12 rounded-xl border px-5 text-base font-semibold transition-colors ${
                      draft.workoutDurationMinutes === minutes
                        ? "border-forest bg-mist text-forest"
                        : "border-line bg-surface text-muted hover:border-forest/40"
                    }`}
                    data-testid={`onboarding-duration-${minutes}`}
                    key={minutes}
                    onClick={() => update({ workoutDurationMinutes: minutes })}
                    type="button"
                  >
                    {minutes} min
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        ) : null}

        {step === "NUTRITION_INTRO" ? (
          <div>
            <p className="aivo-copy text-[1.125rem] leading-[1.7] text-ink">
              Training is only part of your plan.
            </p>
            <p className="aivo-copy mt-3 text-[1.125rem] leading-[1.7] text-ink">
              Let&rsquo;s make nutrition work with your real life.
            </p>
          </div>
        ) : null}

        {step === "NUTRITION_STYLE" ? (
          <div className="flex flex-col gap-6">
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
          </div>
        ) : null}

        {step === "LIFESTYLE" ? (
          <div className="flex flex-col gap-6">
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
          </div>
        ) : null}

        {step === "REVIEW" ? (
          <Review
            draft={draft}
            isGenerating={isGenerating}
            onEdit={onBack}
            onBuildPlan={onBuildPlan}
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
        <button
          className="mt-8 w-full rounded-full bg-forest px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-forest-deep disabled:opacity-60"
          data-testid="onboarding-continue"
          disabled={isSaving}
          onClick={submit}
          type="button"
        >
          {isSaving ? "Saving..." : "Continue"}
        </button>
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
  const [isOpen, setIsOpen] = useState(draft.targetWeightKg !== undefined);

  if (!isOpen) {
    return (
      <button
        className="rounded-2xl border border-dashed border-line bg-surface px-5 py-4 text-left text-[0.9375rem] font-medium text-muted transition-colors hover:border-forest/40 hover:text-forest"
        data-testid="onboarding-target-weight-toggle"
        onClick={() => setIsOpen(true)}
        type="button"
      >
        Do you have a target weight?{" "}
        <span className="text-forest">Not sure yet</span>
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-muted">Target weight</p>
        <button
          className="text-sm font-medium text-muted hover:text-forest"
          onClick={() => {
            setIsOpen(false);
            update({ targetWeightKg: undefined });
          }}
          type="button"
        >
          Not sure yet
        </button>
      </div>
      <div className="mt-3">
        <NumberStepper
          label="Target weight"
          max={300}
          min={30}
          onChange={(value) => update({ targetWeightKg: value })}
          testId="onboarding-target-weight"
          unit={draft.units === "IMPERIAL" ? "lb" : "kg"}
          value={draft.targetWeightKg ?? null}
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
  const [value, setValue] = useState("");

  return (
    <fieldset className="rounded-2xl border border-line bg-surface p-5">
      <legend className="px-1 text-sm font-semibold text-muted">
        Anything AIVO should avoid?
      </legend>
      <p className="mt-1 text-sm text-muted">
        Always verify ingredients yourself when managing a serious food allergy.
      </p>
      <div className="mt-4 flex gap-2">
        <input
          aria-label="Food to avoid"
          className="min-h-12 flex-1 rounded-xl border border-line bg-canvas px-4 text-base text-ink outline-none focus:border-forest"
          data-testid="onboarding-restriction-input"
          onChange={(event) => setValue(event.target.value)}
          placeholder="Peanuts, shellfish..."
          type="text"
          value={value}
        />
        <button
          className="min-h-12 rounded-xl border border-forest/30 px-5 text-sm font-semibold text-forest transition-colors hover:bg-mist disabled:opacity-50"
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
          Add
        </button>
      </div>
      {draft.dietaryRestrictions?.length ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {draft.dietaryRestrictions.map((restriction) => (
            <li
              className="rounded-full bg-mist px-3 py-1.5 text-sm font-medium text-forest"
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
}: {
  draft: OnboardingProfile;
  isGenerating: boolean;
  onEdit: () => void;
  onBuildPlan: () => Promise<void>;
}) {
  const rows = useMemo(() => reviewRows(draft), [draft]);

  return (
    <div>
      <div className="flex flex-col gap-3">
        {rows.map((row) => (
          <div
            className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4"
            key={row.label}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-muted">{row.label}</p>
              <p className="mt-1 truncate text-[1.0625rem] font-semibold text-ink">
                {row.value ?? "—"}
              </p>
            </div>
            <button
              className="shrink-0 text-sm font-semibold text-forest underline-offset-4 hover:underline"
              onClick={onEdit}
              type="button"
            >
              Edit
            </button>
          </div>
        ))}
      </div>

      <button
        className="mt-8 w-full rounded-full bg-forest px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-forest-deep disabled:opacity-60"
        data-testid="onboarding-build-plan"
        disabled={isGenerating}
        onClick={() => void onBuildPlan()}
        type="button"
      >
        {isGenerating ? "Building your plan..." : "Build my plan"}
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
  return (
    <div>
      <p className="text-sm font-semibold text-forest/70">
        Your plan is ready.
      </p>
      <h1 className="aivo-headline mt-3 text-[2.25rem] leading-[1.08] font-extrabold tracking-[-0.035em] text-ink sm:text-[2.75rem]">
        Here&rsquo;s what AIVO built for you.
      </h1>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-mist p-6">
          <p className="text-sm font-semibold text-forest/70">This week</p>
          <p className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-forest">
            {plan.workoutsPerWeek} workouts
          </p>
          <p className="mt-1 text-[0.9375rem] text-forest/70">
            {plan.averageSessionMinutes} min average
          </p>
        </div>
        <div className="rounded-2xl bg-lavender p-6">
          <p className="text-sm font-semibold text-forest/70">Movement goal</p>
          <p className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-forest">
            {plan.dailySteps.toLocaleString("en-US")} steps
          </p>
          <p className="mt-1 text-[0.9375rem] text-forest/70">a day</p>
        </div>
      </div>

      {plan.nutrition ? (
        <div className="mt-3 rounded-2xl border border-line bg-surface p-6">
          <p className="text-sm font-semibold text-muted">Nutrition target</p>
          <p className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-ink">
            {plan.nutrition.dailyCalories.toLocaleString("en-US")} kcal
          </p>
          <p className="mt-1 text-[0.9375rem] text-muted">
            {plan.nutrition.proteinGrams} g of protein a day
          </p>
        </div>
      ) : null}

      <button
        className="mt-8 w-full rounded-full bg-forest px-7 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-forest-deep"
        data-testid="onboarding-continue-home"
        onClick={onContinue}
        type="button"
      >
        See today&rsquo;s plan
      </button>
    </div>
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
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-muted">
        {FIELDSET_LABELS[name] ?? name}
      </legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            aria-pressed={selected.includes(option.value)}
            className={`min-h-12 rounded-xl border px-5 text-[0.9375rem] font-semibold transition-colors ${
              selected.includes(option.value)
                ? "border-forest bg-mist text-forest"
                : "border-line bg-surface text-muted hover:border-forest/40"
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
