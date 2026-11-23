import { AIVO_MARK_PATH, AIVO_MARK_VIEW_BOX } from "@aivo/theme";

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
 * The logo of AIVO on the field of the landing page.
 *
 * The landing page has its own deep green field, so the mark sits on a
 * translucent green tile instead of the navy tile of the product. The shape
 * of the mark is the same: only the surface behind it changes.
 */
export function LandingLogo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-[0.9rem] border border-mint-500/40 bg-mint-500/10 text-mint-400 ${className ?? ""}`}
    >
      <BrandMark size={22} />
    </span>
  );
}
