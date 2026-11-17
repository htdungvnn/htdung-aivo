/**
 * The colors of the charts of AIVO.
 *
 * Every metric keeps one color on every chart, ring and meter of both
 * clients: the calories are always amber, the protein always blue. A user
 * learns the color once and reads every chart faster, and two series of one
 * chart never share a hue.
 *
 * The brand green stays the color of the body, the metric the goal is about.
 * Every value passes the 3:1 contrast of WCAG 2.1 for graphical objects
 * against the `surface` of its theme (see `chart-colors.test.ts`), and a
 * chart never relies on the color alone: every series is labelled.
 */
import type { ThemeMode } from "./index";

/** The metrics that own a color. */
export type ChartColorRole =
  | "body"
  | "energy"
  | "protein"
  | "carbs"
  | "fat"
  | "workout"
  | "activity"
  | "consistency";

export type ChartPalette = Record<ChartColorRole, string>;

/** The chart colors of the dark theme: bright tones on the navy surface. */
export const darkChartPalette: ChartPalette = {
  body: "#5CE5A4",
  energy: "#FFB454",
  protein: "#6EB6FF",
  carbs: "#F2D16B",
  fat: "#FF8FB1",
  workout: "#B79CFF",
  activity: "#4FD8E0",
  consistency: "#FF9E7A",
};

/** The chart colors of the light theme: deep tones on the white surface. */
export const lightChartPalette: ChartPalette = {
  body: "#05874B",
  energy: "#B35F00",
  protein: "#1F6FC4",
  carbs: "#8A6D00",
  fat: "#C2366B",
  workout: "#6A4BD1",
  activity: "#0A7F87",
  consistency: "#B8461F",
};

/** The chart colors of a theme mode. */
export function chartPaletteFor(mode: ThemeMode): ChartPalette {
  return mode === "light" ? lightChartPalette : darkChartPalette;
}
