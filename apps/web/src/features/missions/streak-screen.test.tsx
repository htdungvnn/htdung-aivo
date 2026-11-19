import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { StreakScreen } from "./streak-screen";

const getStreak = vi.fn();
const getStreakCalendar = vi.fn();

vi.mock("./api", () => ({
  getStreak: () => getStreak(),
  getStreakCalendar: () => getStreakCalendar(),
}));

function streakOf(currentStreak: number) {
  return {
    streak: {
      currentStreak,
      longestStreak: 12,
      totalSuccessfulDays: 20,
      streakFreezeCount: 1,
    },
    level: { level: 2, title: "BEGINNER", lifetimeXp: 300 },
    nextMilestone: null,
  };
}

describe("sharing the streak", () => {
  const writeText = vi.fn();

  beforeEach(() => {
    getStreakCalendar.mockResolvedValue({ days: [] });
    writeText.mockReset();
    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: undefined,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("copies an invite with the streak and the public link only", async () => {
    getStreak.mockResolvedValue(streakOf(5));
    const user = userEvent.setup();
    // `userEvent.setup` installs a clipboard of its own, so the spy is
    // installed after it.
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(<StreakScreen />);
    await user.click(await screen.findByTestId("streak-share"));

    expect(writeText).toHaveBeenCalledTimes(1);
    const message = writeText.mock.calls[0]?.[0] as string;
    expect(message).toContain("5 ngày liên tiếp");
    expect(message).toContain(
      "https://web.aivo.website/?utm_source=share&utm_medium=streak",
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Đã sao chép lời mời.",
    );
  });

  it("uses the share sheet of the browser when there is one", async () => {
    getStreak.mockResolvedValue(streakOf(3));
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: share,
    });
    const user = userEvent.setup();

    render(<StreakScreen />);
    await user.click(await screen.findByTestId("streak-share"));

    expect(share).toHaveBeenCalledTimes(1);
    expect(writeText).not.toHaveBeenCalled();
  });

  it("offers nothing to share before the first day of a streak", async () => {
    getStreak.mockResolvedValue(streakOf(0));

    render(<StreakScreen />);

    expect(await screen.findByTestId("streak-current")).toBeInTheDocument();
    expect(screen.queryByTestId("streak-share")).not.toBeInTheDocument();
  });
});
