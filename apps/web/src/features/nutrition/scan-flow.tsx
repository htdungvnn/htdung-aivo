"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";

import type { FoodScan, MealType } from "@aivo/types";
import { scanFailedNotice } from "@aivo/nutrition-content";

import { ApiError, createMeal, getScan, scanFood } from "./api";
import {
  CaptureStep,
  ConfirmStep,
  type EditableCandidate,
} from "./components/scan-flow";
import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";
import { FeaturePaywall } from "@/src/features/billing/feature-paywall";
import { usePaywall } from "@/src/features/billing/use-paywall";

/**
 * The scan flow.
 *
 * The flow has two steps: capture the photo, then confirm what AIVO found.
 * Nothing is written to the diary before the confirmation.
 */
export function ScanFlow() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [step, setStep] = useState<"capture" | "confirm">("capture");
  const [mealType, setMealType] = useState<MealType>("LUNCH");
  const [scan, setScan] = useState<FoodScan | null>(null);
  const [candidates, setCandidates] = useState<EditableCandidate[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const {
    reason: paywallReason,
    read: readPaywall,
    dismiss: dismissPaywall,
  } = usePaywall();

  const analyze = useCallback(
    async (file: File) => {
      setIsAnalyzing(true);
      setErrorMessage(null);
      dismissPaywall();

      try {
        const created = await scanFood(file);

        /*
         * The scan is read back from the server, so the confirmation always
         * shows the stored analysis and never a guess of the client.
         */
        const result = await getScan(created.id);

        setScan(result);
        setCandidates(
          result.candidates.map((candidate) => ({
            id: candidate.id,
            foodId: candidate.foodId,
            name: candidate.localName ?? candidate.name,
            grams: candidate.grams,
            amount: candidate.amount,
            confidence: candidate.confidence,
          })),
        );
        // The slot of the analysis is the slot the user picked before the
        // photo. The confirmation lets the user move it.
        setMealType(result.mealType);
        setStep("confirm");
      } catch (caught) {
        if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
          router.replace("/login");
          return;
        }
        // A plan without the scan, or a quota used up, is an upgrade prompt
        // and not an error.
        if (readPaywall(caught) !== null) {
          return;
        }
        // The raw message of a failure never reaches the screen: a failed
        // analysis, or any failure the screen does not name, reads as the
        // localized notice of the scan.
        setErrorMessage(scanFailedNotice(locale));
      } finally {
        setIsAnalyzing(false);
      }
    },
    [locale, router, readPaywall],
  );

  const changeGrams = useCallback((id: string, grams: number) => {
    setCandidates((current) =>
      current.map((candidate) =>
        candidate.id === id
          ? {
              ...candidate,
              grams,
              amount: { ...candidate.amount, value: grams },
            }
          : candidate,
      ),
    );
  }, []);

  const remove = useCallback((id: string) => {
    setCandidates((current) =>
      current.filter((candidate) => candidate.id !== id),
    );
  }, []);

  const confirm = useCallback(async () => {
    if (!scan) {
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      await createMeal({
        type: mealType,
        scanId: scan.id,
        foods: candidates.map((candidate) => ({
          foodId: candidate.foodId ?? undefined,
          name: candidate.name,
          amount: candidate.amount,
          grams: candidate.grams,
        })),
      });
      router.push("/plan/nutrition");
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
        router.replace("/login");
        return;
      }
      setErrorMessage(failureMessage(caught, "nutrition.unableToLog"));
    } finally {
      setIsSaving(false);
    }
  }, [candidates, router, scan, mealType, failureMessage]);

  return (
    <div className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {t("nutrition.scanMyFood")}
        </h1>

        {step === "capture" ? (
          <CaptureStep
            isAnalyzing={isAnalyzing}
            onSubmit={(file) => void analyze(file)}
          />
        ) : scan ? (
          <ConfirmStep
            candidates={candidates}
            isSaving={isSaving}
            mealType={mealType}
            onConfirm={() => void confirm()}
            onGramsChange={changeGrams}
            onMealTypeChange={setMealType}
            onRemove={remove}
            scan={scan}
          />
        ) : null}

        <FeaturePaywall reason={paywallReason} testId="nutrition-scan-paywall" />

        {errorMessage ? (
          <p
            className="text-sm text-danger"
            data-testid="nutrition-scan-error"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}
      </div>
    </div>
  );
}
