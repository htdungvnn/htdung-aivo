# CI/CD Runbook — 12. Manual configuration checklist

> [CI/CD Runbook](README.md) · Part 4 of 4 · [← Previous](03-the-preview-flow.md)

## 12. Manual configuration checklist

Everything in this list has to be done once, by a human.

### GitHub

- [ ] Create the `production` environment and add the required reviewers.
- [ ] Restrict `production` to the `main` branch.
- [ ] Create the `mobile` environment and add the required reviewers.
- [ ] Add the repository secret `CLOUDFLARE_API_TOKEN`.
- [ ] Add the repository secret `CLOUDFLARE_ACCOUNT_ID`.
- [ ] Add the environment secrets `CLOUDFLARE_API_TOKEN` and
      `CLOUDFLARE_ACCOUNT_ID` to `production`.
- [ ] Add the environment secret `EXPO_TOKEN` to `mobile`.
- [ ] Add the environment secrets `APP_STORE_CONNECT_KEY_ID`,
      `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_KEY` and
      `PLAY_SERVICE_ACCOUNT_KEY` to `mobile`.
- [ ] Add the environment variable `ASC_APP_ID` to `mobile`.
- [ ] Add the repository variables `AIVO_API_URL` and `AIVO_WEB_URL`.
- [ ] Optionally add the repository secret `AIVO_RUNNER_TOKEN`: a fine-grained
      personal access token with the repository permission
      **Administration: Read-only** and access to this repository. The
      `Detect the runner` job uses it to read the registered runners of the
      repository, so the automatic mode can pick the self-hosted machines.
      Without it the job calls the API with the token of the workflow, and
      when that call fails, the run falls back to the hosted runners.

> The `preflight` job of `deploy-production.yml` fails the release and names
> the missing value, so a push to `main` on an unconfigured repository fails
> immediately instead of after the whole quality gate. The same applies to the
> `production` environment secrets: a secret that is only on the environment is
> not visible to `preflight`, because the job does not declare the environment.

- [ ] Enable branch protection on `main` and require the checks `Lint`,
      `Type check`, `Test`, `Docs`, `Build`, `Security`, `Web end-to-end tests`
      and `Mobile CI`.
- [ ] Require the `production` environment for the `deploy-production.yml`
      workflow.
- [ ] Review `.gitleaks.toml` and add the path of any internal directory that
      holds a credential but is not covered by the current allow list.
- [ ] Confirm that `docs/` is tracked. The `.gitignore` used to exclude the
      whole directory, which meant that the feature specifications in
      `docs/features/` were never in version control. Check with
      `git ls-files docs | head`.

### Cloudflare

- [ ] Create the API token with the permissions in section 5.2.
- [ ] Set `AUTH_SESSION_SECRET` on the `api` Worker.
- [ ] Set `AUTH_API_BASE_URL` on the `api` Worker.
- [ ] Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- [ ] Set `FACEBOOK_CLIENT_ID` and `FACEBOOK_CLIENT_SECRET`.
- [ ] Set `EMAIL_FROM`.
- [ ] Register `https://<api-host>/auth/oauth/google/callback` in the Google
      Cloud Console.
- [ ] Register `https://<api-host>/auth/oauth/facebook/callback` in the Meta
      developer dashboard.
- [ ] Verify the sending domain in the Cloudflare Email Service.
- [ ] Set `AUTH_WEB_ALLOWED_REDIRECTS` to the real web origins.
- [ ] Confirm that `workers.dev` is enabled for both Workers.

### Expo

- [ ] Run `npx eas-cli init` in `apps/mobile`.
- [ ] Commit the updated `apps/mobile/eas.json` and `apps/mobile/app.json`.
- [ ] Set up the iOS signing credentials with `eas credentials`.
- [ ] Set up the Google Play service account key and store it as the
      `PLAY_SERVICE_ACCOUNT_KEY` secret.
- [ ] Optionally run `npx expo install expo-updates` and
      `npx eas-cli update:configure` to enable EAS Update.

### Repository

- [ ] Commit `docs/` — it used to be git-ignored, which meant the feature
      specifications in `docs/features/` were never versioned.

---

## 13. Verifying the pipeline locally

### 13.1 The CI equivalent

```bash
# Install exactly what CI installs.
pnpm install --frozen-lockfile

# The four quality gates.
pnpm lint
pnpm check-types
pnpm test
pnpm build

# The security checks.
pnpm audit --audit-level=high
```

### 13.2 The affected filter

```bash
# Only the web app and the packages it depends on.
pnpm turbo run lint --filter=web --dry=json

# Everything that changed since the main branch, plus its dependents.
pnpm turbo run lint '--filter=...[origin/main]' --dry=json

# The same for the other tasks.
pnpm turbo run check-types '--filter=...[origin/main]' --dry=json
pnpm turbo run test '--filter=...[origin/main]' --dry=json
pnpm turbo run build '--filter=...[origin/main]' --dry=json
```

The `--dry=json` output lists the selected `packages` and `tasks`, which is
the quickest way to confirm that the filter behaves as expected. Quote the
filter in zsh, because `[origin/main]` is a glob pattern.

### 13.3 The end-to-end tests

```bash
# Install the browser once.
pnpm --filter web exec playwright install chromium

# Build and run against the production output.
pnpm --filter web build
pnpm --filter web test:e2e

# Or let Playwright start the preview server itself.
pnpm --filter web exec playwright test
```

The Playwright configuration starts `vite preview` on port 4173. Set
`PLAYWRIGHT_BASE_URL` to test against a different address.

### 13.4 The preview, without deploying anything

```bash
cd apps/api
pnpm exec wrangler preview --name local-check --json

# Then open the printed URL and check /health.
```

This creates a real preview on Cloudflare. Delete it afterwards:

```bash
pnpm exec wrangler preview delete --name local-check --skip-confirmation
```

### 13.5 The migration, without touching production

```bash
cd apps/api
pnpm exec wrangler d1 migrations list aivo --local
pnpm exec wrangler d1 migrations apply aivo --local
```

Never run `--remote` outside of the release workflow.

---

[CI/CD Runbook](README.md) · Part 4 of 4 · [← Previous](03-the-preview-flow.md)
