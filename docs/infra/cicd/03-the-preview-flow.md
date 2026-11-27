# CI/CD Runbook — 7. The preview flow

> [CI/CD Runbook](README.md) · Part 3 of 4 · [← Previous](02-runtime-and-dependency-versions.md) · [Next →](04-manual-configuration-checklist.md)

## 7. The preview flow

There is no preview flow since `preview.yml` was removed (§2.2). A change is
reviewed through the checks of `ci.yml` and a local run:

```bash
pnpm --filter api dev       # the Worker, with the local D1
pnpm --filter web preview   # a production build of the web app
```

If previews come back, they need a separate D1 database and the email binding
in the `previews` block of `apps/api/wrangler.jsonc`; without them a preview
can only answer `/health`.

---

## 8. The production release flow

### 8.1 The order

```text
validate → migrate → deploy-api → deploy-web → smoke
```

1. **validate** — the whole workspace is linted, type checked, tested and
   built. Nothing has been touched in Cloudflare at this point.
2. **migrate** — the pending D1 migrations are applied. This only runs when
   `apps/api/migrations/**` changed in the pushed commit.
3. **deploy-api** — the API Worker is deployed with `DEPLOY_VERSION` set to
   the git SHA.
4. **deploy-web** — the web Worker is deployed.
5. **smoke** — the API `/health` must report the released SHA, and the web
   home page must answer with 200.

**The web deployment must export `NEXT_PUBLIC_AIVO_API_URL`.** Vinext inlines
`NEXT_PUBLIC_*` variables into the client bundle at build time. Without the
variable the shipped web app falls back to `http://localhost:8787` and every
API call from the browser fails, even though the Worker itself deployed
correctly.

```yaml
env:
  NEXT_PUBLIC_AIVO_API_URL: ${{ vars.AIVO_API_URL }}
```

The value comes from the repository variable `AIVO_API_URL`, which is the same
address the smoke test checks. It is a public URL, so it is a variable and not
a secret.

**The deployed Worker version id is a UUID.** The release records the version
that was just deployed with:

```bash
version="$(pnpm exec wrangler versions list --json | jq -er '.[-1].id')"
```

Do not try to extract it with a hex pattern such as `[0-9a-f]{32}`: the
Cloudflare version id has the UUID shape
`12345678-1234-1234-1234-123456789abc`.

### 8.2 What to do when a step fails

| Step         | What is live                 | What to do                                                                                   |
| ------------ | ---------------------------- | -------------------------------------------------------------------------------------------- |
| `validate`   | The previous release         | Fix the failure and push. Nothing to clean up.                                               |
| `migrate`    | The previous release         | The schema is ahead of the code, which is safe. Fix the migration file or apply it manually. |
| `deploy-api` | The previous API             | The API may be half updated. Roll back with `wrangler rollback`.                             |
| `deploy-web` | The new API, the old web app | Roll the web Worker back.                                                                    |
| `smoke`      | The new release              | Roll back immediately, then investigate.                                                     |

### 8.3 Protecting the release

The `production` environment should be configured with:

- **Required reviewers**, so that a release can only start after a human
  approves it.
- **Deployment branch rule**: only `main` may deploy to `production`.
- **Environment secrets**: only `CLOUDFLARE_API_TOKEN` and
  `CLOUDFLARE_ACCOUNT_ID` live here, and they are not readable by any other
  workflow.

The `mobile` environment should be configured with required reviewers as
well, because it can publish to the stores.

---

## 9. The database migration strategy

### 9.1 Rules

1. **A migration is applied before the new code is deployed.** The schema is
   always at least as new as the code that runs against it.
2. **Every migration is backward compatible.** The previous release must keep
   working against the migrated schema. That is what makes a rollback of the
   Worker safe.
3. **A migration is never destructive within a release.** Renaming a column
   means adding the new column, deploying the code that uses it, and removing
   the old column in a later release.
4. **The migration step is idempotent.** `wrangler d1 migrations list` shows
   what is pending and `wrangler d1 migrations apply` only applies the
   pending ones, so a re-run of the workflow is harmless.

### 9.2 The practical rules

```text
Good:  ADD COLUMN, CREATE TABLE, CREATE INDEX, ADD a nullable column
Bad:   DROP COLUMN, DROP TABLE, RENAME COLUMN, ADD a NOT NULL column
       without a default
```

For a column that must become `NOT NULL`:

```sql
-- 1. Add the column with a default.
ALTER TABLE users ADD COLUMN nickname TEXT NOT NULL DEFAULT '';

-- 2. Deploy the code that writes the column.

-- 3. In a later release, drop the default.
ALTER TABLE users ALTER COLUMN nickname DROP DEFAULT;
```

### 9.3 There is no automatic down migration

Cloudflare D1 does not roll a migration back automatically. The rollback of a
schema change is a manual operation.

**To roll a migration back:**

1. Identify what the migration did:

   ```bash
   cd apps/api
   pnpm exec wrangler d1 migrations list aivo --remote
   ```

2. Write the reverse SQL by hand, based on
   `apps/api/migrations/<name>.sql`.

3. Apply it against the remote database. The example drops the `nickname`
   column of the `auth_user` table:

   ```bash
   pnpm exec wrangler d1 execute aivo --remote --command "DROP COLUMN nickname;"
   ```

4. Record the change. The `d1_migrations` table still lists the migration as
   applied, so remove the row if the migration must be re-applied later:

   ```bash
   pnpm exec wrangler d1 execute aivo --remote \
     --command "DELETE FROM d1_migrations WHERE name = '0001_aivo_auth.sql';"
   ```

Because step 4 is destructive and manual, the preferred path is always to fix
the code and move forward, not to revert the schema.

### 9.4 The seed of AIVO

The seed is the data the product reads but never writes: the observed prices
of the curated library, the templates of the programs, the guides of the
exercises and the state of the switch of the AI.

**The seed is data, never schema.** The tables are created by the migrations
of `apps/api/migrations`, and the rows are written by the files of
`packages/seed/sql`. A migration and a seed file never travel together, so a
change of the schema never rewrites the rows and a release can apply them in
the order it needs.

**The seed is generated, never written by hand.** The files of
`packages/seed/sql` are the output of the builders of `packages/seed`, and
the output is committed. A deploy never depends on the generator running.

```bash
# Regenerate the files after a change of the packages.
node scripts/generate-seed-data.mjs
```

**The seed is idempotent.** Every statement is `INSERT OR IGNORE`, so
applying the seed twice writes the same rows and never fails. A row an
operator changed by hand is never overwritten by the seed.

**The release applies the seed after the migrations.** The step is skipped
when no file of the seed changed, so a release that touches nothing of the
seed does not write to the database for nothing.

```bash
# Apply the migrations and the seed to the local database.
node scripts/apply-seed.mjs --local

# Apply the rows only, to the remote database.
node scripts/apply-seed.mjs --remote --seed-only
```

**The gate of the database.** The `Database` job of `ci.yml` applies the
migrations and the seed to a local D1 database with Wrangler, and asserts
that every table of the seed holds a row. The local database starts empty on
every run, so the job proves that the seed builds a database that does not
exist yet.

The check of the docs job, `scripts/ci/check-seed-data.mjs`, compares the
committed files with the output of the builders and builds the same database
in memory with `node:sqlite`. The two checks are complementary: the first
proves that the seed and the packages agree, the second proves that the seed
applies to the schema the migrations create.

---

## 10. Rollback

### 10.1 The API Worker

```bash
cd apps/api

# List the recent versions.
pnpm exec wrangler versions list

# Roll back to a specific version.
pnpm exec wrangler rollback <version-id> --message "Rollback to the previous release"

# Or deploy a specific version explicitly.
pnpm exec wrangler versions deploy <version-id>
```

`wrangler rollback` accepts a version id and re-promotes that version to
100% of the traffic. `wrangler versions list` prints the ten most recent
versions with their ids.

### 10.2 The web Worker

The web Worker is deployed through `vinext-cloudflare deploy`, which uses the
same Cloudflare versioning underneath. The `cf` CLI has no `versions`
subcommand, so the rollback goes through Wrangler against the same Worker:

```bash
cd apps/web
pnpm exec wrangler versions list --name web
pnpm exec wrangler rollback <version-id> --name web --message "Rollback to the previous release"
```

The Worker name is `web`, which comes from
`apps/web/cloudflare.config.ts`.

### 10.3 The database

See section 9.3. The Worker can be rolled back immediately; the schema
change has to be undone by hand.

### 10.4 The mobile app

**A published mobile release cannot be rolled back.** Once a build is
approved by the App Store or Google Play it is available to users, and the
store rules do not allow replacing a binary.

The recovery options are:

- Ship a fix in the next build.
- Ship a JavaScript-only fix through EAS Update, which reaches the users
  without a store review.

This is why the mobile pipeline is manual and why `build-production` is
separate from `build-preview`.

---

## 11. Troubleshooting

### 11.1 `pnpm install --frozen-lockfile` fails

```text
ERR_PNPM_OUTDATED_LOCKFILE  Cannot install with "frozen-lockfile" because pnpm-lock.yaml is not up to date with package.json
```

The lockfile does not match `package.json`. Run `pnpm install` locally, commit
the updated `pnpm-lock.yaml`, and push again. Never delete the lockfile.

### 11.2 The turbo cache serves a stale result

```text
Tasks:    6 successful, 6 total
Cached:  6 cached, 6 total
```

A cached result means turbo believes nothing that the task depends on has
changed. To clear the local cache:

```bash
rm -rf node_modules/.cache/turbo .turbo
pnpm turbo run lint --force
```

The cache directory of Turborepo is `.turbo/cache` in the workspace root. The
`actions/cache` step of the workflows uses that path, because
`node_modules/.cache/turbo` does not exist and the action then reports
`Path Validation Error: Path(s) specified in the action for caching do(es) not
exist` and saves no cache at all.

In CI the cache key includes the git SHA and a hash of `turbo.json` and
`pnpm-lock.yaml`, so a stale result across commits is not expected. If it
happens, the `restore-keys` fallback may serve an older entry; use
`pnpm turbo run <task> --force` locally to confirm that the code is correct.

### 11.3 The affected filter does not work

```text
error: failed to find commit "origin/main"
```

The checkout is too shallow. The quality jobs check out with
`fetch-depth: 0`. If the filter selects every package, that is normal when
many files changed.

**The quality jobs run zero tasks.** That happens when the base reference is
`origin/main` on a push to `main`: the push already advanced `origin/main` to
HEAD, so the diff is empty. The `changes` job resolves the base to
`github.event.before` for that event, and the `turbo-base` output carries it to
every quality job.

**Every job of a pull request is skipped.** That happens when the change
detection reports no change. The detection reads git through
`scripts/ci/detect-changes.sh`, so it only reports no change when the pull
request genuinely changes nothing. Run the script locally to see what it
reports:

```bash
bash scripts/ci/detect-changes.sh origin/main
```

### 11.4 `wrangler` fails to authenticate

```text
Authentication Error [code: 10000]: The CLOUDFLARE_API_TOKEN environment variable is not set
```

- The secret is not visible to the job. Check that the job declares the
  environment that holds the secret.
- The token has expired or was revoked. Create a new one.
- `CLOUDFLARE_ACCOUNT_ID` is missing or points at the wrong account.

The `preflight` job of `deploy-production.yml` reports a missing secret before
anything else runs, so this error usually means the secret is present but
invalid.

Verify the credentials before the deployment step:

```bash
pnpm --filter api exec wrangler whoami --json
```

> Use `--json`. Without it `wrangler whoami` exits with `0` even when it is
> not authenticated, so it cannot be used as a gate. The same applies to
> `cf auth whoami`, which reports the failure in its JSON output instead of
> the exit code.

### 11.5 The D1 migration fails

```text
✘ [ERROR] A migration with the name 0001_aivo_auth.sql was already applied
```

The migration was applied before. Check the state:

```bash
pnpm exec wrangler d1 migrations list aivo --remote
```

If the schema is already correct, the failure is caused by a migration file
that was edited after it was applied. Add a new migration file instead of
editing the applied one.

If the migration itself is broken, write the reverse SQL by hand, see
section 9.3.

### 11.6 The gitleaks scan fails

```text
Finding:     ...github_pat_<REDACTED>
RuleID:      github-fine-grained-pat
File:        .cursor/mcp.json
```

The scanner found a credential. Check the `File` field first:

- A file under `.cursor/`, `.playwright-mcp/` or a build output directory is
  a false positive that the allow list in `.gitleaks.toml` should already
  cover. If it is reported anyway, the allow list needs the path added.
- A source file means a real credential was committed. **Revoke it first**,
  then remove it from the file. Removing it from the latest commit is not
  enough: the secret stays in the git history, so the repository has to be
  rewritten with `git filter-repo` or the affected history has to be
  force-pushed.

If the scan reports a leak in a build artifact such as
`apps/web/.cloudflare/output/.../vinext-server.json`, the finding is the
auto-generated Next.js prerender secret. It is not a credential; the build
output directories are excluded for that reason.

> The `gitleaks-action` reads its configuration from the environment, not
> from `inputs`. It discovers `.gitleaks.toml` in the repository root on its
> own. Passing a `config_path` input has no effect.

**The action fails with `Resource not accessible by integration`.**

```text
RequestError [HttpError]: Resource not accessible by integration
```

The `security` job needs the `pull-requests: read` permission. The action
reads the commits of a pull request through the API, and without the
permission the request is rejected. The permission is declared on the job:

```yaml
permissions:
  contents: read
  pull-requests: read
```

### 11.7 The EAS build fails

| Message                                    | Cause                                         | Fix                                                 |
| ------------------------------------------ | --------------------------------------------- | --------------------------------------------------- |
| `An Expo project has not been initialized` | `eas init` was never run                      | Run `eas init` and commit `eas.json` and `app.json` |
| `Project ID mismatch`                      | `extra.eas.projectId` and `eas.json` disagree | Re-run `eas init`                                   |
| `Invalid credentials` for iOS              | The signing certificate is missing            | `eas credentials` to set them up                    |
| `Build failed: ... node_modules`           | The lockfile is out of date                   | `pnpm install` and commit the lockfile              |

### 11.8 The Playwright job fails

```text
Error: Executable doesn't exist at /home/runner/.cache/ms-playwright/...
```

The browser was not installed. The job runs
`pnpm --filter web exec playwright install --with-deps chromium` before the
tests. On a local machine only `chromium` can be installed, because
`--with-deps` needs root:

```bash
pnpm --filter web exec playwright install chromium
```

```text
Error: Timed out waiting for the web server to start
```

The preview server did not come up. Run the build first:

```bash
pnpm --filter web build
pnpm --filter web exec playwright test
```

### 11.9 A job of `ci.yml` is skipped

The change detection reports no change for that workspace. It reads git
through `scripts/ci/detect-changes.sh`, so it only reports no change when the
pull request genuinely touches nothing. Run it locally to see what it
reports:

```bash
bash scripts/ci/detect-changes.sh origin/main
```

### 11.10 The web app calls `http://localhost:8787` in production

The `NEXT_PUBLIC_AIVO_API_URL` variable was not exported during the
deployment, so the client bundle kept its default value.

```bash
cd apps/web
NEXT_PUBLIC_AIVO_API_URL="https://api.aivo.website" \
  pnpm exec vinext-cloudflare deploy
```

The variable is inlined at build time, so a redeploy is required. The same
value has to be in the repository variable `AIVO_API_URL`.

### 11.11 The smoke test reports a version mismatch

```text
The live API reports version abc1234 but def5678 was released.
```

An older release won the race. This should not happen because of the
`deploy-production` concurrency group. Check that the group is still
`deploy-production` and that `cancel-in-progress` is `false`, then roll back
with `wrangler rollback`.

### 11.12 The EAS submit fails

| Message                                       | Cause                                                    | Fix                                                                      |
| --------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------ |
| `Set ascAppId in the submit profile`          | `ASC_APP_ID` is not set                                  | Add the `ASC_APP_ID` variable to the `mobile` environment                |
| `Invalid key: ...` or an authentication error | The `.p8` key was not written or the key id is wrong     | Check the `APP_STORE_CONNECT_KEY` and `APP_STORE_CONNECT_KEY_ID` secrets |
| `Cannot read the service account key file`    | `PLAY_SERVICE_ACCOUNT_KEY` is not set                    | Add the secret to the `mobile` environment                               |
| `The project does not support EAS Update`     | `expo-updates` is missing or `eas.json` has no `updates` | See section 6.5                                                          |

The submit step validates the credentials before it calls the CLI, so a
missing secret fails fast with a message that names the missing variable
instead of a stack trace from the EAS CLI.

### 11.13 The mobile type check fails on a clean runner

```text
error TS2307: Cannot find module '*.module.css' or its corresponding type declarations.
```

`apps/mobile/expo-env.d.ts` is git-ignored and therefore missing on the
runner. The tracked `apps/mobile/types/expo.d.ts` provides the same reference
to `expo/types`. If it is missing, restore it and confirm that
`apps/mobile/tsconfig.json` includes `types/**/*.d.ts`.

---

[CI/CD Runbook](README.md) · Part 3 of 4 · [← Previous](02-runtime-and-dependency-versions.md) · [Next →](04-manual-configuration-checklist.md)
