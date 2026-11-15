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
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useLocale } from "@/features/settings/locale-provider";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import {
  completeOnboarding,
  dismissOnboarding,
  getOnboardingState,
  saveOnboardingDraft,
} from "../api";
import { useAuth } from "../../auth/hooks/use-auth";

/** The load state of the onboarding state. */
export type OnboardingLoadState = "loading" | "ready" | "error";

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
  /** Change the answers of the current session. */
  update: (answers: Partial<OnboardingProfile>) => void;
  /** Set the step of the flow. */
  setStep: (step: OnboardingStep) => void;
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
 */
export function OnboardingProvider({ children }: { children: ReactNode }) {
  const { getToken, state: authState } = useAuth();
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<OnboardingLoadState>("loading");
  const [state, setState] = useState<OnboardingStateResponse | null>(null);
  const [profile, setProfile] = useState<OnboardingProfile>({});
  const [draft, setDraft] = useState<OnboardingProfile>({});
  const [step, setStep] = useState<OnboardingStep>("WELCOME");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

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
    setLoadState("loading");
    try {
      const token = await getToken();
      if (!token) {
        setState(null);
        setLoadState("error");
        setErrorMessage(t("onboarding.needSignIn"));
        return;
      }
      const result = await getOnboardingState(token);
      setState(result);
      setProfile(result.profile);
      setDraft(result.profile);
      setStep(result.currentStep);
      setErrorMessage(null);
      setLoadState("ready");
    } catch (caught) {
      setErrorMessage(toMessage(caught, "onboarding.loadFailed"));
      setLoadState("error");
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
      setIsBusy(true);
      setErrorMessage(null);
      try {
        const token = await getToken();
        if (!token) {
          setErrorMessage(t("onboarding.needSignIn"));
          return false;
        }
        const merged = { ...profile, ...answers };
        const result = await saveOnboardingDraft(token, merged, target);
        setState(result);
        setProfile(result.profile);
        setDraft(result.profile);
        setStep(target);
        return true;
      } catch (caught) {
        setErrorMessage(
          toMessage(caught, "onboarding.couldNotSave"),
        );
        return false;
      } finally {
        setIsBusy(false);
      }
    },
    [getToken, profile, t, toMessage],
  );

  const complete = useCallback(async (): Promise<PlanSummary | null> => {
    setIsBusy(true);
    setErrorMessage(null);
    try {
      const token = await getToken();
      if (!token) {
        setErrorMessage(t("onboarding.needSignIn"));
        return null;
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
      return result.plan;
    } catch (caught) {
      setErrorMessage(
        toMessage(caught, "onboarding.couldNotFinish"),
      );
      return null;
    } finally {
      setIsBusy(false);
    }
  }, [getToken, t, toMessage]);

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
    setDraft((current) => ({ ...current, ...answers }));
  }, []);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      loadState,
      state,
      profile,
      draft,
      step,
      errorMessage,
      isBusy,
      update,
      setStep,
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
      update,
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
