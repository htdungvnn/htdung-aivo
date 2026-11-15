import type { ReactNode } from "react";

export type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

/**
 * The invitation to act.
 *
 * The state is shown when the screen has nothing to show yet. The copy and
 * the action come from the caller, so the primitive never carries a sentence
 * of the interface.
 */
export function EmptyState({
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={[
        "flex flex-col items-center justify-center gap-3 px-6 py-10 text-center",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      role="status"
    >
      <p className="text-lg font-semibold text-ink">{title}</p>

      {description ? (
        <p className="text-[1.0625rem] leading-relaxed text-muted">
          {description}
        </p>
      ) : null}

      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
