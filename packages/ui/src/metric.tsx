import type { ReactNode } from "react";

export type MetricProps = {
  /** The name of the metric. */
  label: ReactNode;
  /** The value of the metric. */
  value: ReactNode;
  className?: string;
  "data-testid"?: string;
};

/**
 * One measured value of a screen.
 *
 * The metric is the shape every number of the product takes when it is shown
 * next to its name: the name is small and quiet, the value is large and
 * dark. The value travels as a node, so a caller can render a unit or a
 * trend next to it without a new component.
 *
 * The metric is a description list item, so a screen that shows a group of
 * metrics keeps the relation between the name and the value for the
 * screen readers and for the search engines.
 */
export function Metric({ label, value, className, ...rest }: MetricProps) {
  return (
    <div
      className={["rounded-[var(--radius-card)] bg-mist px-4 py-3", className]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      <dt className="text-xs tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-ink">{value}</dd>
    </div>
  );
}
