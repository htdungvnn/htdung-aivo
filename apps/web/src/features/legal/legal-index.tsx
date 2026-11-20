import Link from "next/link";

import { DEFAULT_LOCALE, t } from "@aivo/i18n";

import { LEGAL_DOCUMENTS, legalPath } from "./documents";

/**
 * The list of the legal documents.
 */
export function LegalIndex() {
  return (
    <>
      <h1 className="text-[2rem] leading-[1.15] font-extrabold tracking-[-0.02em] text-ink">
        {t(DEFAULT_LOCALE, "legal.indexTitle")}
      </h1>
      <p className="mt-3 text-[1.0625rem] leading-[1.7] text-muted">
        {t(DEFAULT_LOCALE, "legal.indexLead")}
      </p>

      <ul className="mt-8 flex flex-col gap-3">
        {LEGAL_DOCUMENTS.map((document) => (
          <li key={document.slug}>
            <Link
              className="flex min-h-11 flex-col gap-1 rounded-[var(--radius-card)] border border-line bg-surface p-5 transition-colors hover:border-brand"
              href={legalPath(document.slug)}
            >
              <span className="text-[1.0625rem] font-semibold text-ink">
                {document.title}
              </span>
              <span className="text-sm leading-[1.6] text-muted">
                {document.summary}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
