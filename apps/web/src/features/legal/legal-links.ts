import type { TranslationKey } from "@aivo/i18n";

import { legalPath, type LegalSlug } from "./documents";

/**
 * The links to the legal documents, with the key of their label.
 *
 * The footer, the index and the sign-in page read this list, so a document
 * is named in one place.
 */
export const LEGAL_LINKS: readonly {
  slug: LegalSlug;
  href: string;
  labelKey: TranslationKey;
}[] = [
  { slug: "terms", href: legalPath("terms"), labelKey: "legal.link.terms" },
  {
    slug: "privacy",
    href: legalPath("privacy"),
    labelKey: "legal.link.privacy",
  },
  {
    slug: "subscription",
    href: legalPath("subscription"),
    labelKey: "legal.link.subscription",
  },
  { slug: "refund", href: legalPath("refund"), labelKey: "legal.link.refund" },
  {
    slug: "ai-disclaimer",
    href: legalPath("ai-disclaimer"),
    labelKey: "legal.link.aiDisclaimer",
  },
];
