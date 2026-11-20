import type { Metadata } from "next";

import { DEFAULT_LOCALE, t } from "@aivo/i18n";

import { LEGAL_PATH } from "@/src/features/legal/documents";
import { LegalIndex } from "@/src/features/legal/legal-index";
import { LegalShell } from "@/src/features/legal/legal-shell";

const title = `${t(DEFAULT_LOCALE, "legal.indexTitle")} | AIVO`;
const description = t(DEFAULT_LOCALE, "legal.metaDescription");

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: LEGAL_PATH },
  openGraph: { title, description, url: LEGAL_PATH, locale: "vi_VN" },
};

/**
 * The public index of the legal documents. It needs no account.
 */
export default function LegalIndexPage() {
  return (
    <LegalShell>
      <LegalIndex />
    </LegalShell>
  );
}
