import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MissionsWidget } from "./missions-widget";

const getMissions = vi.fn();
const completeMission = vi.fn();

vi.mock("./api", () => ({
  getMissions: () => getMissions(),
  completeMission: (id: string) => completeMission(id),
}));

describe("the error state of the missions widget", () => {
  beforeEach(() => {
    getMissions.mockReset();
    completeMission.mockReset();
  });

  it("never shows the raw message of the failure", async () => {
    getMissions.mockRejectedValue(new Error("Failed to fetch"));

    render(<MissionsWidget />);

    await waitFor(() => {
      expect(screen.getByTestId("missions-widget")).toBeInTheDocument();
    });

    expect(screen.queryByText("Failed to fetch")).not.toBeInTheDocument();
  });

  it("shows the localized copy of the failure", async () => {
    getMissions.mockRejectedValue(new Error("Failed to fetch"));

    render(<MissionsWidget />);

    await waitFor(() => {
      expect(screen.getByTestId("missions-widget")).toBeInTheDocument();
    });

    expect(screen.getByText("Không tải được nhiệm vụ")).toBeInTheDocument();
  });
});
