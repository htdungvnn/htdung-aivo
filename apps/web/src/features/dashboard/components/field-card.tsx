"use client";

import type { ReactNode } from "react";

/**
 * The card of the forest field.
 *
 * The dashboard of the web app is a composition of cards on the deep forest
 * field, the way the design of the brand lays them out. Every card of the
 * dashboard uses this component, so the radius, the border and the padding
 * of the cards never drift apart.
 */
export function FieldCard({
  children,
  className,
  testId,
}: {
  children: ReactNode;
  className?: string;
  testId?: string;
}) {
  return (
    <section
      className={[
        "rounded-[var(--radius-panel)] border border-line bg-surface/80 p-6 backdrop-blur-xl",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      data-testid={testId}
    >
      {children}
    </section>
  );
}

/**
 * The eyebrow of a card.
 *
 * The eyebrow names the source of the numbers of the card, so the user knows
 * where they come from before reading them.
 */
export function FieldEyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={[
        "text-[0.6875rem] font-bold tracking-[0.14em] text-brand uppercase",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </p>
  );
}

/**
 * The title of a card.
 */
export function FieldTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2
      className={[
        "text-lg font-bold tracking-[-0.02em] text-ink",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </h2>
  );
}

/**
 * One tile of a card: a name and its value.
 */
export function FieldTile({
  label,
  value,
  note,
  icon,
  testId,
}: {
  /** The name of the metric. */
  label: string;
  /** The value of the metric, already formatted. */
  value: string;
  /** The line under the value, such as a target or a comparison. */
  note?: string;
  /** The icon of the metric. */
  icon?: ReactNode;
  testId?: string;
}) {
  return (
    <div
      className="flex flex-col gap-1 rounded-[var(--radius-card)] bg-surface-alt px-4 py-3"
      data-testid={testId}
    >
      <span className="flex items-center gap-2 text-xs font-medium text-muted">
        {icon}
        {label}
      </span>
      <span className="text-xl font-extrabold tracking-[-0.02em] text-ink tabular-nums">
        {value}
      </span>
      {note ? (
        <span className="text-xs font-medium text-muted">{note}</span>
      ) : null}
    </div>
  );
}
