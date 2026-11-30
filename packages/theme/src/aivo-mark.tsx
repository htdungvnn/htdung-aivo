"use client";

/**
 * The AIVO mark.
 *
 * The Web app and the Mobile app draw the same logo, so the geometry lives
 * here and both clients render it with their own primitives. The paths come
 * from the Stitch logo designs.
 */

/** The size of the icon canvas. */
export const MARK_VIEWBOX = 160;

/**
 * The geometry of the icon.
 *
 * The badge is a rounded square and the glyph is a solid "A". Both are
 * drawn on a 160 unit canvas.
 */
export const MARK_GEOMETRY = {
  /** The rounded square badge behind the glyph. */
  badge: {
    x: 10,
    y: 10,
    width: 140,
    height: 140,
    rx: 42,
  },
  /** The solid "A" glyph. */
  glyph:
    "M80 34 C82.8 34 85.3 35.7 86.4 38.3 L118 108 C119.2 110.8 117.5 114 114.5 114.4 C113.5 114.5 112.5 114.2 111.8 113.6 L91.5 101 C84.5 96.6 75.5 96.6 68.5 101 L48.2 113.6 C45.6 115.3 42 113.6 41.5 110.5 C41.3 109.6 41.5 108.7 42 108 L73.6 38.3 C74.7 35.7 77.2 34 80 34 Z",
} as const;

/** The colours of the mark. */
export const MARK_COLORS = {
  /** The start of the gradient on the glyph. */
  gradientStart: "#FB923C",
  /** The end of the gradient on the glyph. */
  gradientEnd: "#F97316",
  /** The wash behind the glyph. */
  badgeFill: "#F97316",
  /** The badge fill opacity. */
  badgeFillOpacity: 0.14,
  /** The badge border opacity. */
  badgeStrokeOpacity: 0.5,
  /** The wordmark colour. */
  wordmark: "#FFFFFF",
  /** The tagline colour. */
  tagline: "#FB923C",
} as const;

/**
 * The geometry of the full lockup.
 *
 * The lockup is the badge, the wordmark and the tagline. It is drawn on a
 * 280 by 80 canvas.
 */
export const LOCKUP_VIEWBOX = { width: 280, height: 80 } as const;

/** Where the badge sits inside the lockup. */
export const LOCKUP_BADGE = { x: 12, y: 10, size: 60, rx: 18 } as const;

/** The wordmark and the tagline. */
export const LOCKUP_TEXT = {
  wordmark: {
    x: 86,
    y: 47,
    fontSize: 32,
    fontWeight: 800,
    letterSpacing: "-0.02em",
  },
  tagline: {
    x: 88,
    y: 61,
    fontSize: 8.5,
    fontWeight: 600,
    letterSpacing: "0.22em",
  },
} as const;

/** The tagline of the full lockup. */
export const LOCKUP_TAGLINE = "HEALTH INTELLIGENCE";

/** The font stack of the lockup. */
export const LOCKUP_FONT_FAMILY =
  "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";

export const AivoMark = ({ size = 32 }: { size?: number }) => (
  <svg
    aria-hidden="true"
    fill="none"
    height={size}
    viewBox={`0 0 ${MARK_VIEWBOX} ${MARK_VIEWBOX}`}
    width={size}
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="aivoOrangeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={MARK_COLORS.gradientStart} />
        <stop offset="100%" stopColor={MARK_COLORS.gradientEnd} />
      </linearGradient>
    </defs>
    <rect
      fill={MARK_COLORS.badgeFill}
      fillOpacity={MARK_COLORS.badgeFillOpacity}
      height={MARK_GEOMETRY.badge.height}
      rx={MARK_GEOMETRY.badge.rx}
      stroke={MARK_COLORS.badgeFill}
      strokeOpacity={MARK_COLORS.badgeStrokeOpacity}
      strokeWidth="3"
      width={MARK_GEOMETRY.badge.width}
      x={MARK_GEOMETRY.badge.x}
      y={MARK_GEOMETRY.badge.y}
    />
    <path d={MARK_GEOMETRY.glyph} fill="url(#aivoOrangeGrad)" />
  </svg>
);

export const AivoLogo = ({ height = 40 }: { height?: number }) => {
  const width = (height / LOCKUP_VIEWBOX.height) * LOCKUP_VIEWBOX.width;

  return (
    <svg
      aria-label="AIVO"
      fill="none"
      height={height}
      role="img"
      viewBox={`0 0 ${LOCKUP_VIEWBOX.width} ${LOCKUP_VIEWBOX.height}`}
      width={width}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient
          id="aivoOrangeCleanGrad"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor={MARK_COLORS.gradientStart} />
          <stop offset="100%" stopColor={MARK_COLORS.gradientEnd} />
        </linearGradient>
      </defs>
      <g transform={`translate(${LOCKUP_BADGE.x}, ${LOCKUP_BADGE.y})`}>
        <rect
          fill={MARK_COLORS.badgeFill}
          fillOpacity={MARK_COLORS.badgeFillOpacity}
          height={LOCKUP_BADGE.size}
          rx={LOCKUP_BADGE.rx}
          stroke={MARK_COLORS.badgeFill}
          strokeOpacity={MARK_COLORS.badgeStrokeOpacity}
          strokeWidth="1.5"
          width={LOCKUP_BADGE.size}
        />
        <path
          d="M30 14 C31.1 14 32.1 14.7 32.5 15.7 L45 44 C45.5 45.1 44.8 46.5 43.6 46.7 C43.2 46.8 42.8 46.7 42.5 46.5 L34.5 41.5 C31.7 39.8 28.3 39.8 25.5 41.5 L17.5 46.5 C16.4 47.2 14.9 46.5 14.7 45.2 C14.6 44.8 14.7 44.4 14.9 44 L27.5 15.7 C27.9 14.7 28.9 14 30 14 Z"
          fill="url(#aivoOrangeCleanGrad)"
        />
      </g>
      <text
        fill={MARK_COLORS.wordmark}
        fontFamily={LOCKUP_FONT_FAMILY}
        fontSize={LOCKUP_TEXT.wordmark.fontSize}
        fontWeight={LOCKUP_TEXT.wordmark.fontWeight}
        letterSpacing={LOCKUP_TEXT.wordmark.letterSpacing}
        x={LOCKUP_TEXT.wordmark.x}
        y={LOCKUP_TEXT.wordmark.y}
      >
        AIVO
      </text>
      <text
        fill={MARK_COLORS.tagline}
        fontFamily={LOCKUP_FONT_FAMILY}
        fontSize={LOCKUP_TEXT.tagline.fontSize}
        fontWeight={LOCKUP_TEXT.tagline.fontWeight}
        letterSpacing={LOCKUP_TEXT.tagline.letterSpacing}
        opacity="0.95"
        x={LOCKUP_TEXT.tagline.x}
        y={LOCKUP_TEXT.tagline.y}
      >
        {LOCKUP_TAGLINE}
      </text>
    </svg>
  );
};
