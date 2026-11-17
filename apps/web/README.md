# `apps/web`

The AIVO web app. The landing page, the sign-in and the onboarding flow. It
runs on Cloudflare Workers through vinext.

The full project overview lives in the [root README](../../README.md). The
environment setup lives in [docs/infra/environment.md](../../docs/infra/environment.md).
The Google and Facebook OAuth providers are configured in
[docs/infra/oauth-setup.md](../../docs/infra/oauth-setup.md).

## Configuration

The app reads its configuration from `apps/web/.env.local`, which is created
from the tracked template:

```bash
cp apps/web/.env.example apps/web/.env.local
```

```text
NEXT_PUBLIC_AIVO_API_URL=https://api.aivo.website
```

Vite inlines every `NEXT_PUBLIC_*` variable into the client bundle at build
time, so the dev server has to be restarted after a change, and a deployment
without the variable ships a bundle that calls `http://localhost:8787`.

The origin of the web app has to be in the `AUTH_WEB_ALLOWED_REDIRECTS`
allowlist of the API. The variable is both the CORS allowlist and the
allowlist of the post-authentication redirect.

## Commands

```bash
pnpm --filter web dev        # the dev server
pnpm --filter web build      # the Cloudflare Worker output
pnpm --filter web start      # a local preview of the built Worker
pnpm --filter web deploy     # the deployment
pnpm --filter web lint
pnpm --filter web check-types
pnpm --filter web test
pnpm --filter web test:e2e   # the Playwright suite
```

## Authentication

The web client authenticates with the session cookie. The API sets an
HttpOnly cookie on a successful sign-in, and the browser sends it back. The
session token is never exposed to the JavaScript of the page.

The app reads the session with `GET /auth/session`. A `SESSION_INVALID`
response means "not signed in" and must not be rendered as an error banner.
