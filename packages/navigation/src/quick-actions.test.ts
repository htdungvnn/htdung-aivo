import { describe, expect, it } from "vitest";

import { QUICK_ACTIONS, resolveQuickAction } from "./quick-actions";

describe("the quick actions", () => {
  it("are the five actions of the specification", () => {
    expect(QUICK_ACTIONS.map((action) => action.id)).toEqual([
      "start_workout",
      "log_food",
      "capture_food",
      "log_weight",
      "ask_aivo",
    ]);
  });

  it("point at a route inside the app", () => {
    for (const action of QUICK_ACTIONS) {
      expect(action.href.startsWith("/")).toBe(true);
    }
  });

  it("belong to a primary destination", () => {
    for (const action of QUICK_ACTIONS) {
      expect(action.destination).toBeTruthy();
    }
  });
});

describe("resolveQuickAction", () => {
  it("resolves an action by its identifier", () => {
    expect(resolveQuickAction("ask_aivo")?.href).toBe("/coach");
  });

  it("returns null for an unknown action", () => {
    expect(resolveQuickAction("fly_to_the_moon" as never)).toBeNull();
  });
});