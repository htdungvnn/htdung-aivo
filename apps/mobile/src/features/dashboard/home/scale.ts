import {
  FeatureRadius,
  FeatureSpacing,
} from "@/constants/feature-scale";

/**
 * The spacing scale of the Home dashboard.
 *
 * The scale is the shared scale of the features, re-exported under the name
 * of the dashboard, so the screen keeps reading the familiar name while
 * there is only one table to change.
 */
export const HomeSpacing = FeatureSpacing;

/**
 * The radius scale of the Home dashboard.
 *
 * The dashboard adds one radius: the card of the dashboard is a large
 * surface, so it carries the biggest radius of the scale.
 */
export const HomeRadius = {
  ...FeatureRadius,
  /** 32 px. The radius of a card of the dashboard. */
  card: FeatureRadius.xxl,
};

/**
 * The minimum height of a touch target.
 *
 * 48dp is the smallest target that stays comfortable on a phone.
 */
export const HOME_MIN_TOUCH_TARGET = 48;

/**
 * The diameter of a ring of the day, in points.
 */
export const HOME_RING_SIZE = 80;

/**
 * The thickness of the stroke of a ring, in points.
 */
export const HOME_RING_STROKE = 8;

/**
 * The diameter of the ring of the AIVO score, in points.
 */
export const HOME_SCORE_RING_SIZE = 64;

/**
 * The thickness of the stroke of the ring of the score, in points.
 */
export const HOME_SCORE_RING_STROKE = 6;
