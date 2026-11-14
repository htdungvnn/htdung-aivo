import { describe, expect, it } from "vitest";

import type { PoseFrame } from "./engine";
import { createPoseEngine, toLandmarks } from "./pose.engine";

describe("the pose engine", () => {
  it("publishes the landmarks of the body", () => {
    const engine = createPoseEngine();
    const frames: PoseFrame[] = [];

    void engine.start((frame) => frames.push(frame));

    engine.publish({
      landmarks: [
        { x: 0.1, y: 0.2, z: 0.3, visibility: 0.9 },
        { x: 0.4, y: 0.5, z: 0.6 },
      ],
    });

    expect(frames).toHaveLength(1);
    expect(frames[0]?.landmarks).toEqual([
      { x: 0.1, y: 0.2, z: 0.3, visibility: 0.9 },
      { x: 0.4, y: 0.5, z: 0.6, visibility: 1 },
    ]);
  });

  it("publishes a frame without a pose when the body is not visible", () => {
    const engine = createPoseEngine();
    const frames: PoseFrame[] = [];

    void engine.start((frame) => frames.push(frame));

    engine.publish({ landmarks: [] });

    expect(frames).toHaveLength(1);
    expect(frames[0]?.landmarks).toBeNull();
  });

  it("ignores a detection that arrives before the session starts", () => {
    const engine = createPoseEngine();
    const frames: PoseFrame[] = [];

    engine.publish({ landmarks: [{ x: 0.1, y: 0.2, z: 0.3 }] });

    expect(frames).toHaveLength(0);
    expect(engine.status()).toBe("idle");
  });

  it("ignores a detection that arrives after the session stopped", () => {
    const engine = createPoseEngine();
    const frames: PoseFrame[] = [];

    void engine.start((frame) => frames.push(frame));
    void engine.stop();

    engine.publish({ landmarks: [{ x: 0.1, y: 0.2, z: 0.3 }] });

    expect(frames).toHaveLength(0);
    expect(engine.status()).toBe("idle");
  });

  it("reports the status of the engine", async () => {
    const engine = createPoseEngine();

    expect(engine.status()).toBe("idle");

    await engine.start(() => undefined);

    expect(engine.status()).toBe("running");
  });

  it("gives a full visibility to a landmark that has none", () => {
    const landmarks = toLandmarks([{ x: 0.1, y: 0.2, z: 0.3 }]);

    expect(landmarks).toEqual([{ x: 0.1, y: 0.2, z: 0.3, visibility: 1 }]);
  });
});
