import { describe, expect, it } from "vitest";

import { createMemoryNutritionRepository } from "../../../../test/fakes/memory";
import { FoodScanService, toConfidenceLevel } from "./food-scan.service";
import { hashImage } from "./image-hash";
import type {
  FoodVisionResult,
  NutritionVisionProvider,
} from "./food-vision.provider";
import type { MealPhotoStore } from "./meal-photo.store";

const IMAGE_BYTES = new TextEncoder().encode("aivo-test-image");

/**
 * A provider that answers with a fixed result and records the calls.
 */
function createStubProvider(
  result: FoodVisionResult | Error,
): NutritionVisionProvider & {
  calls: number;
} {
  let calls = 0;
  return {
    calls: 0,
    lastModel: "stub-model",
    async analyzeFoodImage() {
      calls += 1;
      (this as { calls: number }).calls = calls;
      if (result instanceof Error) {
        throw result;
      }
      return result;
    },
  } as NutritionVisionProvider & { calls: number };
}

const goodVision: FoodVisionResult = {
  foods: [
    {
      name: "steamed rice",
      localName: "Cơm trắng",
      estimatedAmount: { value: 180, unit: "GRAM" },
      confidence: 0.9,
    },
    {
      name: "grilled pork",
      localName: "Sườn nướng",
      estimatedAmount: { value: 120, unit: "GRAM" },
      confidence: 0.85,
    },
  ],
  mealConfidence: 0.88,
};

function createService(
  provider: NutritionVisionProvider,
  photoStore?: MealPhotoStore,
) {
  const repository = createMemoryNutritionRepository();
  const service = new FoodScanService({
    repository,
    provider,
    confidenceThreshold: 0.75,
    now: () => new Date("2026-11-12T09:00:00.000Z"),
    hashImage,
    photoStore: photoStore ?? null,
  });
  return { repository, service };
}

/**
 * The photo store of the tests.
 */
class InMemoryPhotoStore implements MealPhotoStore {
  readonly objects = new Map<string, { bytes: Uint8Array; mediaType: string }>();

  async put(input: {
    userId: string;
    mealId: string;
    bytes: Uint8Array;
    mediaType: string;
  }): Promise<string> {
    const key = `meals/${input.userId}/${input.mealId}.jpg`;
    this.objects.set(key, { bytes: input.bytes, mediaType: input.mediaType });
    return key;
  }

  async get(input: {
    userId: string;
    key: string;
  }): Promise<{ bytes: Uint8Array; mediaType: string } | null> {
    return this.objects.get(input.key) ?? null;
  }
}

describe("toConfidenceLevel", () => {
  it("reports a high confidence above the threshold", () => {
    expect(toConfidenceLevel(0.9, 0.75)).toBe("HIGH");
  });

  it("asks for a review below the threshold", () => {
    expect(toConfidenceLevel(0.6, 0.75)).toBe("NEEDS_REVIEW");
  });

  it("gives up on a very low confidence", () => {
    expect(toConfidenceLevel(0.2, 0.75)).toBe("UNABLE_TO_ESTIMATE");
  });
});

describe("FoodScanService.analyze", () => {
  it("keeps the photo of the scan", async () => {
    const provider = createStubProvider(goodVision);
    const store = new InMemoryPhotoStore();
    const { service, repository } = createService(provider, store);

    const scan = await service.analyze({
      userId: "user-1",
      imageBytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
      mealType: "LUNCH",
    });

    const stored = await repository.findScanById("user-1", scan.id);
    expect(stored?.imageKey).toBe(`meals/user-1/${scan.id}.jpg`);

    const photo = await store.get({
      userId: "user-1",
      key: stored?.imageKey ?? "",
    });
    expect(photo?.bytes).toEqual(IMAGE_BYTES);
  });

  it("resolves the identified foods into structured nutrition", async () => {
    const provider = createStubProvider(goodVision);
    const { service } = createService(provider);

    const scan = await service.analyze({
      userId: "user-1",
      imageBytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
      mealType: "LUNCH",
    });

    expect(scan.status).toBe("NEEDS_CONFIRMATION");
    expect(scan.candidates).toHaveLength(2);
    expect(scan.candidates[0]).toMatchObject({
      name: "Cơm trắng",
      grams: 180,
      source: "AIVO_CURATED",
      confidence: "HIGH",
    });
    expect(scan.candidates[0]!.nutrition.calories).toBe(234);
    expect(scan.estimatedNutrition.calories).toBe(234 + 288);
  });

  it("does not invent nutrition for a food the library does not know", async () => {
    const provider = createStubProvider({
      foods: [
        {
          name: "mystery dish",
          localName: "món lạ",
          estimatedAmount: { value: 200, unit: "GRAM" },
          confidence: 0.9,
        },
      ],
      mealConfidence: 0.9,
    });
    const { service } = createService(provider);

    const scan = await service.analyze({
      userId: "user-1",
      imageBytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
      mealType: "LUNCH",
    });

    expect(scan.candidates[0]).toMatchObject({ source: "AI_ESTIMATED" });
    expect(scan.candidates[0]!.nutrition.calories).toBe(0);
  });

  it("marks a low confidence analysis as needing a review", async () => {
    const provider = createStubProvider({
      foods: [
        {
          name: "steamed rice",
          localName: "Cơm trắng",
          estimatedAmount: { value: 180, unit: "GRAM" },
          confidence: 0.4,
        },
      ],
      mealConfidence: 0.5,
    });
    const { service } = createService(provider);

    const scan = await service.analyze({
      userId: "user-1",
      imageBytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
      mealType: "LUNCH",
    });

    expect(scan.confidence).toBe("NEEDS_REVIEW");
    expect(scan.candidates[0]!.confidence).toBe("NEEDS_REVIEW");
  });

  it("reports an unusable analysis without inventing a result", async () => {
    const provider = createStubProvider({ foods: [], mealConfidence: 0.2 });
    const { service } = createService(provider);

    const scan = await service.analyze({
      userId: "user-1",
      imageBytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
      mealType: "LUNCH",
    });

    expect(scan.confidence).toBe("UNABLE_TO_ESTIMATE");
    expect(scan.candidates).toHaveLength(0);
  });

  it("reuses the existing scan for the same image", async () => {
    const provider = createStubProvider(goodVision);
    const { service } = createService(provider);

    const first = await service.analyze({
      userId: "user-1",
      imageBytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
      mealType: "LUNCH",
    });
    const second = await service.analyze({
      userId: "user-1",
      imageBytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
      mealType: "DINNER",
    });

    expect(second.id).toBe(first.id);
    expect(provider.calls).toBe(1);
  });

  it("does not share a scan between two users", async () => {
    const provider = createStubProvider(goodVision);
    const { service } = createService(provider);

    await service.analyze({
      userId: "user-1",
      imageBytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
      mealType: "LUNCH",
    });
    await service.analyze({
      userId: "user-2",
      imageBytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
      mealType: "LUNCH",
    });

    expect(provider.calls).toBe(2);
  });

  it("does not leak the provider error to the caller", async () => {
    const provider = createStubProvider(
      new Error(
        "provider failed with the raw image payload: super-secret-photo",
      ),
    );
    const { service } = createService(provider);

    const failure = await service
      .analyze({
        userId: "user-1",
        imageBytes: IMAGE_BYTES,
        mediaType: "image/jpeg",
        mealType: "LUNCH",
      })
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).message).not.toContain("super-secret-photo");
    expect((failure as { code?: string }).code).toBe("NUTRITION_SCAN_FAILED");
  });
});

describe("FoodScanService.getScan", () => {
  it("reports a missing scan", async () => {
    const { service } = createService(createStubProvider(goodVision));

    const failure = await service
      .getScan("user-1", "scan_missing")
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe(
      "NUTRITION_SCAN_NOT_FOUND",
    );
  });

  it("does not let one user read the scan of another user", async () => {
    const provider = createStubProvider(goodVision);
    const { service } = createService(provider);

    const scan = await service.analyze({
      userId: "user-1",
      imageBytes: IMAGE_BYTES,
      mediaType: "image/jpeg",
      mealType: "LUNCH",
    });

    const failure = await service
      .getScan("user-2", scan.id)
      .catch((error: unknown) => error);

    expect((failure as { code?: string }).code).toBe(
      "NUTRITION_SCAN_NOT_FOUND",
    );
  });
});
