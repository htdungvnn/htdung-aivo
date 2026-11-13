/**
 * The color tokens of AIVO.
 *
 * The Web app consumes these tokens through CSS variables (see
 * `apps/web/app/globals.css`), the Mobile app through the `Colors` table of
 * `apps/mobile/src/constants/theme.ts`. Both read the same values from here
 * so the two clients never drift apart.
 *
 * The tokens have roles, not just names:
 *
 * - `brand` is the accent. It is used for text, borders, icons and the focus
 *   ring, so it has to be readable *on* the canvas.
 * - `brandSurface` is the solid brand background, used for the primary
 *   button. It carries `onBrandSurface` as its text color.
 * - `brandHover` is the pressed / hovered variant of the solid background.
 *
 * The accent and the solid background are different in the dark theme. The
 * light-theme forest (`#173b32`) is unreadable as text on a dark canvas, so
 * the dark theme lifts the accent to a mint green while the solid button
 * keeps its own deep green.
 */

/** The color tokens of a single theme mode. */
export type ThemePalette = {
  /** The page background. */
  canvas: string;
  /** A card or a panel sitting on the canvas. */
  surface: string;
  /** A secondary surface, used for insets and highlighted rows. */
  surfaceAlt: string;
  /** The accent: text, borders, icons and the focus ring. */
  brand: string;
  /** The solid brand background, used for the primary button. */
  brandSurface: string;
  /** The hover / pressed variant of the solid brand background. */
  brandHover: string;
  /** The accent color, used sparingly for the most important action. */
  lime: string;
  /** The hover variant of the accent color. */
  limeSoft: string;
  /** The text color on top of the `lime` surface. */
  limeInk: string;
  /** The primary text color. */
  ink: string;
  /** The secondary text color. */
  muted: string;
  /** A hairline border. */
  line: string;
  /** A tinted surface, used for the "soft" panels. */
  mist: string;
  /** A secondary tinted surface, used for the lavender panels. */
  lavender: string;
  /** The destructive / error color. */
  danger: string;
  /** The text color on top of the `brandSurface` surface. */
  onBrandSurface: string;
};

/**
 * The dark palette.
 *
 * Dark is the default theme of AIVO. The canvas is a deep green ink rather
 * than a neutral black so the brand keeps its character.
 */
export const darkPalette: ThemePalette = {
  canvas: "#0B1411",
  surface: "#122019",
  surfaceAlt: "#17281F",
  brand: "#8FD44E",
  brandSurface: "#163A2E",
  brandHover: "#10251D",
  lime: "#B7F34A",
  limeSoft: "#D4F794",
  limeInk: "#102E27",
  ink: "#EAF3EE",
  muted: "#9BAAA3",
  line: "#25362E",
  mist: "#1B2B23",
  lavender: "#221F33",
  danger: "#F2726F",
  onBrandSurface: "#FFFFFF",
};

/**
 * The light palette.
 *
 * These are the values the Web app shipped with before the dark theme
 * existed, so the light theme stays pixel-identical to the original design.
 */
export const lightPalette: ThemePalette = {
  canvas: "#F7F8F3",
  surface: "#FFFFFF",
  surfaceAlt: "#FAFBF7",
  brand: "#173B32",
  brandSurface: "#173B32",
  brandHover: "#102E27",
  lime: "#B7F34A",
  limeSoft: "#D4F794",
  limeInk: "#102E27",
  ink: "#14201C",
  muted: "#66736D",
  line: "#DDE3DF",
  mist: "#E7F3E6",
  lavender: "#EEEAFB",
  danger: "#D84A4A",
  onBrandSurface: "#FFFFFF",
};
