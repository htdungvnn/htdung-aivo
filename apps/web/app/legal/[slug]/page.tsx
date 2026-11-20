import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  findLegalDocument,
  legalPath,
} from "@/src/features/legal/documents";
import { LegalDetail } from "@/src/features/legal/legal-detail";
import { LegalShell } from "@/src/features/legal/legal-shell";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const document = findLegalDocument(slug);

  if (!document) {
    return {};
  }

  const title = `${document.title} | AIVO`;
  const path = legalPath(document.slug);

  return {
    title,
    description: document.summary,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: document.summary,
      url: path,
      locale: "vi_VN",
    },
  };
}

/**
 * One public legal document. It needs no account.
 */
export default async function LegalDocumentPage({ params }: Props) {
  const { slug } = await params;
  const document = findLegalDocument(slug);

  if (!document) {
    notFound();
  }

  return (
    <LegalShell>
      <LegalDetail document={document} />
    </LegalShell>
  );
}
