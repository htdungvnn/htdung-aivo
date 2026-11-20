# Legal Documents — Implementation

Specification: `docs/features/legal/README.md`.

> Status: first basic version. The texts are a **draft for the owner's review**. They were not reviewed by a lawyer.

## Where it lives

| Part | Path |
| --- | --- |
| The five documents (typed static data) | `apps/web/src/features/legal/documents.ts` |
| Links list shared by footer, index and settings | `apps/web/src/features/legal/legal-links.ts` |
| Components | `apps/web/src/features/legal/` |
| Routes | `apps/web/app/legal/page.tsx`, `apps/web/app/legal/[slug]/page.tsx` |
| Labels around the documents (vi and en) | `packages/i18n/src/dictionaries/legal.ts` |
| Footer column "Pháp lý" | `apps/web/src/features/landing/components/footer.tsx` |
| Sign-in sentence with links (web) | `apps/web/src/features/legal/login-legal-notice.tsx` |
| Sign-in sentence and legal list (mobile) | `apps/mobile/src/features/legal/legal-links.tsx` |
| Settings privacy screens | `apps/web/src/features/profile/privacy-screen.tsx`, `apps/mobile/src/features/profile/screens/privacy-screen.tsx` |
| Sitemap | `apps/web/app/sitemap.ts` |
| Tests | `apps/web/src/features/legal/legal.test.tsx` |
| Processor registry | `docs/legal/THIRD_PARTY_PROCESSORS.md` |

## Documents

`/legal/terms`, `/legal/privacy`, `/legal/subscription`, `/legal/refund` and `/legal/ai-disclaimer` are public server-rendered pages. Each document has `version` `2026.11`, `effectiveAt` `2026-11-20` and `lastUpdatedAt` `2026-11-20`. `/legal` lists them.

The operator is an individual (Hoàng Tiến Dũng), not a company. Every document ends with the operator contact.

The mobile app does not keep a copy of the text. It opens the public web pages in the in-app browser (`expo-web-browser`), using `AIVO_WEB_URL`.

## Deviations from the specification

- The legal text is Vietnamese only. A legal document is a document, not interface copy, so it is not in the dictionaries. The labels around it are in `packages/i18n/src/dictionaries/legal.ts`, in both languages.
- The refund policy is a **draft for the owner's review**: refund within 7 days of payment when the paid features were not substantially used, or for a duplicate or erroneous payment; request by email; processed within 14 days to the original bank account.
- The documents state no price. Prices are shown on the pricing page.
- Account deletion and data export are not available in the app. The privacy policy tells the user to request them by email.
- The minimum age of 16 is a basic rule chosen for this version.
- The key `auth.legal` was removed. The sign-in sentence is built from `legal.loginPrefix`, `legal.loginAnd`, `legal.loginSuffix` and the link labels.

## Section 52 checklist

Done:

- [x] Terms of Service (draft)
- [x] Privacy Policy (draft)
- [x] Subscription Terms (draft)
- [x] Refund Policy (draft)
- [x] AI & Health Disclaimer (draft)
- [x] Third-party processor registry (first version, contracts not reviewed)
- [x] Legal documents public and reachable from the footer, the sign-in page and Settings (§4, §49 Legal group)

Not done:

- [ ] Consent records (§5): there is no `UserConsent` table, no consent step and no withdrawal.
- [ ] Delete Account and deletion of eligible data (§17).
- [ ] Export My Data (§18).
- [ ] Data retention policy (§19): the privacy policy states the principle only.
- [ ] Legal entity, business bank account, accounting, tax and invoice (§3, §34).
- [ ] Legal review of the five documents.
- [ ] Links to the Subscription Terms and the Refund Policy in the checkout (§32). This lives in the billing feature, which is outside this change.
- [ ] Display of the AI disclaimer during onboarding (§13).
