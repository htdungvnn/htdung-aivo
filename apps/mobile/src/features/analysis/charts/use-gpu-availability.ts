import { useEffect, useState } from "react";

/**
 * Whether the device can draw with the GPU.
 *
 * Skia 3 renders with Graphite: Vulkan on Android and Metal on iOS. A device
 * without a GPU Skia can render with still runs the app, but every canvas
 * stays blank, so the charts of the analysis would show nothing at all.
 *
 * The hook reads the state of the GPU once and tells the charts whether they
 * may draw. It never decides what a chart shows: it only says whether the
 * device can draw it.
 *
 * The check runs on the JavaScript thread because the app reads it once, when
 * the screen appears. A canvas that is drawn anyway stays blank, which is
 * worse than a chart that says it cannot be drawn.
 */
export type GpuAvailability = {
  /** True while the state of the GPU is being read. */
  isChecking: boolean;
  /**
   * True when the device can draw with the GPU.
   *
   * False on a device without Vulkan 1.1 on Android, and false while the
   * state is still being read, because a chart must not draw before the
   * answer is known.
   */
  canDraw: boolean;
};

/**
 * The state of the GPU before the check has run.
 *
 * A chart must not draw before the answer is known, but it must not say it
 * cannot be drawn either: the check has not refused anything yet.
 */
const UNKNOWN: GpuAvailability = { isChecking: true, canDraw: false };

/**
 * Whether the device can draw with the GPU.
 */
export function useGpuAvailability(): GpuAvailability {
  const [state, setState] = useState<GpuAvailability>(UNKNOWN);

  useEffect(() => {
    let active = true;

    /**
     * The state of the GPU.
     *
     * The import is dynamic because Skia is a native module: it is not
     * available in the test environment and in the exporter of the server,
     * where the module is never loaded.
     */
    const read = async () => {
      try {
        const { Skia } = await import("react-native-skia");

        if (!active) {
          return;
        }

        // The native module always reports the state of the GPU. The web
        // build has no GPU backend and draws on the CPU, so a missing
        // backend is not a device that cannot draw.
        const gpu = Skia.gpu as { isAvailable?: boolean } | undefined;
        setState({ isChecking: false, canDraw: gpu?.isAvailable ?? true });
      } catch {
        if (!active) {
          return;
        }
        // A device that cannot load Skia cannot draw a chart either.
        setState({ isChecking: false, canDraw: false });
      }
    };

    void read();

    return () => {
      active = false;
    };
  }, []);

  return state;
}
