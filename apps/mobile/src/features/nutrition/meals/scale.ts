/**
 * The scale of the Meals destination.
 *
 * The Meals destination carries the deep forest field of the app, so it
 * shares the scale of the forest field with the Home page, the Plan page and
 * the AI assistant.
 *
 * The destination names two radii of its own, because the cards of the
 * design of the brand are rounder than the panels of the rest of the app: a
 * card of the Meals is a step larger and the chip of a filter is a pill.
 */

import {
  FOREST_MIN_TOUCH_TARGET,
  ForestRadius,
  ForestSpacing,
} from "@/constants/forest-scale";

/** The spacing scale of the Meals destination. */
export const MealsSpacing = ForestSpacing;

/** The radius scale of the Meals destination. */
export const MealsRadius = {
  ...ForestRadius,
  /** 28 px. The radius of a card of the Meals destination. */
  card: 28,
  /** 20 px. The radius of a row inside a card. */
  row: 20,
  /** 16 px. The radius of a chip of a filter. */
  chip: 16,
};

/** The minimum height of a touch target of the Meals destination. */
export const MEALS_MIN_TOUCH_TARGET = FOREST_MIN_TOUCH_TARGET;
