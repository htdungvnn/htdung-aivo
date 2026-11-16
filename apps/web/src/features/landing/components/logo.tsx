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
import { AIVO_MARK_PATH, AIVO_MARK_VIEW_BOX } from "@aivo/theme";

/**
 * The bare mark of AIVO.
 *
 * The mark is drawn in the current color, so a caller places it on any
 * surface of the palette without recoloring it.
 *
 * @param size The size of the mark, in pixels.
 * @param className The classes of the `svg` element.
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
 *
 * @param className The classes of the tile.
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
