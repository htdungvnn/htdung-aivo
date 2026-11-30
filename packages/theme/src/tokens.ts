/**
 * The AIVO design tokens.
 *
 * The web and the mobile clients draw the same product, so they read the
 * same palette from here instead of each keeping its own copy. The values
 * come from the Stitch login designs.
 */

export const colors = {
  /** The page background. */
  background: "#141313",
  /** The raised card that holds the form. */
  surfaceContainerLow: "#181818",
  /** A control that sits on top of the card. */
  surface: "#212121",
  /** The pressed state of a control. */
  surfaceContainer: "#272727",
  /** A control that needs to stand out from its neighbours. */
  surfaceContainerHigh: "#2a2a2a",
  /** The strongest surface, used for borders and dividers. */
  surfaceContainerHighest: "#353434",
  /** The darkest surface, used behind a primary button. */
  surfaceContainerLowest: "#0F0F0F",
  /** The dimmed input background. */
  surfaceDim: "#121212",

  /** The primary content colour. */
  onSurface: "#e5e2e1",
  /** The secondary content colour. */
  onSurfaceVariant: "#c4c7c8",
  /** The tertiary content colour, used for the legal links. */
  onPrimaryContainer: "#636565",

  /** The accent. The product marks and the primary button use it. */
  primary: "#ffffff",
  /** The content drawn on top of the accent. */
  onPrimary: "#2f3131",
  /** The content drawn on top of the accent in a dark scheme. */
  onPrimaryContainerLight: "#f1f1f1",

  /** The border colour. */
  outline: "#303030",
  /** The divider between two sections. */
  outlineVariant: "#444748",

  /** The error colour. */
  error: "#EF4444",
  /** The error text on top of the error container. */
  onError: "#FFFFFF",
  /** The error container. */
  errorContainer: "#93000a",
  /** The error text on top of the error container. */
  onErrorContainer: "#FCA5A5",

  /** The success colour. */
  success: "#22C55E",
  /** The warning colour. */
  warning: "#F59E0B",
  /** The information colour. */
  info: "#3B82F6",

  /** The brand accent used for the logo and the social actions. */
  brand: "#F97316",
  /** The lighter end of the brand gradient. */
  brandLight: "#FB923C",
} as const;

export const radii = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/**
 * The type scale, taken from the Stitch designs.
 *
 * `fontFamily` is omitted on purpose: the clients use their own system
 * font stack, which reads better than a web font on each platform.
 */
export const typography = {
  headlineSm: { fontSize: 24, lineHeight: 32, fontWeight: "600" },
  headlineMd: { fontSize: 28, lineHeight: 36, fontWeight: "700" },
  headlineLg: { fontSize: 32, lineHeight: 40, fontWeight: "700" },
  titleMd: { fontSize: 20, lineHeight: 28, fontWeight: "600" },
  bodyLg: { fontSize: 16, lineHeight: 24, fontWeight: "400" },
  bodyMd: { fontSize: 14, lineHeight: 20, fontWeight: "400" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "400" },
} as const;
