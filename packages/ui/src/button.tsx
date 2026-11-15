import type { ButtonHTMLAttributes, ReactNode } from "react";

/**
 * The variants of the button.
 *
 * `primary` carries the one action of a screen, `secondary` carries the
 * action that stands next to it and `ghost` carries the action that stays
 * out of the way.
 */
export type ButtonVariant = "primary" | "secondary" | "ghost";

/**
 * The sizes of the button.
 *
 * The smallest size is never smaller than a touch target of 44 points.
 */
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

/**
 * The classes of a variant.
 *
 * The classes read the tokens of the theme, so a change of the brand color
 * lands everywhere at once.
 */
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-brand-surface text-on-brand-surface hover:bg-brand-hover",
  secondary:
    "rounded-full border border-line bg-surface text-ink hover:bg-mist",
  ghost: "text-muted hover:text-ink",
};

/**
 * The classes of a size.
 */
const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-11 px-4 py-2 text-sm",
  md: "min-h-11 px-6 py-3 text-sm",
  lg: "min-h-13 px-7 py-4 text-base",
};

/**
 * The button of the product.
 *
 * The button never carries a sentence of its own and never decides what
 * happens when it is pressed: the copy and the action come from the caller.
 */
export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={[
        "inline-flex items-center justify-center rounded-full font-semibold transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        "disabled:pointer-events-none disabled:opacity-50",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      type={type}
      {...rest}
    >
      {children}
    </button>
  );
}
