import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/src/lib/api";

import { BodyInfoScreen } from "./body-info-screen";

const getProfileBody = vi.fn();
const saveProfileBody = vi.fn();

vi.mock("./api", () => ({
  getProfileBody: () => getProfileBody(),
  saveProfileBody: (input: unknown) => saveProfileBody(input),
}));

const legacy = {
  age: null,
  physiologicalProfile: null,
  heightCm: null,
  weightKg: null,
  units: "METRIC",
  nutrition: null,
  hasPlan: true,
};

const target = {
  dailyCalories: 1850,
  proteinGrams: 110,
  fatGrams: 60,
  carbohydrateGrams: 200,
};

const saveButton = () => screen.getByRole("button", { name: "Lưu và tính lại" });

describe("the body details screen", () => {
  beforeEach(() => {
    getProfileBody.mockReset();
    saveProfileBody.mockReset();
  });

  it("shows a legacy profile with no target and a disabled save", async () => {
    getProfileBody.mockResolvedValue(legacy);

    render(<BodyInfoScreen />);

    expect(await screen.findByTestId("body-target")).toHaveTextContent(
      "Chưa có mục tiêu dinh dưỡng",
    );
    expect(screen.getByLabelText(/Tuổi/)).toHaveValue(null);
    expect(saveButton()).toBeDisabled();
    expect(screen.getByTestId("body-hint")).toHaveTextContent("Hãy điền đủ");
  });

  it("saves the four values in cm and kg and shows the new target", async () => {
    getProfileBody.mockResolvedValue(legacy);
    saveProfileBody.mockResolvedValue({
      ...legacy,
      age: 28,
      physiologicalProfile: "FEMALE",
      heightCm: 165,
      weightKg: 58,
      nutrition: target,
    });
    const user = userEvent.setup();

    render(<BodyInfoScreen />);
    await user.type(await screen.findByLabelText(/Tuổi/), "28");
    await user.click(screen.getByRole("radio", { name: "Nữ" }));
    await user.type(screen.getByLabelText(/Chiều cao/), "165");
    await user.type(screen.getByLabelText(/Cân nặng/), "58");
    await user.click(saveButton());

    expect(saveProfileBody).toHaveBeenCalledWith({
      age: 28,
      physiologicalProfile: "FEMALE",
      heightCm: 165,
      weightKg: 58,
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Đã lưu. Mục tiêu của bạn đã được tính lại.",
    );
    expect(screen.getByTestId("body-target")).toHaveTextContent(
      /1\.850 kcal · 110 g protein/,
    );
  });

  it("says the target waits for the plan when there is no plan", async () => {
    getProfileBody.mockResolvedValue({
      ...legacy,
      age: 28,
      physiologicalProfile: "MALE",
      heightCm: 170,
      weightKg: 65,
    });
    saveProfileBody.mockResolvedValue({
      ...legacy,
      age: 28,
      physiologicalProfile: "MALE",
      heightCm: 170,
      weightKg: 65,
      hasPlan: false,
    });
    const user = userEvent.setup();

    render(<BodyInfoScreen />);
    await user.click(await screen.findByRole("button", { name: "Lưu và tính lại" }));

    expect(await screen.findByTestId("body-saved")).toHaveTextContent(
      "Mục tiêu sẽ có khi bạn hoàn tất kế hoạch",
    );
  });

  it("converts imperial input to kilograms", async () => {
    getProfileBody.mockResolvedValue({ ...legacy, units: "IMPERIAL" });
    saveProfileBody.mockResolvedValue({ ...legacy, units: "IMPERIAL" });
    const user = userEvent.setup();

    render(<BodyInfoScreen />);
    await user.type(await screen.findByLabelText(/Tuổi/), "30");
    await user.click(screen.getByRole("radio", { name: "Nam" }));
    await user.type(screen.getByLabelText(/Chiều cao/), "68");
    await user.type(screen.getByLabelText(/Cân nặng/), "132");
    await user.click(saveButton());

    const sent = saveProfileBody.mock.calls[0]![0] as {
      heightCm: number;
      weightKg: number;
    };
    expect(sent.weightKg).toBeCloseTo(59.87, 1);
    expect(sent.heightCm).toBeCloseTo(172.7, 1);
  });

  it("shows a localized message and no raw text on a 400", async () => {
    getProfileBody.mockResolvedValue({
      ...legacy,
      age: 28,
      physiologicalProfile: "FEMALE",
      heightCm: 165,
      weightKg: 58,
    });
    saveProfileBody.mockRejectedValue(
      new ApiError("INVALID_REQUEST", "zod: raw backend text"),
    );
    const user = userEvent.setup();

    render(<BodyInfoScreen />);
    await user.click(await screen.findByRole("button", { name: "Lưu và tính lại" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Có giá trị nằm ngoài khoảng cho phép.",
    );
    expect(document.body.textContent).not.toContain("raw backend text");
  });

  it("falls back to the save failure copy on a network error", async () => {
    getProfileBody.mockResolvedValue({
      ...legacy,
      age: 28,
      physiologicalProfile: "FEMALE",
      heightCm: 165,
      weightKg: 58,
    });
    saveProfileBody.mockRejectedValue(new Error("socket hang up"));
    const user = userEvent.setup();

    render(<BodyInfoScreen />);
    await user.click(await screen.findByRole("button", { name: "Lưu và tính lại" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Không lưu được thông tin cơ thể.",
    );
    expect(document.body.textContent).not.toContain("socket hang up");
  });

  it("shows an error state with a retry when the load fails", async () => {
    getProfileBody.mockRejectedValueOnce(new Error("boom"));
    getProfileBody.mockResolvedValueOnce(legacy);
    const user = userEvent.setup();

    render(<BodyInfoScreen />);

    expect(
      await screen.findByText("Không tải được thông tin cơ thể."),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("boom");

    await user.click(screen.getByRole("button", { name: "Thử lại" }));

    expect(await screen.findByTestId("body-target")).toBeInTheDocument();
    expect(getProfileBody).toHaveBeenCalledTimes(2);
  });

  it("sends one request on a double click", async () => {
    getProfileBody.mockResolvedValue({
      ...legacy,
      age: 28,
      physiologicalProfile: "FEMALE",
      heightCm: 165,
      weightKg: 58,
    });
    saveProfileBody.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();

    render(<BodyInfoScreen />);
    const button = await screen.findByRole("button", { name: "Lưu và tính lại" });
    await user.dblClick(button);

    expect(saveProfileBody).toHaveBeenCalledTimes(1);
  });
});
