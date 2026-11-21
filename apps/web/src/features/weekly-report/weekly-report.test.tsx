import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { WeeklyReport } from "@aivo/types";

import { WeeklyReportList } from "./weekly-report-list";
import { WeeklyReportScreen } from "./weekly-report-screen";

const getWeeklyReports = vi.fn();
const getWeeklyReport = vi.fn();
const getLatestWeeklyReport = vi.fn();

vi.mock("./api", () => ({
  getWeeklyReports: () => getWeeklyReports(),
  getWeeklyReport: (id: string) => getWeeklyReport(id),
  getLatestWeeklyReport: () => getLatestWeeklyReport(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

const report: WeeklyReport = {
  id: "report-1",
  userId: "user-1",
  periodStart: "2026-11-02",
  periodEnd: "2026-11-08",
  timezone: "Asia/Ho_Chi_Minh",
  depth: "FULL",
  status: "GENERATED",
  emailStatus: "NOT_SCHEDULED",
  overview: [
    {
      id: "workout.sessions",
      value: 3,
      unit: "sessions",
      state: "VALUE",
      target: 4,
      comparison: {
        previous: 2,
        absoluteChange: 1,
        percentageChange: 50,
        direction: "up",
      },
    },
    {
      id: "nutrition.calories",
      value: null,
      unit: "kcal",
      state: "NO_DATA",
      target: 2000,
      comparison: null,
    },
  ],
  goal: {
    type: "weight_loss",
    startWeightKg: 78,
    currentWeightKg: 76.5,
    targetWeightKg: 72,
    progressPercent: 0.2,
    weekStartWeightKg: 77,
    weekAverageWeightKg: 76.8,
    previousWeekAverageWeightKg: 77.2,
  },
  workout: {
    completedSessions: 3,
    plannedSessions: 4,
    completionRate: 0.75,
    durationMinutes: 180,
    averageDurationMinutes: 60,
    trainingLoad: 240,
    topMuscleGroups: [],
    missedSessions: 1,
    progression: [],
    load: null,
  },
  nutrition: {
    averageCalories: null,
    targetCalories: 2000,
    averageProteinGrams: null,
    targetProteinGrams: 120,
    loggedDays: 0,
    expectedDays: 7,
    daysWithinCalorieTarget: null,
    daysReachingProteinTarget: null,
    calorieAdherence: null,
    proteinAdherence: null,
    mealPhotos: [],
  },
  activity: {
    tracked: false,
    steps: null,
    averageDailySteps: null,
    dailyStepTarget: null,
    activeMinutes: null,
    activeCalories: null,
  },
  recovery: {
    state: "insufficient_data",
    averageSleepMinutes: null,
    sleepTargetMinutes: 480,
    restDays: 2,
    missingInputs: ["sleep", "soreness", "energy"],
  },
  missions: {
    completedMissions: 12,
    totalMissions: 21,
    completionRate: 0.57,
    perfectDays: 3,
    earnedXp: 240,
    previousEarnedXp: 180,
    currentStreak: 5,
    longestStreak: 9,
  },
  body: {
    sampleCount: 2,
    dataCompleteness: 0.3,
    averageBodyFatPercent: null,
    averageWaistCm: null,
  },
  trends: [],
  content: {
    headline: { key: "engineCopy.headline.workouts", vars: { count: 3 } },
    summary: [
      { key: "engineCopy.summary.workouts", vars: { count: 3 } },
    ],
    insights: [
      {
        kind: "TRAINING",
        priority: 1,
        title: { key: "engineCopy.insight.trainingImproved.title" },
        message: {
          key: "engineCopy.insight.trainingImproved.message",
          vars: { count: 3, diff: 1 },
        },
        evidence: [],
      },
    ],
    highlight: null,
    improvementArea: null,
    nextWeekFocus: [
      { kind: "PROTEIN", target: 120, unit: "g", days: 7 },
    ],
  },
  score: {
    score: 78,
    components: [
      { id: "workout", value: 0.75, weight: 0.35 },
      { id: "nutrition", value: null, weight: 0.25 },
    ],
  },
  isFirstReport: false,
  generatedAt: "2026-11-09T02:00:00.000Z",
  aiGeneratedAt: null,
  emailedAt: null,
  createdAt: "2026-11-09T02:00:00.000Z",
  updatedAt: "2026-11-09T02:00:00.000Z",
};

describe("the history of the weekly reports", () => {
  beforeEach(() => {
    getWeeklyReports.mockReset();
    getLatestWeeklyReport.mockReset();
    getLatestWeeklyReport.mockResolvedValue(null);
  });

  it("opens on the report of the week that just ended", async () => {
    getWeeklyReports.mockResolvedValue({ reports: [] });
    getLatestWeeklyReport.mockResolvedValue({
      ...report,
      content: {
        ...report.content,
        headline: { key: "engineCopy.headline.workouts", vars: { count: 3 } },
      },
    });

    render(<WeeklyReportList />);

    await waitFor(() => {
      expect(screen.getByTestId("weekly-report-latest")).toBeInTheDocument();
    });

    expect(screen.getByText("Một tuần với 3 buổi tập")).toBeInTheDocument();
  });

  it("keeps the history when the latest report cannot be read", async () => {
    getWeeklyReports.mockResolvedValue({
      reports: [
        {
          id: "report-1",
          periodStart: "2026-11-02",
          periodEnd: "2026-11-08",
          headline: { key: "engineCopy.headline.workouts", vars: { count: 3 } },
          completionRate: 0.57,
          score: 78,
          generatedAt: "2026-11-09T02:00:00.000Z",
        },
      ],
    });
    getLatestWeeklyReport.mockRejectedValue(new Error("boom"));

    render(<WeeklyReportList />);

    await waitFor(() => {
      expect(screen.getByTestId("weekly-report-list")).toBeInTheDocument();
    });

    expect(screen.queryByTestId("weekly-report-latest")).not.toBeInTheDocument();
  });

  it("shows an empty state when no report exists", async () => {
    getWeeklyReports.mockResolvedValue({ reports: [] });

    render(<WeeklyReportList />);

    await waitFor(() => {
      expect(screen.getByTestId("weekly-report-empty")).toBeInTheDocument();
    });
  });

  it("lists the reports that exist", async () => {
    getWeeklyReports.mockResolvedValue({
      reports: [
        {
          id: "report-1",
          periodStart: "2026-11-02",
          periodEnd: "2026-11-08",
          headline: { key: "engineCopy.headline.workouts", vars: { count: 3 } },
          completionRate: 0.57,
          score: 78,
          generatedAt: "2026-11-09T02:00:00.000Z",
        },
      ],
    });

    render(<WeeklyReportList />);

    await waitFor(() => {
      expect(screen.getByTestId("weekly-report-list")).toBeInTheDocument();
    });

    expect(screen.getByText("Một tuần với 3 buổi tập")).toBeInTheDocument();
    expect(screen.getByText("78/100")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("2026-11-02");
  });

  it("writes the week of the latest report as short dates", async () => {
    getWeeklyReports.mockResolvedValue({ reports: [] });
    getLatestWeeklyReport.mockResolvedValue(report);

    render(<WeeklyReportList />);

    await waitFor(() => {
      expect(screen.getByTestId("weekly-report-latest")).toBeInTheDocument();
    });

    expect(screen.getByTestId("weekly-report-latest").textContent).toContain(
      "Tuần 02/11 – 08/11",
    );
  });

  it("shows the failure when the history cannot be read", async () => {
    getWeeklyReports.mockRejectedValue(new Error("boom"));

    render(<WeeklyReportList />);

    await waitFor(() => {
      expect(screen.getByText("Không tải được báo cáo tuần")).toBeInTheDocument();
    });
  });
});

describe("the weekly report of a week", () => {
  beforeEach(() => {
    getWeeklyReport.mockReset();
  });

  it("shows the report the API returned", async () => {
    getWeeklyReport.mockResolvedValue(report);

    render(<WeeklyReportScreen reportId="report-1" />);

    await waitFor(() => {
      expect(screen.getByTestId("weekly-report-score")).toBeInTheDocument();
    });

    expect(screen.getByText("Một tuần với 3 buổi tập")).toBeInTheDocument();
    expect(screen.getByText("78")).toBeInTheDocument();
    expect(screen.getByTestId("weekly-report-insight")).toBeInTheDocument();
    expect(screen.getByTestId("weekly-report-next-week")).toBeInTheDocument();
  });

  it("names the parts of the score and the week in the language of the visitor", async () => {
    getWeeklyReport.mockResolvedValue(report);

    render(<WeeklyReportScreen reportId="report-1" />);

    await waitFor(() => {
      expect(screen.getByTestId("weekly-report-score")).toBeInTheDocument();
    });

    const scoreSection = screen.getByTestId("weekly-report-score");

    expect(scoreSection.textContent).toContain("Tập luyện");
    expect(scoreSection.textContent).toContain("Dinh dưỡng");
    expect(scoreSection.textContent).not.toContain("workout");
    expect(screen.getByText("Tuần 02/11 – 08/11")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("2026-11-02");
  });

  it("shows a missing metric as missing and never as a zero", async () => {
    getWeeklyReport.mockResolvedValue(report);

    render(<WeeklyReportScreen reportId="report-1" />);

    await waitFor(() => {
      expect(screen.getByTestId("weekly-report-overview")).toBeInTheDocument();
    });

    const overview = screen.getByTestId("weekly-report-overview");

    expect(overview.textContent).toContain("Chưa có dữ liệu");
    expect(overview.textContent).not.toContain("0 kcal");
  });

  it("shows the failure when the report cannot be read", async () => {
    getWeeklyReport.mockRejectedValue(new Error("missing"));

    render(<WeeklyReportScreen reportId="report-1" />);

    await waitFor(() => {
      expect(screen.getByText("Không tải được báo cáo tuần")).toBeInTheDocument();
    });
  });

  it("offers the full report to the Free plan without hiding the week", async () => {
    getWeeklyReport.mockResolvedValue({ ...report, depth: "BASIC" });

    render(<WeeklyReportScreen reportId="report-1" />);

    await waitFor(() => {
      expect(screen.getByTestId("weekly-report-depth")).toBeInTheDocument();
    });

    // The report of the Free plan is never refused: the streak, the score
    // and the summary stay.
    expect(screen.getByTestId("weekly-report-score")).toBeInTheDocument();
    expect(screen.getByText("Một tuần với 3 buổi tập")).toBeInTheDocument();
  });

  it("never offers the full report to a plan that carries it", async () => {
    getWeeklyReport.mockResolvedValue(report);

    render(<WeeklyReportScreen reportId="report-1" />);

    await waitFor(() => {
      expect(screen.getByTestId("weekly-report-score")).toBeInTheDocument();
    });

    expect(screen.queryByTestId("weekly-report-depth")).not.toBeInTheDocument();
  });
});
