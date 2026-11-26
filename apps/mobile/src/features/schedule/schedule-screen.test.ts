import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * The schedule screen of the Mobile app.
 *
 * The screen cannot be rendered in this environment: the test setup runs in
 * Node, without a renderer. The test therefore reads the source of the
 * screen and of its components, and it locks the contract the screen has to
 * keep: one title, one status chip, a "Why?" disclosure, a confirmation
 * before a skip and an undo after it.
 */
const SCREEN = "src/features/schedule/screens/schedule-today-screen.tsx";
const TIMELINE = "src/features/schedule/components/schedule-timeline.tsx";
const SHEET = "src/features/schedule/components/skip-confirm-sheet.tsx";
const NOTICE = "src/features/schedule/components/undo-notice.tsx";
const PLAN = "src/features/plan/components/plan-of-day.tsx";
const PANEL = "src/features/schedule/components/schedule-progress-panel.tsx";
const BANNER = "src/features/schedule/components/schedule-conflict-banner.tsx";

describe("the schedule row of the mobile app", () => {
  const source = readFileSync(join(process.cwd(), SCREEN), "utf8");
  const timeline = readFileSync(join(process.cwd(), TIMELINE), "utf8");

  it("shows the title, the status and the actions, and nothing more", () => {
    // The status is a chip, not a line of its own.
    expect(timeline).toContain("itemStatusKey(item.status)");
    // The kind of the activity is gone: the title already says it.
    expect(timeline).not.toContain("itemTypeKey(item.type)");
  });

  it("keeps the reason of the activity behind a disclosure", () => {
    expect(timeline).toContain('t("schedule.action.why")');
    expect(timeline).toContain("schedule-why-");
  });

  it("confirms a skip before it runs", () => {
    expect(source).toContain("SkipConfirmSheet");
    expect(source).toContain("skipReplacesWorkout");
    // The reason only opens the sheet; the sheet runs the skip.
    expect(source).toContain("setPendingSkip({ item, reason })");
  });

  it("offers the undo of a skip", () => {
    expect(source).toContain("UndoNotice");
    expect(source).toContain("SCHEDULE_UNDO_WINDOW_MS");
    expect(source).toContain("undoSkip");
  });

  it("draws the day as one timeline", () => {
    expect(source).toContain("ScheduleTimeline");
    // The share of the day is a formula of the engine, not of the screen.
    expect(source).toContain("ScheduleProgressPanel");
  });
});

describe("the progress panel of the day", () => {
  const source = readFileSync(join(process.cwd(), PANEL), "utf8");

  it("takes the share of the day from the engine", () => {
    expect(source).toContain("scheduleDayProgress");
    // The panel never counts an activity of its own.
    expect(source).not.toContain("completedItems +");
  });

  it("shows the energy of the day from the balance of the server", () => {
    expect(source).toContain("energy.consumed");
    expect(source).toContain("energy.remaining");
    expect(source).toContain("energy.burn");
  });
});

describe("the banner of the conflicts", () => {
  const source = readFileSync(join(process.cwd(), BANNER), "utf8");

  it("says when the clash sits and offers the engine", () => {
    expect(source).toContain("stitch.schedule.conflict.detail");
    expect(source).toContain("stitch.schedule.conflict.autoFix");
  });
});

describe("the confirmation of a skip", () => {
  const source = readFileSync(join(process.cwd(), SHEET), "utf8");

  it("says what happens to the day before the change", () => {
    expect(source).toContain('t("schedule.skip.confirmWarning")');
    expect(source).toContain('t("schedule.skip.confirmPlain")');
  });

  it("offers the two ways out", () => {
    expect(source).toContain('t("schedule.skip.confirm")');
    expect(source).toContain('t("schedule.skip.cancel")');
  });
});

describe("the undo of a skip", () => {
  const source = readFileSync(join(process.cwd(), NOTICE), "utf8");

  it("goes away by itself", () => {
    expect(source).toContain("setTimeout");
    expect(source).toContain("durationMs");
  });
});

describe("the plan of the day of the mobile app", () => {
  const source = readFileSync(join(process.cwd(), PLAN), "utf8");

  it("shows the same row as the schedule screen", () => {
    expect(source).toContain("itemStatusKey(item.status)");
    expect(source).toContain('t("schedule.action.why")');
    // The kind of the activity is gone here too.
    expect(source).not.toContain("itemTypeKey(item.type)");
  });
});
