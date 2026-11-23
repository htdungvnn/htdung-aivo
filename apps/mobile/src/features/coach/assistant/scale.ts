/**
 * The scale of the AI assistant of AIVO.
 *
 * The assistant carries the deep forest field of the app, so it shares the
 * scale of the forest field with the Home page and the Plan page.
 *
 * The assistant names two radii of its own, because its rows are denser than
 * the cards around them: a row of the chat is a step smaller than a card of
 * the forest field and the icon of a row is a step smaller again.
 */

import {
  FOREST_MIN_TOUCH_TARGET,
  ForestRadius,
  ForestSpacing,
} from "@/constants/forest-scale";

/** The spacing scale of the assistant. */
export const AssistantSpacing = ForestSpacing;

/** The radius scale of the assistant. */
export const AssistantRadius = {
  ...ForestRadius,
  /** 16 px. The radius of a card of the assistant. */
  card: ForestRadius.lg,
  /** 12 px. The radius of a row of the chat. */
  row: ForestRadius.md,
  /** 8 px. The radius of the icon of a row. */
  icon: ForestRadius.sm,
};

/** The minimum height of a touch target of the assistant. */
export const ASSISTANT_MIN_TOUCH_TARGET = FOREST_MIN_TOUCH_TARGET;
