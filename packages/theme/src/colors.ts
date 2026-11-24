/**
 * The AIVO color tokens.
 *
 * The Web app consumes these tokens through CSS variables (see
 * `apps/web/app/globals.css`), the Mobile app through the `Colors` table of
 * `apps/mobile/src/constants/theme.ts`. Both read the same values from here
 * so the two clients never drift apart.
 *
 * The tokens have roles, not just names:
 *
 * - `brand` is the readable green. It carries text, borders, icons and the
 *   focus ring, so it has to be readable *on* every surface of the theme.
 *   The interface draws it at 70% and 80% opacity in many places, so it
 *   passes WCAG AA even at those opacities.
 * - `brandSurface` is the solid green background of the primary button. It
 *   carries `onBrandSurface` as its text color.
 * - `brandHover` is the pressed / hovered variant of the solid background.
 * - `brandDeep` is the navy. It is the full-bleed band and the dark cards,
 *   so it carries white text at every opacity the interface uses.
 * - `accent` is the loud block: the final call to action, the chat bubble
 *   and the accent fills. It carries `accentInk`.
 * - `accentSoft` is the light green, used for a label on a navy band.
 * - `accentSoftInk` is the ink on top of the `accentSoft` surface.
 * - `mark` is the logo green, the color of the mark on the navy field. It
 *   is the `mint-500` of the brand, the same green the Stitch design of the
 *   logo uses.
 * - `series` is the second series of a chart. It comes from the navy family
 *   so it never collides with the brand green.
 *
 * Every value was checked against WCAG 2.1 with the real foreground and
 * background pairs of the codebase, including the translucent ones.
 */

/** The color tokens of a single theme mode. */
export type ThemePalette = {
  /** The page background. */
  canvas: string;
  /** A card or a panel sitting on the canvas. */
  surface: string;
  /** A secondary surface, used for insets and highlighted rows. */
  surfaceAlt: string;
  /** The readable green: text, borders, icons and the focus ring. */
  brand: string;
  /** The ink on top of the brand surface. */
  onBrand: string;
  /** The solid green background, used for the primary button. */
  brandSurface: string;
  /** The hover / pressed variant of the solid brand background. */
  brandHover: string;
  /** The navy: the full-bleed band and the dark cards. */
  brandDeep: string;
  /** The loud accent block, used sparingly for the most important action. */
  accent: string;
  /** The hover variant of the accent block. */
  accentHover: string;
  /** The light green, used for a label on a navy band. */
  accentSoft: string;
  /** The ink on top of the `accentSoft` surface. */
  accentSoftInk: string;
  /** The text color on top of the `accent` surface. */
  accentInk: string;
  /** The logo green: the mark on the navy field. */
  mark: string;
  /** The second series of a chart. */
  series: string;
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
 * Dark is the default theme of AIVO. The canvas is a deep navy rather than
 * a neutral black, so the brand keeps its character.
 */
export const darkPalette: ThemePalette = {
  canvas: "#0A1F36",
  surface: "#102B45",
  surfaceAlt: "#163A57",
  brand: "#5CE5A4",
  onBrand: "#06281D",
  brandSurface: "#05874B",
  brandHover: "#046B3B",
  brandDeep: "#0C2136",
  accent: "#7FE3B0",
  accentHover: "#8CE6B5",
  accentSoft: "#9BE9B8",
  accentSoftInk: "#06281D",
  accentInk: "#06281D",
  mark: "#10B981",
  series: "#6FA5CE",
  ink: "#E6EDF2",
  muted: "#A8BCC6",
  line: "#24425C",
  mist: "#12303F",
  lavender: "#221F33",
  danger: "#F08A8A",
  onBrandSurface: "#FFFFFF",
};

/**
 * The light palette.
 *
 * The canvas is a soft off-white and the brand is a deep green, so the
 * label text stays readable at every opacity the interface uses.
 */
export const lightPalette: ThemePalette = {
  canvas: "#F6F9F7",
  surface: "#FFFFFF",
  surfaceAlt: "#EEF4F1",
  brand: "#024124",
  onBrand: "#FFFFFF",
  brandSurface: "#05874B",
  brandHover: "#046B3B",
  brandDeep: "#0C2136",
  accent: "#7FE3B0",
  accentHover: "#8CE6B5",
  accentSoft: "#9BE9B8",
  accentSoftInk: "#06281D",
  accentInk: "#06281D",
  mark: "#10B981",
  series: "#35607C",
  ink: "#0F1D28",
  muted: "#5A6B76",
  line: "#DCE6E1",
  mist: "#E3F4EC",
  lavender: "#EEEAFB",
  danger: "#C93A3A",
  onBrandSurface: "#FFFFFF",
};
