/**
 * The AIVO onboarding design tokens.
 *
 * The onboarding uses the "Calm Intelligence" language of the landing page:
 * a soft canvas, deep forest green and a single lime accent. The tokens live
 * here so the onboarding screens stay visually consistent with the Web client
 * without depending on a web stylesheet.
 */
export const OnboardingColors = {
  canvas: "#F7F8F3",
  surface: "#FFFFFF",
  forest: "#173B32",
  forestDeep: "#0F2C25",
  lime: "#B7F34A",
  ink: "#14201C",
  muted: "#66736D",
  mist: "#E7F3E6",
  lavender: "#EEEAFB",
  danger: "#D84A4A",
  line: "#DFE3DA",
} as const;

/** The spacing scale of the onboarding screens. */
export const OnboardingSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** The radius scale of the onboarding screens. */
export const OnboardingRadius = {
  sm: 12,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

/**
 * The minimum height of a touch target.
 *
 * 48dp is the smallest target that stays comfortable on a phone.
 */
export const MIN_TOUCH_TARGET = 48;
