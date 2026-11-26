import type { FoodScan, FoodScanPolicy, MealType } from "@aivo/types";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useState } from "react";

import type { PaywallReason } from "@aivo/billing-content";

import { usePaywall } from "@/features/billing/hooks/use-paywall";
import { useLocale } from "@/features/settings/locale-provider";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import { useAuth } from "../../auth/hooks/use-auth";
import {
  createMeal,
  getScan,
  getScanPolicy,
  scanFood,
  type MealFoodInput,
} from "../api";
import { prepareFoodPhoto } from "../scan/prepare-photo";

/**
 * A candidate the user can adjust before confirming the meal.
 */
export type EditableCandidate = {
  id: string;
  /**
   * The id of the curated food the candidate resolved to, when there is one.
   *
   * The id is sent back with the confirmation, so the diary takes the
   * nutrition of the meal from the curated library instead of from the
   * client.
   */
  foodId: string | null;
  name: string;
  grams: number;
  amount: { value: number; unit: "GRAM" | "PIECE" | "BOWL" | "PLATE" | "CUP" };
  confidence: FoodScan["confidence"];
};

/**
 * The state of the food scan.
 */
export type FoodScanState = {
  step: "capture" | "confirm";
  scan: FoodScan | null;
  candidates: EditableCandidate[];
  photoUri: string | null;
  isAnalyzing: boolean;
  isSaving: boolean;
  errorMessage: string | null;
  /** The reason of the paywall, when the last analysis was refused by it. */
  paywallReason: PaywallReason | null;
  /**
   * What the plan of the user does with the photo.
   *
   * It is `null` until the server answers: the screen then says nothing
   * about a duration it cannot back.
   */
  policy: FoodScanPolicy | null;
  pickPhoto: (source: "camera" | "library") => Promise<void>;
  analyze: () => Promise<void>;
  changeGrams: (id: string, grams: number) => void;
  removeCandidate: (id: string) => void;
  /**
   * Move the meal to another slot.
   *
   * The user photographs the dish before they know when they will eat it, so
   * the slot is chosen after the analysis, not before it.
   */
  setMealType: (mealType: MealType) => void;
  /** The slot the meal will be logged in. */
  mealType: MealType;
  confirm: () => Promise<boolean>;
  reset: () => void;
};

/**
 * The food scan flow of the mobile app.
 *
 * The hook owns the camera, the photo preparation and the analysis. Nothing
 * is written to the diary before the user confirms the scan.
 */
export function useFoodScan(): FoodScanState {
  const { getToken } = useAuth();
  const { t } = useLocale();
  const failureMessage = useFailureMessage();

  const [step, setStep] = useState<"capture" | "confirm">("capture");
  const [scan, setScan] = useState<FoodScan | null>(null);
  const [candidates, setCandidates] = useState<EditableCandidate[]>([]);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [mealType, setMealType] = useState<MealType>("LUNCH");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [policy, setPolicy] = useState<FoodScanPolicy | null>(null);
  // `read` is stable; the object of the hook is new on every render.
  const { reason: paywallReason, read: readPaywall } = usePaywall();

  /*
   * The policy of the plan is read once, when the screen opens.
   *
   * It tells the screen what happens to the photo before the photo is taken,
   * so the card of the retention never promises a photo the plan drops. A
   * failed read leaves the card silent: the screen says nothing it cannot
   * back.
   */
  useEffect(() => {
    let active = true;

    void (async () => {
      const token = await getToken();
      if (!token) {
        return;
      }

      try {
        const result = await getScanPolicy(token);
        if (active) {
          setPolicy(result);
        }
      } catch {
        // The card stays silent: the scan itself still works.
      }
    })();

    return () => {
      active = false;
    };
  }, [getToken]);

  const pickPhoto = useCallback(async (source: "camera" | "library") => {
    setErrorMessage(null);

    // The camera needs the permission of the camera. It used to ask for the
    // photo library whichever source was picked.
    const permission =
      source === "camera"
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage(t("nutrition.photoPermissionNeeded"));
      return;
    }

    const result =
      source === "camera"
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            quality: 1,
            exif: false,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 1,
            exif: false,
          });

    if (result.canceled) {
      return;
    }

    const asset = result.assets[0];
    if (!asset) {
      return;
    }

    try {
      const prepared = await prepareFoodPhoto(asset.uri);
      setPhotoUri(prepared.uri);
    } catch {
      setErrorMessage(t("nutrition.photoUnreadable"));
    }
  }, [t]);

  const analyze = useCallback(async () => {
    const token = await getToken();
    if (!token || !photoUri) {
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const prepared = await prepareFoodPhoto(photoUri);
      const created = await scanFood(token, prepared.blob);

      /*
       * The scan is read back from the server, so the confirmation always
       * shows the stored analysis and never a guess of the client.
       */
      const result = await getScan(token, created.id);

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
      // The slot of the analysis is the slot the day expects. The
      // confirmation lets the user move it.
      setMealType(result.mealType);
      setStep("confirm");
    } catch (caught) {
      // A locked scan or an exhausted quota is a paywall, not an error.
      if (readPaywall(caught) === null) {
        setErrorMessage(failureMessage(caught, "nutrition.unableToIdentify"));
      }
    } finally {
      setIsAnalyzing(false);
    }
  }, [getToken, photoUri, failureMessage, readPaywall]);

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

  const removeCandidate = useCallback((id: string) => {
    setCandidates((current) =>
      current.filter((candidate) => candidate.id !== id),
    );
  }, []);

  const confirm = useCallback(async (): Promise<boolean> => {
    const token = await getToken();
    if (!token || !scan) {
      return false;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      const foods: MealFoodInput[] = candidates.map((candidate) => ({
        foodId: candidate.foodId ?? undefined,
        name: candidate.name,
        amount: candidate.amount,
        grams: candidate.grams,
      }));

      await createMeal(token, {
        type: mealType,
        scanId: scan.id,
        foods,
      });

      return true;
    } catch (caught) {
      setErrorMessage(failureMessage(caught, "nutrition.unableToLog"));
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [candidates, getToken, scan, mealType, failureMessage]);

  const reset = useCallback(() => {
    setStep("capture");
    setScan(null);
    setCandidates([]);
    setPhotoUri(null);
    setErrorMessage(null);
  }, []);

  return {
    step,
    scan,
    candidates,
    photoUri,
    isAnalyzing,
    isSaving,
    errorMessage,
    paywallReason,
    policy,
    pickPhoto,
    analyze,
    changeGrams,
    removeCandidate,
    setMealType,
    mealType,
    confirm,
    reset,
  };
}
