"use client";

/**
 * The AIVO mark.
 *
 * The Web app and the Mobile app draw the same logo, so the geometry lives
 * here and both clients render it with their own primitives.
 */

export const AivoMark = ({ size = 32 }: { size?: number }) => (
  <svg
    aria-hidden="true"
    fill="none"
    height={size}
    viewBox="0 0 32 32"
    width={size}
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect fill="#10b981" height="32" rx="9" width="32" />
    <path
      d="M16 7.5c-4.7 0-8.5 3.8-8.5 8.5s3.8 8.5 8.5 8.5 8.5-3.8 8.5-8.5S20.7 7.5 16 7.5Z"
      fill="#0F0F0F"
      fillOpacity="0.18"
    />
    <path
      d="M16 6.5c-5.25 0-9.5 4.25-9.5 9.5S10.75 25.5 16 25.5s9.5-4.25 9.5-9.5S21.25 6.5 16 6.5Zm0 1.8c4.19 0 7.7 3.51 7.7 7.7s-3.51 7.7-7.7 7.7-7.7-3.51-7.7-7.7 3.51-7.7 7.7-7.7Z"
      fill="#F0FDF4"
    />
    <path
      d="M16 11.2c-2.65 0-4.8 2.15-4.8 4.8s2.15 4.8 4.8 4.8 4.8-2.15 4.8-4.8-2.15-4.8-4.8-4.8Zm0 1.8c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3Z"
      fill="#F0FDF4"
    />
    <circle cx="16" cy="16" fill="#F0FDF4" r="1.9" />
  </svg>
);
