import { describe, expect, it } from "vitest";

import { createTabBarVisibilityController } from "./tab-bar-visibility";

describe("the visibility of the tab bar", () => {
  it("is shown when no screen asked for it to be hidden", () => {
    const controller = createTabBarVisibilityController(() => {});

    expect(controller.isHidden).toBe(false);
  });

  it("is hidden while a screen asks for it", () => {
    const controller = createTabBarVisibilityController(() => {});

    controller.hide();

    expect(controller.isHidden).toBe(true);
  });

  it("is shown again when the screen puts its request back", () => {
    const controller = createTabBarVisibilityController(() => {});

    controller.hide();
    controller.show();

    expect(controller.isHidden).toBe(false);
  });

  it("stays hidden while a second screen asks for it", () => {
    const controller = createTabBarVisibilityController(() => {});

    controller.hide();
    controller.hide();
    controller.show();

    expect(controller.isHidden).toBe(true);
  });

  it("survives more requests put back than made", () => {
    const controller = createTabBarVisibilityController(() => {});

    controller.show();
    controller.show();

    expect(controller.isHidden).toBe(false);
  });

  it("keeps the bar hidden while the session hands over to the summary", () => {
    const controller = createTabBarVisibilityController(() => {});

    // The summary asks for the bar before the session puts its request back.
    controller.hide();
    controller.hide();
    controller.show();

    expect(controller.isHidden).toBe(true);

    controller.show();

    expect(controller.isHidden).toBe(false);
  });

  it("tells the owner of the bar about every change", () => {
    const changes: boolean[] = [];
    const controller = createTabBarVisibilityController((isHidden) =>
      changes.push(isHidden),
    );

    controller.hide();
    controller.show();
    controller.show();

    expect(changes).toEqual([true, false, false]);
  });
});
