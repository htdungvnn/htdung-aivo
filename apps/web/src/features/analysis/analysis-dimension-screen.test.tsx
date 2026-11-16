import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AnalysisDimensionScreen } from "./analysis-dimension-screen";

const readAnalysisDimension = vi.fn();

vi.mock("./api", () => ({
  ANALYSIS_PERIODS: ["7d", "30d", "3m", "6m", "1y"],
  readAnalysisDimension: (dimension: string, period: string) =>
    readAnalysisDimension(dimension, period),
}));

const bodyDomain = {
  from: "2026-10-16",
  to: "2026-11-14",
  body: {
    currentWeightKg: 76,
    startingWeightKg: 77,
    targetWeightKg: 72,
    weightChangeKg: -1,
    weightChangePercent: -1.3,
    bmi: 24.5,
    weightMovingAverageKg: 76.5,
    weightTrend: {
      direction: "down" as const,
      absoluteChange: -1,
      percentageChange: -1.3,
      sampleCount: 3,
      confidence: "medium" as const,
    },
    weightSeries: {
      id: "body.weight",
      label: "Weight",
      unit: "kg",
      points: [{ timestamp: "2026-11-12", value: 76 }],
    },
    weightMovingAverageSeries: {
      id: "body.weight_ma7",
      label: "7-day average",
      unit: "kg",
      points: [{ timestamp: "2026-11-12", value: 76.5 }],
    },
    dataCompleteness: 0.3,
    sampleCount: 3,
    confidence: "medium" as const,
  },
};

describe("the screen of a dimension of the analysis", () => {
  beforeEach(() => {
    readAnalysisDimension.mockReset();
    readAnalysisDimension.mockResolvedValue(bodyDomain);
  });

  it("asks the server for the dimension of the route", async () => {
    render(<AnalysisDimensionScreen dimension="body" />);

    await waitFor(() => {
      expect(readAnalysisDimension).toHaveBeenCalledWith("body", "30d");
    });
  });

  it("shows the metrics of the dimension", async () => {
    render(<AnalysisDimensionScreen dimension="body" />);

    await waitFor(() => {
      // The default locale of AIVO is Vietnamese, so the decimal separator
      // of the weight is a comma.
      expect(screen.getByText("76,0 kg")).toBeTruthy();
    });
  });

  it("refuses a dimension it does not know", async () => {
    render(<AnalysisDimensionScreen dimension="unknown" />);

    await waitFor(() => {
      expect(readAnalysisDimension).not.toHaveBeenCalled();
    });

    expect(screen.getByText("Không tải được dữ liệu phân tích")).toBeTruthy();
  });

  it("shows the error state when the server fails", async () => {
    readAnalysisDimension.mockRejectedValue(new Error("Network down"));

    render(<AnalysisDimensionScreen dimension="body" />);

    await waitFor(() => {
      expect(screen.getByText("Không tải được dữ liệu phân tích")).toBeTruthy();
    });
  });
});
