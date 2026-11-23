import type { ReactNode } from "react";

/**
 * The shared horizontal rhythm of the landing page.
 *
 * Every section uses the same container so the eye can travel straight down
 * the page without re-learning the layout at each step.
 */
export function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`mx-auto w-full max-w-[1240px] px-5 sm:px-8 ${className ?? ""}`}
    >
      {children}
    </div>
  );
}

/**
 * A section label.
 *
 * The label states what the section is about, so it doubles as a navigation
 * aid for a visitor scanning the page. It is marked with a dot rather than
 * tracked-out capitals, which keeps the page quiet between the headings.
 */
export function Eyebrow({
  children,
  tone = "light",
}: {
  children: ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <p className="flex items-center gap-2.5 text-[0.9375rem] font-semibold">
      <span
        aria-hidden="true"
        className="h-2 w-2 shrink-0 rounded-full bg-accent"
      />
      <span className={tone === "dark" ? "text-white/80" : "text-brand/70"}>
        {children}
      </span>
    </p>
  );
}

/**
 * The section heading.
 *
 * Section headings are always `<h2>`; the hero owns the single `<h1>`.
 */
export function SectionHeading({
  children,
  tone = "light",
  className,
}: {
  children: ReactNode;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <h2
      className={`aivo-headline text-[2rem] leading-[1.1] font-extrabold tracking-[-0.03em] sm:text-[2.5rem] lg:text-[3rem] ${
        tone === "dark" ? "text-white" : "text-ink"
      } ${className ?? ""}`}
    >
      {children}
    </h2>
  );
}

/**
 * Supporting copy below a section heading.
 */
export function SectionLead({
  children,
  tone = "light",
  className,
}: {
  children: ReactNode;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <p
      className={`aivo-copy max-w-[46ch] text-[1.0625rem] leading-[1.7] ${
        tone === "dark" ? "text-white/70" : "text-muted"
      } ${className ?? ""}`}
    >
      {children}
    </p>
  );
}
