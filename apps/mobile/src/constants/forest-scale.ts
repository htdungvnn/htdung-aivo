/**
 * The scale of the forest field.
 *
 * The Home page and the Plan page carry the same deep forest field, so they
 * share one scale of spacing and one scale of radius. The scale lives in the
 * neutral layer of the app, so the two features never import from one
 * another.
 *
 * The values come from the shared scale of the features, so a card of the
 * forest field has the same shape as a panel of the rest of the app.
 */

import { FeatureRadius, FeatureSpacing } from "@/constants/feature-scale";

/** The spacing scale of the forest field. */
export const ForestSpacing = FeatureSpacing;

/** The radius scale of the forest field. */
export const ForestRadius = {
  ...FeatureRadius,
  /** 24 px. The radius of a card of the forest field. */
  card: FeatureRadius.xl,
  /** 32 px. The radius of the pill of the floating navigation. */
  pill: FeatureRadius.xxl,
};

/**
 * The minimum height of a touch target of the forest field.
 *
 * 48 dp is the smallest target that stays comfortable on a phone.
 */
export const FOREST_MIN_TOUCH_TARGET = 48;
