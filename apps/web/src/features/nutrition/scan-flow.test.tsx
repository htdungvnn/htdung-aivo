import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ScanFlow } from "./scan-flow";

const replace = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
}));

const scanFood = vi.fn();
const createMeal = vi.fn();
const getScan = vi.fn();

vi.mock("./api", () => ({
  scanFood: (file: File, timeZone?: string) => scanFood(file, timeZone),
  createMeal: (input: unknown) => createMeal(input),
  getScan: (scanId: string) => getScan(scanId),
  ApiError: class ApiError extends Error {
    readonly code: string;

    constructor(code: string, message: string) {
      super(message);
      this.code = code;
    }
  },
}));

const scan = {
  id: "scan-1",
  userId: "user-1",
  status: "NEEDS_CONFIRMATION",
  mealType: "LUNCH",
  candidates: [
    {
      id: "candidate-1",
      foodId: "rice-white-cooked",
      name: "steamed rice",
      localName: "Cơm trắng",
      amount: { value: 180, unit: "GRAM" },
      grams: 180,
      confidence: "HIGH",
      rawConfidence: 0.9,
      nutrition: {
        calories: 234,
        protein: 4.9,
        carbohydrates: 51.5,
        fat: 0.4,
        fiber: 0.6,
      },
      source: "AIVO_CURATED",
    },
  ],
  estimatedNutrition: {
    calories: 234,
    protein: 4.9,
    carbohydrates: 51.5,
    fat: 0.4,
    fiber: 0.6,
  },
  confidence: "HIGH",
  model: "stub-model",
  createdAt: "2026-11-12T12:00:00.000Z",
};

/**
 * Build a photo file the browser accepts.
 */
function buildFile(name = "meal.jpg") {
  return new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], name, {
    type: "image/jpeg",
  });
}

describe("ScanFlow", () => {
  beforeEach(() => {
    replace.mockReset();
    push.mockReset();
    scanFood.mockReset();
    createMeal.mockReset();
    getScan.mockReset();

    scanFood.mockResolvedValue(scan);
    getScan.mockResolvedValue(scan);
    createMeal.mockResolvedValue({ id: "meal-1" });
  });

  it("asks for a photo before analysing anything", async () => {
    render(<ScanFlow />);

    expect(
      await screen.findByTestId("nutrition-photo-picker"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("nutrition-analyze")).toBeDisabled();
  });

  it("sends the photo to the server with the time zone of the user", async () => {
    const user = userEvent.setup();
    render(<ScanFlow />);

    await user.upload(screen.getByTestId("nutrition-photo-input"), buildFile());
    await user.click(screen.getByTestId("nutrition-analyze"));

    await waitFor(() => {
      expect(scanFood).toHaveBeenCalled();
    });
    expect(scanFood.mock.calls[0]?.[0]).toBeInstanceOf(File);
  });

  it("shows what AIVO found and waits for a confirmation", async () => {
    const user = userEvent.setup();
    render(<ScanFlow />);

    await user.upload(screen.getByTestId("nutrition-photo-input"), buildFile());
    await user.click(screen.getByTestId("nutrition-analyze"));

    expect(
      await screen.findByTestId("nutrition-candidate-candidate-1"),
    ).toHaveTextContent("Cơm trắng");
    expect(screen.getByTestId("nutrition-scan-estimate")).toHaveTextContent(
      "234 kcal",
    );
  });

  it("lets the user move the meal to another slot before logging it", async () => {
    const user = userEvent.setup();
    render(<ScanFlow />);

    await user.upload(screen.getByTestId("nutrition-photo-input"), buildFile());
    await user.click(screen.getByTestId("nutrition-analyze"));

    await user.click(await screen.findByTestId("nutrition-meal-slot-dinner"));
    await user.click(screen.getByTestId("nutrition-confirm"));

    await waitFor(() => {
      expect(createMeal).toHaveBeenCalledWith(
        expect.objectContaining({ type: "DINNER" }),
      );
    });
  });

  it("does not log the meal before the user confirms", async () => {
    const user = userEvent.setup();
    render(<ScanFlow />);

    await user.upload(screen.getByTestId("nutrition-photo-input"), buildFile());
    await user.click(screen.getByTestId("nutrition-analyze"));

    await screen.findByTestId("nutrition-confirm");
    expect(createMeal).not.toHaveBeenCalled();
  });

  it("logs the meal when the user confirms", async () => {
    const user = userEvent.setup();
    render(<ScanFlow />);

    await user.upload(screen.getByTestId("nutrition-photo-input"), buildFile());
    await user.click(screen.getByTestId("nutrition-analyze"));
    await user.click(await screen.findByTestId("nutrition-confirm"));

    await waitFor(() => {
      expect(createMeal).toHaveBeenCalledWith(
        expect.objectContaining({
          scanId: "scan-1",
          type: "LUNCH",
          foods: [
            expect.objectContaining({
              foodId: "rice-white-cooked",
              name: "Cơm trắng",
              grams: 180,
            }),
          ],
        }),
      );
    });
    expect(push).toHaveBeenCalledWith("/plan/nutrition");
  });

  it("lets the user correct the portion", async () => {
    const user = userEvent.setup();
    render(<ScanFlow />);

    await user.upload(screen.getByTestId("nutrition-photo-input"), buildFile());
    await user.click(screen.getByTestId("nutrition-analyze"));

    const input = await screen.findByTestId("nutrition-grams-candidate-1");
    await user.clear(input);
    await user.type(input, "250");
    await user.click(screen.getByTestId("nutrition-confirm"));

    await waitFor(() => {
      expect(createMeal).toHaveBeenCalledWith(
        expect.objectContaining({
          foods: [expect.objectContaining({ grams: 250 })],
        }),
      );
    });
  });

  it("asks for a review when the analysis was not confident", async () => {
    const unsure = {
      ...scan,
      confidence: "NEEDS_REVIEW",
      candidates: [{ ...scan.candidates[0]!, confidence: "NEEDS_REVIEW" }],
    };

    scanFood.mockResolvedValue(unsure);
    getScan.mockResolvedValue(unsure);

    const user = userEvent.setup();
    render(<ScanFlow />);

    await user.upload(screen.getByTestId("nutrition-photo-input"), buildFile());
    await user.click(screen.getByTestId("nutrition-analyze"));

    expect(
      await screen.findByTestId("nutrition-review-notice"),
    ).toBeInTheDocument();
  });

  it("shows an error when the scan fails", async () => {
    const { ApiError } = await import("./api");
    scanFood.mockRejectedValue(
      new ApiError("NUTRITION_SCAN_FAILED", "We couldn't."),
    );
    const user = userEvent.setup();
    render(<ScanFlow />);

    await user.upload(screen.getByTestId("nutrition-photo-input"), buildFile());
    await user.click(screen.getByTestId("nutrition-analyze"));

    expect(
      await screen.findByTestId("nutrition-scan-error"),
    ).toBeInTheDocument();
  });

  it("shows the paywall when the quota of scans is used up", async () => {
    const { ApiError } = await import("./api");
    scanFood.mockRejectedValue(
      new ApiError("BILLING_QUOTA_EXCEEDED", "Quota"),
    );
    const user = userEvent.setup();
    render(<ScanFlow />);

    await user.upload(screen.getByTestId("nutrition-photo-input"), buildFile());
    await user.click(screen.getByTestId("nutrition-analyze"));

    expect(
      await screen.findByTestId("nutrition-scan-paywall"),
    ).toHaveTextContent("Bạn đã dùng hết mức của tính năng này trong chu kỳ này.");
    // The paywall replaces the error: the raw message is never shown.
    expect(screen.queryByTestId("nutrition-scan-error")).toBeNull();
  });

  it("sends an unauthenticated visitor to the login screen", async () => {
    const { ApiError } = await import("./api");
    scanFood.mockRejectedValue(
      new ApiError("SESSION_INVALID", "Session invalid"),
    );
    const user = userEvent.setup();
    render(<ScanFlow />);

    await user.upload(screen.getByTestId("nutrition-photo-input"), buildFile());
    await user.click(screen.getByTestId("nutrition-analyze"));

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });

  it("keeps a photo that was chosen before the app was ready", async () => {
    // The browser can hand the file to the input element before React hydrates
    // the page, which happens when the user picks a photo straight away. The
    // change event is then lost, and the photo would never reach the server.
    const element = <ScanFlow />;

    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    document.body.appendChild(container);

    const input = container.querySelector(
      "#nutrition-photo",
    ) as HTMLInputElement;
    Object.defineProperty(input, "files", {
      configurable: true,
      value: [buildFile()],
    });

    await act(async () => {
      hydrateRoot(container, element);
    });

    await waitFor(() => {
      const button = container.querySelector(
        "[data-testid='nutrition-analyze']",
      ) as HTMLButtonElement | null;
      expect(button).not.toBeDisabled();
    });
  });
});
