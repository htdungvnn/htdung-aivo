"use client";

import type { ReactNode } from "react";

import { Reveal } from "./reveal";
import { Eyebrow, SectionHeading, SectionLead } from "./section";

/**
 * The heading block at the top of a section.
 *
 * The block reveals once when it scrolls into view. The reveal is a CSS
 * transition, so the content is present in the document from the start.
 */
export function SectionHeader({
  eyebrow,
  heading,
  lead,
  tone = "light",
}: {
  eyebrow: string;
  heading: ReactNode;
  lead: ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <Reveal className="max-w-[42rem]">
      <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
      <SectionHeading className="mt-4" tone={tone}>
        {heading}
      </SectionHeading>
      <SectionLead className="mt-5" tone={tone}>
        {lead}
      </SectionLead>
    </Reveal>
  );
}
