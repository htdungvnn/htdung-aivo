# `apps/web`

The AIVO web app: the public pages (landing, calorie pages, legal documents),
the sign-in, the onboarding and the signed-in area. Next.js App Router on
vinext, deployed to Cloudflare Workers.

## Layout

```text
apps/web/
├── app/
│   ├── page.tsx          landing page
│   ├── calo/             public calorie pages
│   ├── legal/            public legal documents
│   ├── login/ verify/    sign-in
│   ├── onboarding/       onboarding flow
│   ├── (app)/            signed-in area: home, plan, coach, meals, progress, profile
│   ├── sitemap.ts
│   └── robots.ts
├── src/features/         analysis, auth, billing, body, coach, dashboard,
│                         food-pages, landing, legal, missions, navigation,
│                         nutrition, onboarding, profile, report, schedule,
│                         settings, weekly-report
└── e2e/                  the Playwright suite
```

The `(app)` layout guards the signed-in area: a visitor without a session goes
to the sign-in and comes back to the screen they were on.

## Configuration

```bash
cp apps/web/.env.example apps/web/.env.local
```

```text
NEXT_PUBLIC_AIVO_API_URL=https://api.aivo.website
```

Vite inlines every `NEXT_PUBLIC_*` variable into the client bundle at build
time, so the dev server has to be restarted after a change, and a deployment
without the variable ships a bundle that calls `http://localhost:8787`.

The origin of the web app has to be in `AUTH_WEB_ALLOWED_REDIRECTS` of the
API. The variable is the allowlist of the post-sign-in redirect; the CORS
allowlist is `AUTH_WEB_ALLOWED_ORIGINS`, which falls back to the redirect
allowlist when it is not set.

## Commands

```bash
pnpm --filter web dev        # the dev server
pnpm --filter web build      # the Cloudflare Worker output
pnpm --filter web start      # serve the built Worker locally
pnpm --filter web preview    # build, then serve
pnpm --filter web deploy     # deploy
pnpm --filter web lint
pnpm --filter web check-types
pnpm --filter web test
pnpm --filter web test:e2e   # Playwright, against the last build
```

## Authentication

The web client authenticates with the session cookie. The API sets an
`HttpOnly` cookie on a successful sign-in and the browser sends it back, so
the session token never reaches the JavaScript of the page.

The app reads the session with `GET /auth/session`. A `SESSION_INVALID`
answer means "not signed in" and is never rendered as an error.
