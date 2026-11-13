# Plan — AIVO Landing Page

Source of truth: `docs/features/landing-page.md`

Status: implemented.

## Goal

Build the public marketing landing page for AIVO in `apps/web`, using the
"Calm Intelligence" direction defined in the feature spec.

## Routes

Current web routes: `/` (protected home), `/login`, `/verify`.

The landing page must be the public entry point, so:

| Route               | Change                                                  |
| ------------------- | ------------------------------------------------------- |
| `/`                 | Becomes the public landing page (SEO surface)           |
| `/app`              | New protected home screen (the previous content of `/`) |
| `/login`, `/verify` | Unchanged, except `/verify` now redirects to `/app`     |

Rationale: the spec (§26) requires the landing page to be reachable by
unauthenticated visitors while already-authenticated visitors get an
"Open app" affordance. Both cannot live at `/`.

## Design system

Tokens (Tailwind v4 `@theme` in `apps/web/app/globals.css`):

- `canvas` `#F7F8F3` — page background
- `surface` `#FFFFFF`
- `forest` `#173B32` — primary
- `forest-deep` `#102E27` — primary hover
- `lime` `#B7F34A` — accent, used sparingly
- `lime-soft` `#D4F794` — accent for small text on dark surfaces
- `ink` `#14201C` — main text
- `muted` `#66736D` — secondary text
- `line` `#DDE3DF` — borders
- `mist` `#E7F3E6` — soft green surface
- `lavender` `#EEEAFB` — soft lavender surface
- `danger` `#D84A4A`

Typography: self-hosted **Plus Jakarta Sans** (variable, 200–800) in
`apps/web/public/fonts`, with the Vietnamese subset declared separately.
Chosen because it is geometric, highly legible at small sizes, covers the
Vietnamese subset, and avoids the default Inter/system look. Loaded with
`font-display: swap` and preloaded.

Type scale follows the spec: hero 40–48px mobile / 56–72px desktop,
section headings 30–36px mobile / 40–52px desktop, body 16–18px.

## File layout

```
apps/web/app/page.tsx                     # landing route
apps/web/app/app/page.tsx                 # protected home (moved)
apps/web/app/globals.css                  # tokens, fonts, motion, focus styles
apps/web/app/layout.tsx                   # metadata, font preload, `js` marker
apps/web/public/fonts/                    # self-hosted Plus Jakarta Sans
apps/web/src/features/landing/
├── landing-page.tsx                      # section composition
├── landing-page.test.tsx                 # unit tests
└── components/
    ├── navbar.tsx                        # sticky, blur on scroll, mobile menu
    ├── hero.tsx
    ├── product-preview.tsx               # today's plan / coach / progress mockups
    ├── value-strip.tsx
    ├── how-it-works.tsx
    ├── ai-coach-section.tsx
    ├── nutrition-training-section.tsx
    ├── progress-section.tsx
    ├── personalization-section.tsx
    ├── vietnam-first-section.tsx
    ├── final-cta.tsx
    ├── footer.tsx
    ├── logo.tsx                          # AIVO mark
    ├── section.tsx                       # container, eyebrow, heading, lead
    ├── section-header.tsx                # heading block with reveal
    ├── cta-link.tsx                      # auth-aware primary CTA
    ├── landing-auth-provider.tsx         # single session check for all CTAs
    └── reveal.tsx                        # scroll reveal wrapper
```

## Behaviour decisions

- **CTA routing** (§26): `cta-link` uses the existing `useAuth` hook through
  a single provider, so the session is fetched once for the whole page.
  Unauthenticated → `/login` labelled "Start free"; authenticated → `/app`
  labelled "Open app". "Sign in" always → `/login`.
- **No unsupported claims** (§18, §29): the Vietnam-first section states the
  product direction for local food; no nutrition-database coverage claim, no
  testimonials, no user counts, no medical claims. Unit and end-to-end tests
  assert the absence of these.
- **"No credit card" line** is omitted (spec §10 allows it only when the
  product supports it; there is no billing in the repo yet).
- **Motion** (§22): CSS-only. One orchestrated page-load sequence in the hero,
  scroll reveal for sections, an SVG progress line that draws in, subtle hover
  responses. Everything is disabled under `prefers-reduced-motion`.
  The reveal only hides content when the document is marked `js`, so a visitor
  without JavaScript sees the complete page.
- **No new dependencies.** All visuals are hand-built markup + inline SVG.
- **Footer links** (§20): only routes that exist (`/login`) plus in-page
  anchors. No dead pages are linked.

## Accessibility (§23)

- One `<h1>` (hero), `<h2>` per section, semantic `<header>`, `<nav>`,
  `<main>`, `<section>`, `<footer>`.
- Skip link to `#main`.
- Mobile menu: `aria-expanded`, `aria-controls`, Escape closes and returns
  focus to the trigger.
- Visible `:focus-visible` rings on every interactive element.
- All product mockups are real text/DOM, not images — nothing is locked inside
  a picture.
- Contrast: audited programmatically across the rendered page; every text node
  meets WCAG AA (4.5:1 body, 3:1 large). The `a { color: inherit }` reset
  lives in `@layer base` so Tailwind `text-*` utilities still win.

## Verification

1. `pnpm --filter web check-types` — pass
2. `pnpm --filter web lint` — pass
3. `pnpm --filter web test` — 23 unit tests pass
4. `pnpm --filter web build` — pass
5. `pnpm --filter web test:e2e` — 20 Playwright tests pass
6. Manual review with Playwright screenshots at desktop (1440), tablet (820)
   and mobile (390) widths, plus reduced-motion and JavaScript-disabled runs.
