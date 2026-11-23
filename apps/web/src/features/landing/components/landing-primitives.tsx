import type { ReactNode } from "react";

/**
 * The card of the landing page.
 *
 * The landing page sits on a deep green field, so a card is a translucent
 * white over that field: the depth of the field stays visible through it and
 * the section behind it never disappears.
 */
export function GlassCard({
  children,
  className,
  as: Tag = "div",
  hover = false,
  testId,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "article" | "li" | "section";
  /** Whether the card answers the pointer. */
  hover?: boolean;
  /** The handle of the card, used by the tests to find one card among many. */
  testId?: string;
}) {
  return (
    <Tag
      className={`aivo-glass rounded-[var(--radius-card)] ${
        hover ? "aivo-glass-hover" : ""
      } ${className ?? ""}`}
      data-testid={testId}
    >
      {children}
    </Tag>
  );
}

/**
 * The label of a live state.
 *
 * The pill is a small badge that marks the one thing on the card that is
 * live: a running pipeline, a scanning camera, a plan being adjusted.
 */
export function LivePill({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`aivo-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.6875rem] font-bold tracking-[0.12em] text-mint-400 uppercase ${className ?? ""}`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-mint-400"
      />
      {children}
    </span>
  );
}

/**
 * A number of the landing page with its unit.
 *
 * The number and the unit are separated so the unit never counts as part of
 * the value a screen reader reads.
 */
export function Metric({
  value,
  unit,
  className,
}: {
  value: string;
  unit?: string;
  className?: string;
}) {
  return (
    <span className={className}>
      <span className="tabular-nums">{value}</span>
      {unit ? <span className="ml-1 text-[0.75em] opacity-70">{unit}</span> : null}
    </span>
  );
}

/**
 * The track of a share.
 *
 * The track shows the share of a target. The share is never carried by the
 * color alone: the number that describes it is always written next to it.
 */
export function ShareTrack({
  shares,
  className,
}: {
  /** The share of every segment, in percent. The sum is 100. */
  shares: { value: number; color: string }[];
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex h-1.5 w-full overflow-hidden rounded-full bg-forest-800 ${className ?? ""}`}
    >
      {shares.map((share) => (
        <div
          className="h-full"
          key={share.color}
          style={{ backgroundColor: share.color, width: `${share.value}%` }}
        />
      ))}
    </div>
  );
}

/**
 * The progress of a single value against its target.
 */
export function ProgressTrack({
  value,
  max = 100,
  color = "bg-mint-500",
  className,
}: {
  value: number;
  max?: number;
  color?: string;
  className?: string;
}) {
  const share = Math.max(0, Math.min(100, (value / max) * 100));

  return (
    <div
      aria-hidden="true"
      className={`h-1.5 w-full overflow-hidden rounded-full bg-forest-800 ${className ?? ""}`}
    >
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${share}%` }}
      />
    </div>
  );
}
