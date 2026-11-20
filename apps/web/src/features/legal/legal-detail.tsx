import Link from "next/link";

import { DEFAULT_LOCALE, t } from "@aivo/i18n";

import { LEGAL_PATH, type LegalDocument } from "./documents";

/**
 * One legal document: its metadata, then its sections.
 */
export function LegalDetail({ document }: { document: LegalDocument }) {
  const locale = DEFAULT_LOCALE;

  return (
    <article>
      <Link
        className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline"
        href={LEGAL_PATH}
      >
        {t(locale, "legal.backToIndex")}
      </Link>

      <h1 className="mt-2 text-[2rem] leading-[1.15] font-extrabold tracking-[-0.02em] text-ink">
        {document.title}
      </h1>

      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        <div className="flex gap-1.5">
          <dt>{t(locale, "legal.version")}:</dt>
          <dd className="font-medium text-ink">{document.version}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt>{t(locale, "legal.effectiveAt")}:</dt>
          <dd className="font-medium text-ink">
            <time dateTime={document.effectiveAt}>{document.effectiveAt}</time>
          </dd>
        </div>
        <div className="flex gap-1.5">
          <dt>{t(locale, "legal.lastUpdated")}:</dt>
          <dd className="font-medium text-ink">
            <time dateTime={document.lastUpdatedAt}>
              {document.lastUpdatedAt}
            </time>
          </dd>
        </div>
      </dl>

      <p className="mt-3 text-sm text-muted">
        {t(locale, "legal.draftNotice")}
      </p>

      {document.sections.map((section) => (
        <section className="mt-8" key={section.heading}>
          <h2 className="text-[1.25rem] leading-[1.3] font-bold text-ink">
            {section.heading}
          </h2>
          {section.paragraphs.map((paragraph) => (
            <p
              className="mt-3 text-[1.0625rem] leading-[1.7] text-muted"
              key={paragraph}
            >
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
