import {
  AIVO_LANDING_MARK_COUNTER,
  AIVO_LANDING_MARK_PATH,
  AIVO_LANDING_MARK_RADIUS,
  AIVO_LANDING_MARK_VIEW_BOX,
  AIVO_MARK_PATH,
  AIVO_MARK_VIEW_BOX,
} from "@aivo/theme";

/**
 * The AIVO mark.
 *
 * The green letterform of the logo: a rising "A" that turns signals into an
 * upward trend. The mark carries no text, so it never duplicates the word
 * next to it.
 *
 * The geometry of the mark comes from `@aivo/theme`, so the Mobile app draws
 * the same shape with its own renderer. The two clients never drift apart.
 */
export function BrandMark({
  size = 18,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      height={size}
      viewBox={AIVO_MARK_VIEW_BOX}
      width={size}
    >
      <path d={AIVO_MARK_PATH} fillRule="evenodd" />
    </svg>
  );
}

/**
 * The logo of AIVO: the mark on the navy field.
 *
 * The tile carries the mark green, so the logo never changes with the
 * theme.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-control)] bg-brand-deep text-[var(--color-mark)] ${className ?? ""}`}
    >
      <BrandMark />
    </span>
  );
}

/**
 * The glyph of the landing page, in its squircle badge.
 *
 * The badge is a translucent green tile with a hairline green border, and the
 * glyph is a sharp delta peak with a triangular counter. The counter is
 * filled with the field of the landing page, so the glyph reads as one shape.
 *
 * The gradient of the glyph runs from the light mint to the solid green, the
 * same direction as the accent of the page.
 */
export function LandingMark({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const gradientId = "aivo-landing-mark-gradient";

  return (
    <svg
      aria-hidden="true"
      className={className}
      height={size}
      viewBox={AIVO_LANDING_MARK_VIEW_BOX}
      width={size}
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" x2="100%" y1="0%" y2="100%">
          <stop offset="0%" stopColor="var(--color-mint-300)" />
          <stop offset="100%" stopColor="var(--color-mint-500)" />
        </linearGradient>
      </defs>
      <rect
        fill="var(--color-mint-500)"
        fillOpacity="0.12"
        height="60"
        rx={AIVO_LANDING_MARK_RADIUS}
        stroke="var(--color-mint-500)"
        strokeOpacity="0.4"
        strokeWidth="1.5"
        width="60"
      />
      <path d={AIVO_LANDING_MARK_PATH} fill={`url(#${gradientId})`} />
      <path d={AIVO_LANDING_MARK_COUNTER} fill="var(--color-forest-900)" />
    </svg>
  );
}

/**
 * The logo of AIVO on the field of the landing page.
 *
 * The landing page has its own deep green field, so the logo carries the
 * squircle badge of the landing mark instead of the navy tile of the
 * product. The wordmark is drawn next to it by the caller, so the lockup
 * stays one horizontal line.
 */
export function LandingLogo({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return <LandingMark className={className} size={size} />;
}

/**
 * The lockup of the brand on the field of the landing page.
 *
 * The badge, the wordmark and the tagline sit on one baseline, the way the
 * brand guidelines draw the horizontal lockup. The wordmark is the only place
 * that paints the gradient of the letters, so the two clients can never
 * disagree about it.
 *
 * The tagline is optional and never competes with the wordmark: it is the
 * smallest thing on the line.
 */
export function LandingBrandLockup({
  tagline,
  className,
}: {
  tagline: string;
  className?: string;
}) {
  return (
    <span className={`flex items-center gap-2.5 ${className ?? ""}`}>
      <LandingMark size={36} />
      <span className="flex flex-col leading-none">
        <span className="text-[1.3125rem] font-extrabold tracking-[-0.02em] text-white">
          AI
          <span
            className="bg-clip-text text-transparent"
            style={{
              backgroundImage:
                "linear-gradient(90deg, var(--color-mint-300), var(--color-mint-500))",
            }}
          >
            VO
          </span>
        </span>
        <span className="mt-1 text-[0.5rem] font-semibold tracking-[0.22em] text-mint-400/90 uppercase">
          {tagline}
        </span>
      </span>
    </span>
  );
}
