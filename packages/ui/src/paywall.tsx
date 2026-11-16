import type { ReactNode } from "react";

/**
 * The paywall of AIVO.
 *
 * The server decides whether a feature is available: it answers with
 * `BILLING_FEATURE_LOCKED` when the plan does not carry the feature and with
 * `BILLING_QUOTA_EXCEEDED` when the quota of the period is exhausted. The
 * panel is what the client shows in both cases, so the upgrade prompt of the
 * product always looks the same and always names the same next step.
 *
 * The copy comes from the caller: the primitive never carries a sentence of
 * the interface, and it never shows the raw message of a failure.
 */
export type PaywallProps = {
  /** The title of the panel. */
  title: string;
  /** The sentence that explains what happened. */
  description: string;
  /** The label of the action that opens the plans. */
  actionLabel: string;
  /** The action that opens the plans. */
  onAction: () => void;
  /** Extra content, such as the features an upgrade unlocks. */
  children?: ReactNode;
  /** The level of the heading of the title. */
  headingLevel?: 1 | 2;
  /** The classes of the panel. */
  className?: string;
  /** The test id of the panel. */
  testId?: string;
};

/**
 * The panel that asks for an upgrade.
 */
export function Paywall({
  title,
  description,
  actionLabel,
  onAction,
  children,
  headingLevel = 2,
  className,
  testId,
}: PaywallProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";

  return (
    <div
      className={[
        "flex flex-col items-start gap-4 rounded-[var(--radius-panel)] border border-brand/30 bg-brand/10 p-7",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      data-testid={testId}
      role="status"
    >
      <Heading className="text-lg font-bold text-ink">{title}</Heading>

      <p className="text-[1.0625rem] leading-relaxed text-muted">
        {description}
      </p>

      {children}

      <button
        className="mt-1 rounded-full bg-brand-surface px-6 py-3 text-sm font-semibold text-on-brand-surface transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        onClick={onAction}
        type="button"
      >
        {actionLabel}
      </button>
    </div>
  );
}
