/**
 * The scale every feature of the Mobile app shares.
 *
 * The spacing and the radius of the design system used to be copied into the
 * theme file of every feature, so a change to the scale had to be applied
 * six times and the six copies could drift apart.
 *
 * The scale lives here instead. A feature theme re-exports it under its own
 * name, so a screen keeps reading `CoachSpacing.lg` while there is only one
 * table to change.
 *
 * The values come from section 3.4 and section 3.5 of `docs/features/ui-ux/README.md`.
 */

/** The spacing scale of the features. */
export const FeatureSpacing = {
  /** 4 px. */
  xs: 4,
  /** 8 px. */
  sm: 8,
  /** 12 px. */
  md: 12,
  /** 16 px. */
  lg: 16,
  /** 24 px. */
  xl: 24,
  /** 32 px. */
  xxl: 32,
} as const;

/** The radius scale of the features. */
export const FeatureRadius = {
  /** 4 px. */
  xs: 4,
  /** 8 px. */
  sm: 8,
  /** 12 px. */
  md: 12,
  /** 16 px. */
  lg: 16,
  /** 24 px. */
  xl: 24,
  /** 32 px. */
  xxl: 32,
  /** A pill, a circular button. */
  pill: 999,
} as const;
