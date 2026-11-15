import type { ReactNode } from "react";

export type PanelProps = {
  children: ReactNode;
  title?: ReactNode;
  action?: ReactNode;
  className?: string;
  "data-testid"?: string;
};

/**
 * A section of a screen.
 *
 * The panel draws the surface of the theme and the spacing of its content.
 * The title and the action come from the caller, so the panel never carries
 * a sentence of the interface.
 *
 * The panel never adds a margin of its own to the content: the content keeps
 * the rhythm it declares, so a panel never doubles a gap.
 */
export function Panel({
  children,
  title,
  action,
  className,
  ...rest
}: PanelProps) {
  return (
    <section
      className={[
        "rounded-[var(--radius-panel)] border border-line bg-surface p-8",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {title || action ? (
        <div className="flex flex-wrap items-start justify-between gap-4">
          {title ? (
            <h2 className="text-sm font-semibold tracking-wide text-brand/70">
              {title}
            </h2>
          ) : null}

          {action ? <div>{action}</div> : null}
        </div>
      ) : null}

      {children}
    </section>
  );
}
