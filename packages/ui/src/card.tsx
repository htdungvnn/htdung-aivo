import type { ReactNode } from "react";

export type CardProps = {
  children: ReactNode;
  className?: string;
};

/**
 * The surface of a panel.
 *
 * The card draws the border, the surface and the radius of the theme, so
 * every surface of the product reads as one system.
 */
export function Card({ children, className }: CardProps) {
  return (
    <div
      className={[
        "rounded-[var(--radius-card)] border border-line bg-surface",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
