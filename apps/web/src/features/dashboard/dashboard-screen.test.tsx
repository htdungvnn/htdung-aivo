import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DashboardResponse } from "@aivo/types";

import { Dashboard } from "./dashboard-screen";

const getDashboard = vi.fn();
const getTrial = vi.fn();

vi.mock("@/src/features/billing/api", () => ({
  getTrial: () => getTrial(),
}));

vi.mock("./api", () => ({
  DASHBOARD_PERIODS: ["7d", "30d"],
  getDashboard: (period: string) => getDashboard(period),
}));

const weightSeries = {
  id: "body.weight",
  labelKey: "engineCopy.series.body.weight",
  unit: "kg",
  points: [
    { timestamp: "2026-11-12", value: 76.5 },
    { timestamp: "2026-11-13", value: 76 },
  ],
};

const movingAverageSeries = {
  id: "body.weight_ma7",
  labelKey: "engineCopy.series.body.weight_ma7",
  unit: "kg",
  points: [
    { timestamp: "2026-11-12", value: 76.75 },
    { timestamp: "2026-11-13", value: 76.5 },
  ],
};

const dashboard: DashboardResponse = {
  date: "2026-11-14",
  period: "30d",
  from: "2026-10-16",
  to: "2026-11-14",
  state: "partial",
  widgets: {
    brief: "ready",
    activity: "empty",
    calories: "ready",
    workout: "empty",
    nutrition: "ready",
    goal: "ready",
    body: "ready",
    insights: "ready",
    recommendations: "ready",
    score: "ready",
  },
  today: {
    activity: {
      state: "empty",
      steps: null,
      stepGoal: 8000,
      stepsTracked: false,
      progress: null,
      comparison: null,
    },
    calories: {
      state: "ready",
      consumedCalories: 1800,
      calorieTarget: 2200,
      remainingCalories: 400,
      progress: 0.82,
      comparison: null,
    },
    workout: {
      state: "empty",
      minutes: null,
      sessions: 0,
      plannedSessions: 4,
      progress: null,
      comparison: null,
    },
    nutrition: {
      state: "ready",
      progress: 0.6,
      macros: [
        { id: "protein", consumed: 60, target: 120, progress: 0.5 },
        { id: "carbohydrates", consumed: 200, target: 250, progress: 0.8 },
        { id: "fat", consumed: 50, target: 70, progress: 0.71 },
      ],
    },
  },
  goal: {
    type: "weight_loss",
    progressPercent: 0.4,
    startWeightKg: 80,
    currentWeightKg: 76,
    targetWeightKg: 70,
    confidence: "medium",
  },
  body: {
    metric: "weight",
    availableMetrics: ["weight", "bmi"],
    currentValue: 76,
    values: {
      weight: 76,
      bmi: 24.8,
    },
    unit: "kg",
    change: -1,
    changePercent: -1.3,
    trend: "down",
    series: weightSeries,
    movingAverageSeries,
    sampleCount: 2,
    dataCompleteness: 0.3,
    confidence: "medium",
  },
  activity: {
    stepGoal: 8000,
    stepsToday: null,
    stepsTracked: false,
    sessionsSeries: {
      id: "activity.sessions",
      labelKey: "engineCopy.series.workout.sessions",
      unit: "sessions",
      points: [
        { timestamp: "2026-11-12", value: 1 },
        { timestamp: "2026-11-13", value: 0 },
      ],
    },
    sessionsToday: 0,
    previousSessions: 2,
    sessionsTrend: "stable",
  },
  workout: {
    sessionsThisWeek: 3,
    minutesThisWeek: 150,
    plannedSessionsThisWeek: 4,
    completionRate: 0.75,
    previousSessionsThisWeek: 2,
    goalMet: false,
    frequencySeries: {
      id: "workout.sessions_week",
      labelKey: "engineCopy.series.workout.sessions_week",
      unit: "sessions",
      points: [{ timestamp: "2026-11-09", value: 3 }],
    },
    durationSeries: {
      id: "workout.duration",
      labelKey: "engineCopy.series.workout.duration",
      unit: "min",
      points: [{ timestamp: "2026-11-12", value: 45 }],
    },
    confidence: "medium",
  },
  nutrition: {
    consumedCalories: 1800,
    calorieTarget: 2200,
    remainingCalories: 400,
    macros: [
      { id: "protein", consumed: 60, target: 120, progress: 0.5 },
      { id: "carbohydrates", consumed: 200, target: 250, progress: 0.8 },
      { id: "fat", consumed: 50, target: 70, progress: 0.71 },
    ],
    caloriesSeries: {
      id: "nutrition.calories",
      labelKey: "engineCopy.series.nutrition.calories",
      unit: "kcal",
      points: [
        { timestamp: "2026-11-12", value: 1800 },
        { timestamp: "2026-11-13", value: 2000 },
      ],
    },
    proteinSeries: {
      id: "nutrition.protein",
      labelKey: "engineCopy.series.nutrition.protein",
      unit: "g",
      points: [{ timestamp: "2026-11-12", value: 60 }],
    },
    calorieAdherence: 0.5,
    proteinAdherence: 0.5,
    trackedDays: 2,
    expectedDays: 30,
    confidence: "low",
  },
  brief: [
    {
      kind: "workout_consistency_up",
      values: { current: 3, previous: 2, unit: "sessions" },
    },
  ],
  insights: [
    {
      id: "protein-adherence-low",
      category: "nutrition",
      type: "attention",
      title: { key: "engineCopy.analysis.protein.title" },
      message: {
        key: "engineCopy.analysis.protein.message",
        vars: { percent: 50 },
      },
      evidence: [
        { metric: "nutrition.protein_adherence", current: 50, unit: "percent" },
      ],
      priority: 80,
      createdAt: "2026-11-14T12:00:00.000Z",
    },
  ],
  recommendations: [
    {
      id: "add-protein",
      kind: "add_protein",
      route: "nutrition",
      values: { current: 60, unit: "g" },
    },
    {
      id: "ask-coach",
      kind: "ask_coach",
      route: "coach",
      values: {},
    },
  ],
  nextAction: {
    kind: "start_workout",
    href: "/plan/workout",
    values: { current: 45, unit: "minutes" },
    targetId: "session-1",
  },
  score: {
    score: 72,
    components: [
      { id: "workout", value: 1 },
      { id: "nutrition", value: 0.82 },
      { id: "consistency", value: 0.75 },
    ],
    state: "ready",
  },
  recoveryState: "ready",
  updatedAt: "2026-11-14T12:00:00.000Z",
};

describe("the dashboard", () => {
  beforeEach(() => {
    getDashboard.mockReset();
    getDashboard.mockResolvedValue(dashboard);
    getTrial.mockReset();
    getTrial.mockResolvedValue({
      eligible: false,
      active: false,
      startedAt: null,
      endsAt: null,
      daysRemaining: null,
      trialDays: 7,
    });
  });

  /** How long a test waits for the trial chip, which loads after the page. */
  const CHIP_WAIT = { timeout: 5000 };

  it("reminds the user of the running trial, linking to the subscription", async () => {
    getTrial.mockResolvedValue({
      eligible: false,
      active: true,
      startedAt: "2026-11-10T00:00:00.000Z",
      endsAt: "2026-11-17T00:00:00.000Z",
      daysRemaining: 5,
      trialDays: 7,
    });
    render(<Dashboard />);

    // The chip reads the trial after the dashboard itself, so a busy machine
    // can take more than the default second to render it.
    const chip = await screen.findByTestId("trial-chip", {}, CHIP_WAIT);

    expect(chip).toHaveTextContent("Đang dùng thử AIVO Pro · còn 5 ngày");
    expect(chip).toHaveAttribute("href", "/profile/subscription");
    expect(chip).toHaveAttribute("data-urgent", "false");
  });

  it("emphasizes the chip in the last two days", async () => {
    getTrial.mockResolvedValue({
      eligible: false,
      active: true,
      startedAt: null,
      endsAt: null,
      daysRemaining: 2,
      trialDays: 7,
    });
    render(<Dashboard />);

    expect(
      await screen.findByTestId("trial-chip", {}, CHIP_WAIT),
    ).toHaveAttribute("data-urgent", "true");
  });

  it("shows no chip without a trial, and stays silent when the read fails", async () => {
    render(<Dashboard />);
    await screen.findByTestId("dashboard-today");
    expect(screen.queryByTestId("trial-chip")).toBeNull();

    getTrial.mockRejectedValue(new Error("offline"));
    render(<Dashboard />);
    await waitFor(() => expect(getTrial).toHaveBeenCalledTimes(2));
    expect(screen.queryByTestId("trial-chip")).toBeNull();
    expect(screen.queryByTestId("dashboard-error-notice")).toBeNull();
  });

  it("shows the day as three rings", async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-today")).toBeTruthy();
    });

    // The default locale of AIVO is Vietnamese, so the thousands are
    // separated with a dot.
    expect(screen.getByTestId("dashboard-ring-calories").textContent).toContain(
      "1.800",
    );
    expect(
      screen.getByTestId("dashboard-ring-nutrition").getAttribute("aria-valuenow"),
    ).toBe("60");
    // A workout without minutes is missing, never a zero.
    expect(
      screen.getByTestId("dashboard-ring-workout").getAttribute("aria-valuenow"),
    ).toBeNull();
  });

  it("never shows steps, which AIVO has no source for", async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-today")).toBeTruthy();
    });

    expect(screen.queryByTestId("dashboard-steps-note")).toBeNull();
    expect(screen.queryByTestId("dashboard-card-activity")).toBeNull();
  });

  it("no longer shows the recommended actions", async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-today")).toBeTruthy();
    });

    expect(screen.queryByTestId("dashboard-recommendations")).toBeNull();
  });

  it("shows the brief as a sentence in the language of the visitor", async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-brief-item").textContent).toBe(
        "Bạn tập 3 buổi trong tuần này, nhiều hơn 2 buổi tuần trước.",
      );
    });
  });

  it("shows the score and what shaped it", async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-score").textContent).toContain("72");
    });

    expect(
      screen
        .getByTestId("dashboard-score-components-nutrition")
        .getAttribute("aria-valuenow"),
    ).toBe("82");
  });

  it("keeps the history out of the day", async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-today")).toBeTruthy();
    });

    expect(screen.queryByTestId("dashboard-progress")).toBeNull();
    expect(screen.queryByRole("button", { name: "1 tuần" })).toBeNull();
  });

  it("reads a week of history by default", async () => {
    render(<Dashboard view="history" />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-progress")).toBeTruthy();
    });

    expect(getDashboard).toHaveBeenCalledWith("7d");
    expect(screen.queryByTestId("dashboard-today")).toBeNull();
  });

  it("shows the macros against their targets in the history", async () => {
    render(<Dashboard view="history" />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-macros")).toBeTruthy();
    });

    expect(
      screen.getByTestId("dashboard-macros-protein").textContent,
    ).toContain("60 / 120 g");
  });

  it("asks the server again when the period changes", async () => {
    const user = userEvent.setup();

    render(<Dashboard view="history" />);

    await waitFor(() => {
      expect(getDashboard).toHaveBeenCalledWith("7d");
    });

    await user.click(screen.getByRole("button", { name: "1 tháng" }));

    await waitFor(() => {
      expect(getDashboard).toHaveBeenCalledWith("30d");
    });
  });

  it("shows a missing value instead of a zero", async () => {
    getDashboard.mockResolvedValue({
      ...dashboard,
      body: {
        ...dashboard.body,
        currentValue: null,
        values: { weight: null, bmi: null },
      },
      score: { ...dashboard.score, score: null },
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getAllByText("Chưa có dữ liệu").length).toBeGreaterThan(0);
    });
  });

  it("shows the error state when the server fails", async () => {
    getDashboard.mockRejectedValue(new Error("Network down"));

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText("Không tải được bảng điều khiển")).toBeTruthy();
    });
  });

  it("keeps the dashboard visible while a new period loads", async () => {
    const user = userEvent.setup();

    render(<Dashboard view="history" />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-progress")).toBeTruthy();
    });

    // The request of the new period never settles, so the screen stays in
    // the loading state.
    getDashboard.mockReturnValue(new Promise(() => {}));

    await user.click(screen.getByRole("button", { name: "1 tháng" }));

    await waitFor(() => {
      expect(getDashboard).toHaveBeenCalledWith("30d");
    });

    // The previous period stays on the screen instead of a full-page
    // spinner, so the user does not lose the context.
    expect(screen.getByTestId("dashboard-progress")).toBeTruthy();
    expect(screen.queryByText("Đang tải bảng điều khiển...")).toBeNull();
  });

  it("marks the dashboard as busy while a new period loads", async () => {
    const user = userEvent.setup();

    render(<Dashboard view="history" />);

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-progress")).toBeTruthy();
    });

    getDashboard.mockReturnValue(new Promise(() => {}));

    await user.click(screen.getByRole("button", { name: "1 tháng" }));

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-busy")).toBeTruthy();
    });
  });
});
