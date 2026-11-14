import { describe, expect, it } from "vitest";

import { cameraSwitchIcon, nextCameraFacing } from "./camera-switch";

describe("the camera switch of a session", () => {
  it("switches to the other camera", () => {
    expect(nextCameraFacing("front")).toBe("back");
    expect(nextCameraFacing("back")).toBe("front");
  });

  it("shows an open camera while the front camera looks at the user", () => {
    expect(cameraSwitchIcon("front")).toBe("camera-reverse-outline");
  });

  it("shows a closed camera while the back camera looks at the user", () => {
    expect(cameraSwitchIcon("back")).toBe("camera-reverse");
  });
});
