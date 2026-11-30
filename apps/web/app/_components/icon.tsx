import type { CSSProperties } from "react";

/**
 * Icon names come from the Material Symbols Rounded icon set, the same set
 * the AIVO design system uses. Names render as ligatures, so the font must be
 * loaded (see app/layout.tsx).
 */
export type IconName =
  | "phone_iphone"
  | "android"
  | "qr_code_2"
  | "star"
  | "verified_user"
  | "local_fire_department"
  | "vital_signs"
  | "check_circle"
  | "person_pin"
  | "neurology"
  | "dynamic_form"
  | "ramen_dining"
  | "auto_schedule"
  | "videocam"
  | "monitoring"
  | "trending_down"
  | "trending_up"
  | "favorite"
  | "info"
  | "check"
  | "close"
  | "verified"
  | "bolt";

type IconProps = {
  name: IconName;
  size?: number;
  filled?: boolean;
  className?: string;
  style?: CSSProperties;
};

export function Icon({
  name,
  size = 20,
  filled = false,
  className,
  style,
}: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={
        className
          ? `material-symbols-rounded ${className}`
          : "material-symbols-rounded"
      }
      style={{
        fontSize: `${size}px`,
        width: `${size}px`,
        height: `${size}px`,
        fontVariationSettings: filled ? "'FILL' 1" : undefined,
        ...style,
      }}
    >
      {name}
    </span>
  );
}
