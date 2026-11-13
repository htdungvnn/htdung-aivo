import { describe, expect, it } from "vitest";

import {
  confidenceLabels,
  emptyDiaryNotice,
  mealTypeLabels,
  noRecommendationNotice,
  nutritionSourceLabels,
  portionUnitLabel,
  planInfeasibleNotice,
  recommendationReasonLabels,
  scanFailedNotice,
} from "./index";

describe("the nutrition labels", () => {
  it("translates the label of a meal slot", () => {
    expect(mealTypeLabels("vi").BREAKFAST).toBe("Bữa sáng");
    expect(mealTypeLabels("en").BREAKFAST).toBe("Breakfast");
  });

  it("translates the label of a nutrition source", () => {
    expect(nutritionSourceLabels("vi").AI_ESTIMATED).toBe("Ước tính bởi AI");
    expect(nutritionSourceLabels("en").AI_ESTIMATED).toBe("AI estimate");
  });

  it("translates the label of a confidence level", () => {
    expect(confidenceLabels("vi").HIGH).toBe("Độ tin cậy cao");
    expect(confidenceLabels("en").HIGH).toBe("High confidence");
  });

  it("translates the reason a recommendation fits", () => {
    expect(recommendationReasonLabels("vi").HIGH_PROTEIN).toBe("Giàu đạm");
    expect(recommendationReasonLabels("en").HIGH_PROTEIN).toBe("High protein");
  });
});

describe("the nutrition notices", () => {
  it("translates every notice", () => {
    const notices = [
      noRecommendationNotice,
      planInfeasibleNotice,
      scanFailedNotice,
      emptyDiaryNotice,
    ] as const;

    for (const notice of notices) {
      expect(notice("vi"), notice.name).not.toBe(notice("en"));
      expect(notice("vi"), notice.name).toBeTruthy();
    }
  });

  it("writes the empty diary notice in Vietnamese", () => {
    expect(emptyDiaryNotice("vi")).toContain("ảnh");
  });
});

describe("portionUnitLabel", () => {
  it("keeps the gram unit in both languages", () => {
    expect(portionUnitLabel("GRAM", "vi")).toBe("g");
    expect(portionUnitLabel("GRAM", "en")).toBe("g");
  });

  it("translates the other units", () => {
    expect(portionUnitLabel("PIECE", "vi")).not.toBe(
      portionUnitLabel("PIECE", "en"),
    );
    expect(portionUnitLabel("BOWL", "vi")).toBe("bát");
    expect(portionUnitLabel("PLATE", "vi")).toBe("đĩa");
    expect(portionUnitLabel("CUP", "vi")).toBe("ly");
  });

  it("falls back to the default locale", () => {
    expect(portionUnitLabel("PIECE")).toBe("miếng");
  });
});
