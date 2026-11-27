import type { Ionicons } from "@expo/vector-icons";

import type { ExerciseId } from "@aivo/types";

/**
 * The icon of every exercise.
 *
 * The catalogue of `@aivo/coach-content` says what an exercise is and how
 * hard it is, but it never says which glyph draws it: the name of a glyph
 * belongs to the icon set of the client, the way the icon of a sample
 * message of the coach belongs to the Mobile app.
 *
 * The map is total, so a new exercise of the catalogue has to be given an
 * icon before the screen can show it: the compiler refuses the missing one.
 */
export const EXERCISE_ICONS: Record<
  ExerciseId,
  keyof typeof Ionicons.glyphMap
> = {
  SQUAT: "accessibility",
  LUNGE: "walk",
  GLUTE_BRIDGE: "bed",
  HIP_HINGE: "swap-horizontal",
  WALL_SIT: "albums",
  CALF_RAISE: "arrow-up-circle",
  PUSH_UP: "fitness",
  KNEE_PUSH_UP: "fitness",
  SHOULDER_PRESS: "barbell",
  LATERAL_RAISE: "people",
  BICEP_CURL: "body",
  PLANK: "body",
  SIT_UP: "moon",
  SUPERMAN: "flash",
  TRICEP_DIP: "tablet-portrait",
  INVERTED_ROW: "albums",
  SINGLE_LEG_GLUTE_BRIDGE: "bed",
  FARMER_CARRY: "bag-handle",
  TORSO_TWIST: "sync",
  JUMPING_JACK: "flash-outline",
  HIGH_KNEES: "footsteps",
  PLANK_SHOULDER_TAP: "hand-left",
};
