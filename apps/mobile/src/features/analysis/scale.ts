/**
 * The scale of the analysis.
 *
 * The analysis is the second view of the AI assistant, so it shares the
 * scale of the forest field with the Home page and the Plan page.
 *
 * The analysis names three radii of its own, because a report is denser than
 * the page around it: a card of the report is a card of the forest field, a
 * tile inside a card is a step smaller and the smallest block is the chip of
 * a badge.
 */

import {
  FOREST_MIN_TOUCH_TARGET,
  ForestRadius,
  ForestSpacing,
} from "@/constants/forest-scale";

/** The spacing scale of the analysis. */
export const AnalysisSpacing = ForestSpacing;

/** The radius scale of the analysis. */
export const AnalysisRadius = {
  ...ForestRadius,
  /** 16 px. The radius of a card of the report. */
  card: ForestRadius.lg,
  /** 12 px. The radius of a tile inside a card. */
  tile: ForestRadius.md,
};

/** The minimum height of a touch target of the analysis. */
export const ANALYSIS_MIN_TOUCH_TARGET = FOREST_MIN_TOUCH_TARGET;
