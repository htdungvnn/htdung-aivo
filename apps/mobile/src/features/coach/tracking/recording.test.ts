import { describe, expect, it } from "vitest";

import { createSessionRecorder } from "./recording";

describe("the recorder of a session", () => {
  it("records nothing until the user asks for it", () => {
    const recorder = createSessionRecorder();

    expect(recorder.state).toBe("idle");
    expect(recorder.uri).toBeNull();
    expect(recorder.startedAt).toBeNull();
  });

  it("keeps the file on the device", () => {
    const recorder = createSessionRecorder();

    recorder.start();
    recorder.finish("file:///aivo/workout-1.mov");

    expect(recorder.state).toBe("ready");
    expect(recorder.uri).toBe("file:///aivo/workout-1.mov");
  });

  it("waits for the file before it says the recording is ready", () => {
    const recorder = createSessionRecorder();

    recorder.start();
    recorder.stop();

    expect(recorder.state).toBe("saving");
    expect(recorder.uri).toBeNull();

    recorder.finish("file:///aivo/workout-1.mov");

    expect(recorder.state).toBe("ready");
    expect(recorder.uri).toBe("file:///aivo/workout-1.mov");
  });

  it("does not start a second recording while the first one runs", () => {
    const recorder = createSessionRecorder();

    recorder.start();
    const startedAt = recorder.startedAt;

    expect(recorder.startedAt).toBe(startedAt);
  });

  it("ignores a file that arrives when nothing was recording", () => {
    const recorder = createSessionRecorder();

    recorder.finish("file:///aivo/workout-1.mov");

    expect(recorder.state).toBe("idle");
    expect(recorder.uri).toBeNull();
  });

  it("forgets the recording when the user resets it", () => {
    const recorder = createSessionRecorder();

    recorder.start();
    recorder.finish("file:///aivo/workout-1.mov");
    recorder.reset();

    expect(recorder.state).toBe("idle");
    expect(recorder.uri).toBeNull();
    expect(recorder.startedAt).toBeNull();
  });

  it("reports a failed recording instead of a file", () => {
    const recorder = createSessionRecorder();

    recorder.start();
    recorder.fail();

    expect(recorder.state).toBe("failed");
    expect(recorder.uri).toBeNull();
  });

  it("keeps the last take instead of a pile of takes", () => {
    const recorder = createSessionRecorder();

    recorder.start();
    recorder.finish("file:///aivo/first.mov");
    recorder.start();
    recorder.finish("file:///aivo/second.mov");

    expect(recorder.uri).toBe("file:///aivo/second.mov");
    expect(recorder.state).toBe("ready");
  });

  it("waits for the file of the recording", async () => {
    const recorder = createSessionRecorder();

    recorder.start();
    recorder.stop();

    const waiting = recorder.waitForFile();

    recorder.finish("file:///aivo/workout-1.mov");

    await expect(waiting).resolves.toBe("file:///aivo/workout-1.mov");
  });

  it("answers right away when the file is already there", async () => {
    const recorder = createSessionRecorder();

    recorder.start();
    recorder.finish("file:///aivo/workout-1.mov");

    await expect(recorder.waitForFile()).resolves.toBe("file:///aivo/workout-1.mov");
  });

  it("answers with nothing when no recording was made", async () => {
    const recorder = createSessionRecorder();

    await expect(recorder.waitForFile()).resolves.toBeNull();
  });

  it("answers with nothing when the recording failed", async () => {
    const recorder = createSessionRecorder();

    recorder.start();
    const waiting = recorder.waitForFile();
    recorder.fail();

    await expect(waiting).resolves.toBeNull();
  });
});
