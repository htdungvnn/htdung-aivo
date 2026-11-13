# CI/CD Audit Findings

Status: in progress. Each item is verified against the actual repository.

## Confirmed defects

### 1. `apps/mobile` typecheck fails in a clean checkout (CI blocker)

`apps/mobile/expo-env.d.ts` is git-ignored (`apps/mobile/.gitignore:10`) and
therefore absent on the runner. The file carries
`/// <reference types="expo/types" />`, which is what declares the ambient
`declare module '*.css'` in `expo/types/global.d.ts`.

Without it, `tsc --noEmit` fails:

```
src/components/animated-icon.web.tsx(5,21): error TS2307: Cannot find module
  './animated-icon.module.css' or its corresponding type declarations.
src/constants/theme.ts(6,8): error TS2882: Cannot find module or type
  declarations for side-effect import of '@/global.css'.
```

Reproduced in a clean clone of `origin/main`:

```
cd /tmp/aivo-m && pnpm install --frozen-lockfile
pnpm turbo run check-types --filter=mobile   # fails, exit 2
```

The `Type check` job in `ci.yml` and the `validate` job in
`deploy-production.yml` both run this task, so both fail.

### 2. `cf whoami` does not exist

`deploy-production.yml` runs `pnpm --filter web exec cf whoami`. The `cf` CLI
exposes `cf auth whoami`; the top-level `whoami` command does not exist:

```
┌ Error
│ Unknown command: whoami
└
```

The `Authenticate with Cloudflare` step of the `deploy-web` job therefore fails
before the deployment starts.

### 3. `wrangler preview --json` output does not contain `.preview.urls`

`preview.yml` parses the preview URL with:

```bash
url="$(printf '%s' "$output" | jq -er '.preview.urls[0]')"
```

The `--json` payload of `wrangler preview` is written by `writeOutput` in
`apps/api/node_modules/wrangler/wrangler-dist/cli.js` and has the shape:

```json
{
  "type": "preview",
  "version": 1,
  "worker_name": "api",
  "preview_id": "...",
  "preview_name": "pr-123",
  "preview_slug": "...",
  "preview_urls": ["..."],
  "deployment_id": "...",
  "deployment_urls": ["..."]
}
```

The key is `preview_urls` (plural, top level). There is no `preview` object and
no `urls` key, so `jq -er '.preview.urls[0]'` exits non-zero and the
`api-preview` job fails.

The `--json` flag prints the human summary to stdout as well, and the JSON
payload is written to the file named by `WRANGLER_OUTPUT_FILE_PATH`. The
reliable source for the URL is therefore `preview_urls[0]` of the JSON payload.

## Verified as correct

- `pnpm install --frozen-lockfile` resolves against the root `pnpm-lock.yaml`;
  the nested `apps/web/pnpm-lock.yaml` and `apps/api/pnpm-lock.yaml` are not
  tracked by git.
- `turbo run lint|check-types|test|build --filter=...[origin/main]` resolves,
  because `actions/checkout` with `fetch-depth: 0` fetches
  `+refs/heads/*:refs/remotes/origin/*`, so `origin/main` exists locally.
- `pnpm audit --audit-level=high` exits 0. Four moderate advisories remain.
- The Playwright suite passes: 28 tests, `apps/web/e2e`.
- The web build succeeds from a clean tree.
- `wrangler deploy --dry-run` accepts `apps/api/wrangler.jsonc` with the
  `previews` block.
- `wrangler preview delete --name <n> --skip-confirmation` exists.
- `cf previews deploy` and `cf previews delete` exist.
- All pinned action SHAs resolve to real commits.
- The `previews` block in `apps/api/wrangler.jsonc` declares no `d1_databases`
  and no `send_email`, and `ensurePreviewsConfig` returns the configured
  `previews` block verbatim when it is present, so the preview cannot bind the
  production database.
- `apps/api/src/index.ts` `/health` reads no binding, so a preview without D1
  answers it.
