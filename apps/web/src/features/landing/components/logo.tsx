import {
  AIVO_BADGE_RADIUS,
  AIVO_BADGE_STROKE,
  AIVO_MARK_PATH,
  AIVO_MARK_TIGHT_VIEW_BOX,
  AIVO_MARK_VIEW_BOX,
} from "@aivo/theme";

/**
 * The AIVO mark.
 *
 * The geometric "A" of the brand: a sharp delta peak whose two strokes lift
 * from the lower left to the apex and fall to the lower right, with a clean
 * arch under the peak. The geometry lives here so no surface of the product
 * can drift apart: the Web app draws it as an inline SVG, the Mobile app
 * draws it with `react-native-svg`, and the app icon, the splash icon and
 * the favicons are rasterized from it by the scripts of `scripts/`. Only the
 * renderer differs, never the shape.
 *
 * The mark carries no text inside itself, so it never duplicates the
 * wordmark next to it.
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
      viewBox={AIVO_MARK_TIGHT_VIEW_BOX}
      width={size}
    >
      <path d={AIVO_MARK_PATH} />
    </svg>
  );
}

/**
 * The logo of AIVO: the badge of the brand.
 *
 * The badge is a translucent orange tile with a hairline orange border and
 * the mark inside it. It is the same lockup the landing page and the icon of
 * the browser tab use, so the logo of AIVO never changes shape between the
 * surfaces of the product.
 */
export function Logo({ className }: { className?: string }) {
  return <LandingMark className={className} size={32} />;
}

/**
 * The mark of AIVO in its badge.
 *
 * The badge is a translucent orange tile with a hairline orange border, and
 * the mark inside it is a sharp delta peak with a clean arch.
 *
 * The gradient of the mark runs from the light orange to the solid orange,
 * the same direction as the accent of the landing page.
 */
export function LandingMark({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const gradientId = "aivo-brand-mark-gradient";

  return (
    <svg
      aria-hidden="true"
      className={className}
      height={size}
      viewBox={AIVO_MARK_VIEW_BOX}
      width={size}
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" x2="100%" y1="0%" y2="100%">
          <stop offset="0%" stopColor="var(--color-ember-300)" />
          <stop offset="100%" stopColor="var(--color-ember-500)" />
        </linearGradient>
      </defs>
      <rect
        fill="var(--color-ember-500)"
        fillOpacity="0.12"
        height="60"
        rx={AIVO_BADGE_RADIUS}
        stroke="var(--color-ember-500)"
        strokeOpacity="0.4"
        strokeWidth={AIVO_BADGE_STROKE}
        width="60"
      />
      <path d={AIVO_MARK_PATH} fill={`url(#${gradientId})`} />
    </svg>
  );
}

/**
 * The logo of AIVO on the field of the landing page.
 *
 * The landing page has its own neutral field, so the logo carries the badge
 * of the brand. The wordmark is drawn next to it by the caller, so the
 * lockup stays one horizontal line.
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
                "linear-gradient(90deg, var(--color-ember-300), var(--color-ember-500))",
            }}
          >
            VO
          </span>
        </span>
        <span className="mt-1 text-[0.5rem] font-semibold tracking-[0.22em] text-ember-400/90 uppercase">
          {tagline}
        </span>
      </span>
    </span>
  );
}
