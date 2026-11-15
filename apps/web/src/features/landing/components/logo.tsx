/**
 * The AIVO mark.
 *
 * A rising arc inside a rounded square: the product turns signals into an
 * upward trend. The mark carries no text, so it never duplicates the word
 * next to it.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-control)] bg-brand-deep ${className ?? ""}`}
    >
      <svg fill="none" height="18" viewBox="0 0 18 18" width="18">
        <path
          d="M3.5 12.5c2.6 0 3.4-3.4 5.2-4.9 1.5-1.2 3.4-1.3 5.3-1.4"
          stroke="var(--color-mark)"
          strokeLinecap="round"
          strokeWidth="2"
        />
        <circle cx="3.5" cy="12.5" fill="var(--color-mark)" r="1.6" />
        <circle cx="14" cy="6.2" fill="var(--color-mark)" r="1.6" />
      </svg>
    </span>
  );
}
