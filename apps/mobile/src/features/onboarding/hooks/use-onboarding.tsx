import type {
  OnboardingProfile,
  OnboardingStep,
  OnboardingStateResponse,
  PlanSummary,
} from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  backTo,
  INITIAL_ONBOARDING_FLOW_STATE,
  mergeAnswers,
  onboardingFlowReducer,
  withShownDefaults,
  type OnboardingLoadState,
} from "@aivo/onboarding-content";

import { useLocale } from "@/features/settings/locale-provider";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import {
  completeOnboarding,
  dismissOnboarding,
  getOnboardingState,
  saveOnboardingDraft,
} from "../api";
import { useAuth } from "../../auth/hooks/use-auth";

export type { OnboardingLoadState };

/** The value exposed by {@link useOnboarding}. */
export type OnboardingContextValue = {
  /** The load state of the onboarding state. */
  loadState: OnboardingLoadState;
  /** The server owned onboarding state, or `null` when it is not loaded yet. */
  state: OnboardingStateResponse | null;
  /** The answers the server has stored. */
  profile: OnboardingProfile;
  /** The answers of the current session, including the ones not saved yet. */
  draft: OnboardingProfile;
  /** The step the user is on. */
  step: OnboardingStep;
  /** The last error message, or `null`. */
  errorMessage: string | null;
  /** Whether a request is in flight. */
  isBusy: boolean;
  /** Whether the user left the review to answer a missing question. */
  fixingFromReview: boolean;
  /** Change the answers of the current session. */
  update: (answers: Partial<OnboardingProfile>) => void;
  /** Set the step of the flow. */
  setStep: (step: OnboardingStep) => void;
  /** Go back to the previous step of the flow. */
  goBack: () => void;
  /** Save the answers and move to the given step. */
  saveDraft: (
    answers: OnboardingProfile,
    target: OnboardingStep,
  ) => Promise<boolean>;
  /** Complete the onboarding and generate the initial plan. */
  complete: () => Promise<PlanSummary | null>;
  /** Let the user continue the onboarding later. */
  dismiss: () => Promise<void>;
  /** Reload the onboarding state from the API. */
  reload: () => Promise<void>;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

/**
 * Provide the onboarding state to the app.
 *
 * The server owns the onboarding state. The provider only mirrors it, and every
 * write goes through the API so a reload never loses the answers.
 *
 * The transitions of the flow live in `@aivo/onboarding-content`, so the Web
 * app and the Mobile app cannot drift apart. Only the transport differs: this
 * provider calls the API with the bearer token of the session.
 */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const { getToken, state: authState } = useAuth();
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [flow, dispatch] = useReducer(
    onboardingFlowReducer,
    INITIAL_ONBOARDING_FLOW_STATE,
  );
  const { loadState, profile, draft, step, isBusy, fixingFromReview } = flow;
  const [state, setState] = useState<OnboardingStateResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadedRef = useRef(false);

  /**
   * The sentence of a failure.
   *
   * The API answers with a stable code, so the code becomes a sentence in the
   * language of the visitor. A failure without a code falls back to the copy
   * of the screen, so the interface never shows a raw error.
   */
  const toMessage = useCallback(
    (caught: unknown, fallbackKey: TranslationKey) =>
      failureMessage(caught, fallbackKey),
    [failureMessage],
  );

  const reload = useCallback(async () => {
    dispatch({ type: "loading" });
    try {
      const token = await getToken();
      if (!token) {
        setState(null);
        dispatch({ type: "failed" });
        setErrorMessage(t("onboarding.needSignIn"));
        return;
      }
      const result = await getOnboardingState(token);
      setState(result);
      dispatch({
        type: "loaded",
        profile: result.profile,
        step: result.currentStep,
      });
      setErrorMessage(null);
    } catch (caught) {
      setErrorMessage(toMessage(caught, "onboarding.loadFailed"));
      dispatch({ type: "failed" });
    }
  }, [getToken, t, toMessage]);

  useEffect(() => {
    if (authState !== "authenticated" || loadedRef.current) {
      return;
    }
    loadedRef.current = true;
    void reload();
  }, [authState, reload]);

  const saveDraft = useCallback(
    async (answers: OnboardingProfile, target: OnboardingStep) => {
      dispatch({ type: "busy" });
      setErrorMessage(null);
      try {
        const token = await getToken();
        if (!token) {
          setErrorMessage(t("onboarding.needSignIn"));
          dispatch({ type: "settled" });
          return false;
        }
        // The answers the screen shows as chosen (the metric units) are saved
        // with the others, so the server receives what the user saw.
        const merged = withShownDefaults(mergeAnswers(profile, answers));
        const result = await saveOnboardingDraft(token, merged, target);
        setState(result);
        dispatch({
          type: "saved",
          profile: result.profile,
          step: target,
        });
        return true;
      } catch (caught) {
        setErrorMessage(
          toMessage(caught, "onboarding.couldNotSave"),
        );
        dispatch({ type: "settled" });
        return false;
      }
    },
    [getToken, profile, t, toMessage],
  );

  const complete = useCallback(async (): Promise<PlanSummary | null> => {
    dispatch({ type: "busy" });
    setErrorMessage(null);
    try {
      const token = await getToken();
      if (!token) {
        setErrorMessage(t("onboarding.needSignIn"));
        dispatch({ type: "settled" });
        return null;
      }
      // A profile saved before the fix may lack the units the screen showed
      // as chosen: they are saved first, so the server can build the plan
      // instead of answering ONBOARDING_INCOMPLETE.
      if (profile.units === undefined) {
        const saved = await saveOnboardingDraft(
          token,
          withShownDefaults(profile),
          "REVIEW",
        );
        setState(saved);
        dispatch({ type: "saved", profile: saved.profile, step: "REVIEW" });
      }
      const result = await completeOnboarding(token);
      setState((current) =>
        current
          ? {
              ...current,
              status: "COMPLETED",
              completedAt: result.plan.createdAt,
            }
          : current,
      );
      dispatch({ type: "settled" });
      return result.plan;
    } catch (caught) {
      setErrorMessage(
        toMessage(caught, "onboarding.couldNotFinish"),
      );
      dispatch({ type: "settled" });
      return null;
    }
  }, [getToken, profile, t, toMessage]);

  const dismiss = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token) {
        return;
      }
      const result = await dismissOnboarding(token);
      setState(result);
    } catch {
      // The user leaves the flow either way; a failed dismissal only means the
      // next launch asks again.
    }
  }, [getToken]);

  const update = useCallback((answers: Partial<OnboardingProfile>) => {
    dispatch({ type: "updated", answers });
  }, []);

  const setStep = useCallback((next: OnboardingStep) => {
    dispatch({ type: "step", step: next });
  }, []);

  const goBack = useCallback(() => {
    const previous = backTo(step);
    if (previous) {
      dispatch({ type: "step", step: previous });
    }
  }, [step]);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      loadState,
      state,
      profile,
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
      reload,
    }),
    [
      loadState,
      state,
      profile,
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
      reload,
    ],
  );

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
}

/**
 * Read the onboarding state.
 *
 * @throws When used outside of an {@link OnboardingProvider}.
 */
export function useOnboarding(): OnboardingContextValue {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error("useOnboarding must be used inside an OnboardingProvider.");
  }
  return context;
}
