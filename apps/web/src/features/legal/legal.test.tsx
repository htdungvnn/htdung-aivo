import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Footer } from "@/src/features/landing/components/footer";

import {
  LEGAL_DOCUMENTS,
  LEGAL_OPERATOR,
  findLegalDocument,
  legalPath,
} from "./documents";
import { LegalDetail } from "./legal-detail";
import { LegalIndex } from "./legal-index";
import { LoginLegalNotice } from "./login-legal-notice";

const SLUGS = ["terms", "privacy", "subscription", "refund", "ai-disclaimer"];

describe("legal documents", () => {
  it("publishes the five required documents", () => {
    expect(LEGAL_DOCUMENTS.map((document) => document.slug)).toEqual(SLUGS);
    expect(findLegalDocument("unknown")).toBeUndefined();
  });

  it.each(LEGAL_DOCUMENTS)(
    "$slug carries its version and its dates",
    (document) => {
      expect(document.version).toBe("2026.11");
      expect(document.effectiveAt).toBe("2026-11-20");
      expect(document.lastUpdatedAt).toBe("2026-11-20");
      expect(document.title).not.toBe("");
      expect(document.sections.length).toBeGreaterThan(0);
    },
  );

  it.each(LEGAL_DOCUMENTS)("$slug names the operator", (document) => {
    const text = document.sections
      .flatMap((section) => section.paragraphs)
      .join("\n");

    expect(text).toContain(LEGAL_OPERATOR.name);
    expect(text).toContain("0379168865");
    expect(text).toContain("htdung.vnn@gmail.com");
    expect(text).toContain("https://web.aivo.website");
  });

  it("does not write a price in the legal text", () => {
    const text = LEGAL_DOCUMENTS.flatMap((document) =>
      document.sections.flatMap((section) => section.paragraphs),
    ).join("\n");

    expect(text).not.toMatch(/\d[\d.,]*\s*(₫|đ\b|VND|VNĐ)/i);
  });
});

describe("LegalDetail", () => {
  it("renders the metadata and the sections", () => {
    const document = LEGAL_DOCUMENTS[0];
    render(<LegalDetail document={document} />);

    expect(
      screen.getByRole("heading", { level: 1, name: document.title }),
    ).toBeInTheDocument();
    expect(screen.getByText("2026.11")).toBeInTheDocument();
    expect(screen.getAllByText("2026-11-20")).toHaveLength(2);
    expect(
      screen.getAllByRole("heading", { level: 2 }).length,
    ).toBe(document.sections.length);
  });
});

describe("LegalIndex", () => {
  it("links to every document", () => {
    render(<LegalIndex />);

    for (const document of LEGAL_DOCUMENTS) {
      expect(
        screen.getByRole("link", { name: new RegExp(document.title) }),
      ).toHaveAttribute("href", legalPath(document.slug));
    }
  });
});

describe("legal links", () => {
  it("puts the five documents in the footer", () => {
    render(<Footer anchorBase="/" />);

    const nav = screen.getByRole("navigation");
    for (const slug of SLUGS) {
      expect(
        nav.querySelector(`a[href="/legal/${slug}"]`),
      ).not.toBeNull();
    }
    expect(within(nav).getByText("Pháp lý")).toBeInTheDocument();
  });

  it("links the terms and the privacy policy from the sign-in page", () => {
    render(<LoginLegalNotice />);

    expect(
      screen.getByRole("link", { name: "Điều khoản dịch vụ" }),
    ).toHaveAttribute("href", "/legal/terms");
    expect(
      screen.getByRole("link", { name: "Chính sách bảo mật" }),
    ).toHaveAttribute("href", "/legal/privacy");
  });
});
