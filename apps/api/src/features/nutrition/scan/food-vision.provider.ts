import type { PortionUnit } from "@aivo/types";

/**
 * The boundary between the nutrition domain and the AI inference.
 *
 * The domain never talks to Workers AI directly: it asks a
 * `NutritionVisionProvider` what it sees in the photo. That keeps the model
 * choice, the prompt and the provider credentials on the server side, and it
 * lets the tests replace the inference with a recorded contract.
 */

/** A food the model believes it saw. */
export type VisionFoodCandidate = {
  /** The name of the food, in the language the model answered in. */
  name: string;
  /** The Vietnamese name of the food, when the model could name it. */
  localName: string | null;
  estimatedAmount: {
    value: number;
    unit: PortionUnit;
  };
  /** The confidence of the identification, between 0 and 1. */
  confidence: number;
};

/** What the model found in the photo. */
export type FoodVisionResult = {
  foods: VisionFoodCandidate[];
  /** The confidence of the meal as a whole, between 0 and 1. */
  mealConfidence: number;
};

/** The image the provider analyses. */
export type FoodImage = {
  /** The image, encoded as a base64 data URI. */
  imageBase64: string;
  /** The media type of the image, for example `image/jpeg`. */
  mediaType: string;
};

/**
 * The AI inference the nutrition domain depends on.
 */
export interface NutritionVisionProvider {
  /**
   * Identify the foods in a photo.
   *
   * The provider must return only what it can see: the foods and their
   * estimated portions. The nutrition values are resolved from the curated
   * library afterwards, never by the model.
   */
  analyzeFoodImage(
    image: FoodImage,
    /** The owner of the request, for the usage log. Never sent to a model. */
    userId?: string | null,
  ): Promise<FoodVisionResult>;

  /**
   * The identifier of the model that produced the last analysis.
   *
   * It is stored with the scan so that the quality of a model can be measured
   * after the fact.
   */
  readonly lastModel: string | null;
}
