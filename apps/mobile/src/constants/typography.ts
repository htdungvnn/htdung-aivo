/**
 * The type scale of AIVO.
 *
 * The roles come from section 3.3 of `docs/features/ui-ux/README.md`. The Mobile
 * app reads a role instead of a raw size, so a screen never invents a size
 * and the two clients speak the same visual language.
 *
 * The scale is deliberately small: a role exists because a screen needs it,
 * and a size that no role carries is a size that no screen should use.
 */

/** The roles of the text of the app. */
export const Typography = {
  /** The hero of a screen. 34 px, for the one moment a screen opens. */
  display: {
    fontSize: 36,
    // The large roles keep 1.3 times their size, so the stacked marks of a
    // Vietnamese capital (Ắ, Ầ, Ỗ) are never clipped on the first line.
    lineHeight: 48,
    fontWeight: "800",
    letterSpacing: -1,
  },
  /** The title of a screen. 30 px. */
  title: {
    fontSize: 30,
    lineHeight: 40,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  /** The title of a section. 24 px. */
  heading: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  /** The title of a group inside a section. 18 px. */
  subheading: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "600",
  },
  /** The body of the app. 16 px. */
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "400",
  },
  /** The body of a dense screen. 14 px. */
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
  },
  /** A label. 12 px. Never the body of the app. */
  caption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
  },
  /** The eyebrow above a title. 12 px, tracked out, always short. */
  eyebrow: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  /** A number the user came for. 30 px. */
  metric: {
    fontSize: 30,
    lineHeight: 40,
    fontWeight: "800",
    letterSpacing: -1,
  },
  /** A label of a button. 15 px. */
  label: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
} as const;

/**
 * The role of the text.
 *
 * A screen asks for a role, never for a size.
 */
export type TypographyRole = keyof typeof Typography;
