import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

/**
 * The GPU of Skia 3.
 *
 * Skia 3 renders with Graphite: Vulkan on Android and Metal on iOS. A device
 * without a GPU Skia can render with still runs the app, but every canvas
 * stays blank, so a chart would show nothing at all and the user would think
 * there is no data.
 */
const HOOK = "src/features/analysis/charts/use-gpu-availability.ts";
const NOTICE = "src/features/analysis/charts/chart-gpu-notice.tsx";
const LINE = "src/features/analysis/charts/aivo-line-chart.tsx";
const BAR = "src/features/analysis/charts/aivo-bar-chart.tsx";

/**
 * Read a file of the Mobile app.
 */
function read(path: string): string {
  return readFileSync(join(process.cwd(), path), "utf8");
}

describe("the charts of the analysis", () => {
  it("reads the state of the GPU of the device", () => {
    const hook = read(HOOK);

    // The client never decides whether a chart may be drawn: it reads the
    // state the native module reports.
    expect(hook).toContain("Skia.gpu");
    expect(hook).toContain("isAvailable");
  });

  it("never draws before the state of the GPU is known", () => {
    const hook = read(HOOK);
    const line = read(LINE);
    const bar = read(BAR);

    // A chart that draws before the answer is known would draw a blank
    // canvas on a device without a GPU.
    expect(hook).toContain("isChecking");
    expect(hook).toContain("canDraw: false");
    expect(line).toContain("useGpuAvailability");
    expect(bar).toContain("useGpuAvailability");
    expect(line).toContain("if (!canDraw)");
    expect(bar).toContain("if (!canDraw)");
  });

  it("does not show the notice before the check has run", () => {
    const line = read(LINE);
    const bar = read(BAR);

    // The notice would flash before the chart on every device, so the chart
    // waits for the answer.
    expect(line).toContain("isChecking ? null");
    expect(bar).toContain("isChecking ? null");
  });

  it("says the chart cannot be drawn, instead of showing an empty box", () => {
    const notice = read(NOTICE);
    const line = read(LINE);

    expect(notice).toContain("analysis.chart.gpuUnavailable");
    expect(line).toContain("ChartGpuNotice");
  });

  it("has the sentence of the notice in both languages", () => {
    expect(vi["analysis.chart.gpuUnavailable"]).toBeTruthy();
    expect(en["analysis.chart.gpuUnavailable"]).toBeTruthy();
  });
});

describe("the native build of the app", () => {
  it("builds for Android API level 26, the level Skia 3 needs", () => {
    const app = read("app.json");

    // The Graphite binaries of Skia 3 are built for API level 26, and Vulkan
    // 1.1 needs it.
    expect(app).toContain("expo-build-properties");
    expect(app).toContain('"minSdkVersion": 26');
  });

  it("does not ask the Play Store for a device with Vulkan", () => {
    const plugin = read("plugins/with-vulkan-optional.js");

    // The library declares Vulkan as required, and the Play Store would then
    // stop serving the app to every device without it.
    expect(plugin).toContain("android.hardware.vulkan.version");
    expect(plugin).toContain('"tools:node": "remove"');
  });
});
