# CI/CD Runbook

This document describes the continuous integration and delivery setup for the
AIVO monorepo. It covers what runs, what each pipeline needs from you, and
how to recover when something fails.

---

## 1. Architecture overview

Four independent pipelines. Each one is triggered separately and never blocks
another.

```text
                        ┌──────────────────────────────────────────┐
   pull request ───────►│ ci.yml                                   │
   (opened /            │  changes → lint, types, test, build,    │
    synchronize /        │  security, web-e2e, mobile-ci           │
    reopened)            │  gate: PR cannot merge until green       │
                        └──────────────────────────────────────────┘

                        ┌──────────────────────────────────────────┐
   pull request ───────►│ preview.yml                              │
   (same triggers)      │  changes → api-preview, web-preview,     │
                        │  cleanup (on close)                      │
                        │  output: preview URL in a PR comment     │
                        │  never touches production D1             │
                        └──────────────────────────────────────────┘

   push to main ───────►┌──────────────────────────────────────────┐
                        │ deploy-production.yml                    │
                        │  preflight → validate → migrate →        │
                        │  deploy-api → deploy-web → smoke         │
                        │  concurrency: deploy-production,         │
                        │  never cancelled                         │
                        └──────────────────────────────────────────┘

   manual dispatch ────►┌──────────────────────────────────────────┐
                        │ mobile.yml                               │
                        │  operation: build-preview |              │
                        │  build-production | submit | update      │
                        │  never runs on merge                    │
                        └──────────────────────────────────────────┘
```

The dependency direction between the pipelines is one way only:

```text
   ci.yml  ──►  preview.yml  ──►  deploy-production.yml
   (gate)         (evidence)         (release)

   mobile.yml is standalone: it never reads from the other pipelines.
```

The three pipelines are triggered by the same event but are not chained
through `workflow_run` or `needs` across workflows. `preview.yml` and
`deploy-production.yml` do not wait for `ci.yml`; the branch protection rules
are what guarantee that a release only happens from a commit that passed the
gate. That keeps the workflows independent, which means a failure in one of
them cannot silently block the others.

`deploy-production.yml` re-runs the quality tasks itself in its `validate`
job, so a release never depends on the state of an earlier workflow run.

---

## 2. Workflows

### 2.1 `ci.yml` — the quality gate

| Trigger                  | Events                              |
| ------------------------ | ----------------------------------- |
| `pull_request` to `main` | `opened`, `synchronize`, `reopened` |
| `push` to `main`         | —                                   |

**Concurrency.** `ci-<workflow>-<pr number or run id>`, with
`cancel-in-progress` enabled only for pull requests. A new push to a pull
request cancels the previous run, because only the newest commit matters. A
push to `main` is never cancelled, so a release is never interrupted.

**Jobs.**

| Job         | Depends on | Runs when                                 | What it does                                                |
| ----------- | ---------- | ----------------------------------------- | ----------------------------------------------------------- |
| `changes`   | —          | always                                    | Classifies the changed workspaces with `scripts/ci/detect-changes.sh` |
| `lint`      | `changes`  | any workspace changed                     | `turbo run lint --filter=...[$base]`                        |
| `types`     | `changes`  | any workspace changed                     | `turbo run check-types --filter=...[$base]`                 |
| `test`      | `changes`  | any workspace changed                     | `turbo run test --filter=...[$base]`                        |
| `docs`      | `changes`  | any workspace, document or script changed | The five checks of the documentation, described below       |
| `build`     | `changes`  | any workspace changed                     | `turbo run build --filter=...[$base]`                       |
| `security`  | —          | always                                    | `pnpm audit`, gitleaks scan, secret-file check              |
| `web-e2e`   | `changes`  | `apps/web/**` or `packages/**` changed    | Playwright suite against `vite preview`                     |
| `mobile-ci` | `changes`  | `apps/mobile/**` or `packages/**` changed | Mobile type check, unit tests and Expo dependency check     |

**Affected filtering.** `--filter=...[$base]` selects the packages that
changed since the base reference plus everything that depends on them. This is
why the quality jobs check out the full history (`fetch-depth: 0`): the
reference commit has to exist locally for the filter to resolve.

**The change detection reads git, not the GitHub API.** The detection lives in
`scripts/ci/detect-changes.sh`:

```bash
bash scripts/ci/detect-changes.sh origin/main >> "$GITHUB_OUTPUT"
```

It resolves the reference to a commit, compares it with `HEAD` through the
merge base, and prints one `key=value` line per filter: `api`, `web`,
`mobile`, `packages`, `migrations` and `any`.

The `any` filter covers the workspaces, the workflow files, the
configuration of the secret scan, the documentation (`docs/**`) and the
scripts of the gate (`scripts/**`). A change of a document or of a check
therefore runs the quality jobs, and never passes unnoticed.

The `dorny/paths-filter` action was removed from both `ci.yml` and
`preview.yml`. It reads the changed files from the GitHub API when a token is
available, and the API describes the pull request while the checkout of a
`pull_request` event holds the **merge commit** of the pull request. The two
disagree, so the action reported "Detected 0 changed files" and every quality
job was silently skipped on a pull request. The git based detection also works
for a pull request from a fork, where the token of the repository is not
available.

When the reference cannot be resolved at all, every tracked file counts as
changed and every filter is enabled. That is the safe direction: the gate
then runs every job instead of skipping it. The same applies when the
reference and `HEAD` have no common ancestor, which happens only on a
rewritten history.

**The base reference is not always `origin/main`.** The `changes` job resolves
it in the `turbo-base` step:

| Event            | Base                  | Why                                                                                                                                                    |
| ---------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pull_request`   | `origin/main`         | Turborepo diffs HEAD against the merge base with it.                                                                                                   |
| `push` to `main` | `github.event.before` | The push already advanced `origin/main` to HEAD, so the diff against `origin/main` would be empty and every quality job would silently run zero tasks. |
| first push       | `origin/main`         | `github.event.before` is the all-zero SHA when a branch is created.                                                                                    |

Using the wrong base is the difference between "the quality gate ran" and
"the quality gate ran zero tasks and reported success". The `turbo-base`
output is used by every quality job for exactly this reason.

**Branch protection.** Configure the following as required status checks so a
pull request cannot merge while any of them is red:

- `Lint`
- `Type check`
- `Test`
- `Build`
- `Security`
- `Docs`
- `Web end-to-end tests`
- `Mobile CI`

A job that is skipped because nothing relevant changed reports as **skipped**,
not as passed. GitHub treats a skipped required check as successful, but the
`changes` job guarantees that the check that actually matters for a given
change is never skipped by accident.

**The docs job keeps the documentation true.** The documentation of the
repository is written by hand, so it drifts from the code: a route is added
and the endpoint table does not mention it, a file is renamed and the note
still points at the old path. The job runs five checks that compare the
documentation with the code:

| Script                                  | What it compares                                       |
| --------------------------------------- | ------------------------------------------------------ |
| `scripts/ci/check-api-reference.mjs`    | The endpoint table of `docs/features/api-reference.md` with the routes the Worker serves. |
| `scripts/ci/check-docs-language.mjs`    | The documentation with the rule that it is written in English. |
| `scripts/ci/check-doc-paths.mjs`        | Every path the documentation names with the tree of the repository. |
| `scripts/ci/check-doc-migrations.mjs`   | Every migration the documentation names with `apps/api/migrations`. |
| `scripts/ci/check-navigation-routes.mjs`| The route table of the navigation note with `packages/navigation/src/routes.ts`. |

The language check is deliberately narrow. AIVO is a Vietnam-first product,
so the documentation quotes the copy of the interface, the names of the
dishes of the food library and the names of the Vietnamese legal texts. Those
are data, not prose. The check fails only on a line that holds Vietnamese and
no English at all, outside of a quoted literal and outside of a table.

Each script runs on its own and needs nothing but Node.js, so a developer can
run it locally before pushing. The `docs:check` script of the root runs all
five in one command:

```bash
pnpm docs:check
```

**Prettier is not part of the gate.** The repository has a `pnpm format`
script, but the existing sources are not formatted consistently with it, so a
`prettier --check` job would fail on files nobody touched. Formatting is
therefore left to the developer workflow (`pnpm format`) instead of blocking
every pull request. Adopt a check only after the whole repository is
formatted once.

**The security job always runs.** It is the one job that does not depend on the
`changes` job, because a dependency or a credential can be introduced by any
file. It performs four checks:

1. `pnpm audit --audit-level=high` — fails on a high or critical advisory.
   The advisories that no published version fixes are listed in the
   `auditConfig.ignoreGhsas` of `pnpm-workspace.yaml`, and the reasoning of
   every entry is written next to it.
2. `gitleaks/gitleaks-action` — scans the committed git history.
3. A tracked-secret-file check — asserts that `apps/api/.dev.vars`,
   `apps/api/.dev.vars.local`, `.dev.vars`, `.env` and `.env.local` are not
   tracked, that `apps/api/.dev.vars.example` **is** tracked, and that the
   example file contains no assigned values.
4. A working-tree gitleaks scan — downloads the official release, verifies it
   against the published SHA-256 checksum, and scans the **tracked** files of
   the checkout. This catches a credential that was added to a tracked file
   without being committed yet.

   The scan copies `git ls-files` into a temporary directory before it runs,
   so it never sees the dependencies, the build output or the local agent
   state of the runner. Scanning the checkout directly reported false
   positives, for example the OAuth token of a local agent configuration.

> The `security` job needs the `pull-requests: read` permission.
> `gitleaks/gitleaks-action` reads the commits of a pull request through the
> API. Without the permission the action failed with
> `RequestError [HttpError]: Resource not accessible by integration` and the
> secret scan never ran on a pull request.

**The gitleaks allow list lives in `.gitleaks.toml`.** It extends the default
ruleset and only adds path exclusions and a few placeholder patterns:

- `pnpm-lock.yaml` and the other lock files, which record integrity hashes.
- `.cursor/` and `.playwright-mcp/`, which hold local agent state and are
  git-ignored.
- The build output directories (`.cloudflare/`, `.dist/`, `.next/`, `.vinext/`),
  which contain auto-generated build secrets such as the Next.js prerender
  secret.
- The empty assignments in `apps/api/.dev.vars.example`, for example
  `AUTH_SESSION_SECRET=`.

> Do not redefine a default rule in `.gitleaks.toml`. Overriding a rule id
> replaces its regex, which silently disables the detection of real
> credentials while the scan still reports success. Extend the allow list
> instead.

**The mobile type check needs a tracked ambient declaration.** The Expo CLI
generates `apps/mobile/expo-env.d.ts`, which carries the reference to
`expo/types` and therefore the ambient `declare module '*.css'`. That file is
git-ignored, so on a clean runner it is missing and `tsc --noEmit` fails on
every CSS import with a "cannot find module" error.

The repository therefore tracks `apps/mobile/types/expo.d.ts`, which contains
the same reference, and `apps/mobile/tsconfig.json` includes `types/**/*.d.ts`.
The `mobile-ci` job type checks the app exactly like a local run does, so the
failure cannot reach a pull request unnoticed.

**The Expo dependency check is a warning, not a gate.** `expo install --check`
compares the installed versions against the SDK. A patch-level drift does not
break the native build, so the step runs with `continue-on-error: true` and
only reports what `npx expo install --fix` would change.

Verify the configuration locally with:

```bash
gitleaks detect --config .gitleaks.toml --source .        # git history
gitleaks detect --config .gitleaks.toml --no-git --source . # working tree
```

> The Turborepo cache lives in `.turbo/cache`, not in
> `node_modules/.cache/turbo`. The cache action reported
> `Path Validation Error: Path(s) specified in the action for caching do(es)
> not exist` and saved no cache at all with the wrong path.

> A scan that reports "no leaks found" only proves something when the scanner
> is known to detect the kind of secret that was planted. Verify the
> configuration with a positive control before trusting it. Build the fixture
> from parts so that the documentation itself is not flagged:
>
> ```bash
> printf 'const apiKey = "%s-%s"\n' "sk-proj" "abc123XYZ890defGHI456jkl789MNO012pqr345" > /tmp/planted.txt
> gitleaks detect --no-git --source /tmp
> ```
>
> The scan has to report the planted file. Note that some well-known example
> credentials, such as the `AKIAIOSFODNN7EXAMPLE` key from the AWS
> documentation, are excluded by the default ruleset and are therefore never
> reported.

### 2.2 `preview.yml` — pull request previews

| Trigger                  | Events                                        |
| ------------------------ | --------------------------------------------- |
| `pull_request` to `main` | `opened`, `synchronize`, `reopened`, `closed` |

**Jobs.**

| Job           | Runs when                              | What it does                                           |
| ------------- | -------------------------------------- | ------------------------------------------------------ |
| `changes`     | always                                 | Classifies the changed workspaces                      |
| `api-preview` | `apps/api/**` or `packages/**` changed | `wrangler preview --name pr-<n>`, probes `/health`     |
| `web-preview` | `apps/web/**` or `packages/**` changed | `vinext-cloudflare previews deploy pr-<n>`, probes `/` |
| `cleanup`     | pull request closed                    | Deletes the previews of the closed pull request        |

**The change detection reads git.** `preview.yml` uses the same
`scripts/ci/detect-changes.sh` as `ci.yml`, for the same reason. With
`dorny/paths-filter` the workflow reported "Detected 0 changed files" and no
preview was ever deployed.

**The web preview points at an API.** `NEXT_PUBLIC_AIVO_API_URL` is inlined
into the client bundle at build time. Without it the preview bundle calls
`http://localhost:8787`, which does not exist for a reviewer.

| Variable                  | Purpose                                          |
| ------------------------- | ------------------------------------------------ |
| `vars.AIVO_PREVIEW_API_URL` | The API the preview calls. Optional.           |
| `vars.AIVO_API_URL`         | The fallback when no preview API is configured. |

`AIVO_PREVIEW_API_URL` is useful when the API preview of the same pull
request should be reviewed. It cannot be a per-pull-request value, because a
repository variable is a single value; the preview URL of a pull request is
only known after `api-preview` ran. The fallback to the production API is
therefore the default, and the API preview of the pull request is linked in the
pull request comment next to the web preview URL.

**Safety.**

- The `previews` block in `apps/api/wrangler.jsonc` declares **no** D1
  binding and **no** email binding. Worker Previews do not inherit production
  settings, so a preview can never reach the production database.
- The `api` worker only exposes `/health` and `/message` without bindings, so
  the preview smoke test is meaningful even without a database.
- Pull requests from forks are skipped, because repository secrets are not
  available to them. The quality gate in `ci.yml` still runs for forks.

**Why Worker Previews and not `--preview-alias`.** Cloudflare's own
documentation states that aliased Version URLs do not create branch-isolated
resources and recommends `wrangler preview` for pull request testing. Worker
Previews give each branch its own URL, settings and observability, and they
are removed with a single `preview delete` command.

**How the preview URL is extracted.** `wrangler preview --json` writes a
JSONL file, one JSON object per line, to the path in the environment variable
`WRANGLER_OUTPUT_FILE_PATH`. The preview entry has `"type": "preview"` and
carries the URL in `preview_urls[0]`.

```bash
WRANGLER_OUTPUT_FILE_PATH="$RUNNER_TEMP/wrangler-output.jsonl" \
  pnpm exec wrangler preview --name pr-42 --json

url="$(jq -er 'select(.type == "preview") | .preview_urls[0]' \
  "$WRANGLER_OUTPUT_FILE_PATH" | head -n 1)"
```

Parsing stdout does not work: stdout mixes the human readable summary with the
structured output, and the field is `preview_urls`, not `preview.urls`.

**The web preview name is a flag, not a positional argument.**
`vinext-cloudflare previews deploy` rejects a positional argument:

```text
Unexpected argument: pr-42. Pass the Preview name with --preview-name <name>.
```

The correct invocation is:

```bash
pnpm exec vinext-cloudflare previews deploy --preview-name pr-42
```

The CLI prints the URL on a line of its own, so the URL is read from that
line instead of from the first `workers.dev` address in the output, which
could belong to an unrelated build step:

```bash
url="$(printf '%s' "$output" \
  | grep -Eo 'Preview URL: https://[a-zA-Z0-9.-]+' \
  | head -n 1 \
  | sed -E 's|^Preview URL: ||')"
```

### 2.3 `deploy-production.yml` — the release

| Trigger          | Events |
| ---------------- | ------ |
| `push` to `main` | —      |

**Concurrency.** `group: deploy-production`, `cancel-in-progress: false`.

GitHub keeps at most one running run and one pending run per concurrency
group. A new push does not cancel the running release; it replaces the pending
one. The result is that releases are applied strictly in order, oldest first,
and a slow release is never interrupted half way. This is what prevents an
older build from overwriting a newer one.

The `/health` endpoint reports the deployed git SHA, and the smoke test
compares it with the SHA of the commit being released. If they differ, the
release is reported as failed, because a different build won the race.

**Jobs.**

| Job          | Depends on                 | Environment  | What it does                                                              |
| ------------ | -------------------------- | ------------ | ------------------------------------------------------------------------- |
| `preflight`  | —                          | —            | Checks that the release secrets and variables exist                       |
| `validate`   | `preflight`                | —            | Lint, type check, test and build the whole workspace                      |
| `migrate`    | `validate`                 | `production` | Applies pending D1 migrations, only when `apps/api/migrations/**` changed |
| `deploy-api` | `validate`, `migrate`      | `production` | `wrangler deploy --minify` with `DEPLOY_VERSION`                          |
| `deploy-web` | `validate`, `deploy-api`   | `production` | `vinext-cloudflare deploy`                                                |
| `smoke`      | `deploy-api`, `deploy-web` | `production` | Checks the API `/health` version and the web home page                    |

The `preflight` job fails the release when `CLOUDFLARE_API_TOKEN`,
`CLOUDFLARE_ACCOUNT_ID`, `AIVO_API_URL` or `AIVO_WEB_URL` is missing, and it
names the missing value. Without it the pipeline would spend the whole quality
gate before it failed with an authentication error deep inside a deployment
step. The check reads the configuration and changes nothing on Cloudflare.

**The migration detection tolerates a manual dispatch.** The `migrate` job
compares `apps/api/migrations/**` between `github.event.before` and the
released SHA. On a manual dispatch `github.event.before` is an **empty
string**, and `git diff` then failed with `fatal: bad revision ''`, which
stopped the release before the migration.

The job now treats an empty or all-zero reference as "there is no previous
commit" and applies every pending migration. `wrangler d1 migrations apply` is
idempotent, so applying the pending migrations is always safe.

**Failure handling.**

| Failing job  | Consequence                                                                                                              | Recovery                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| `preflight`  | Nothing runs. The release never starts.                                                                                  | Add the missing secret or variable, then push again. |
| `validate`   | Nothing is deployed. The schema and the code are untouched.                                                              | Fix and push.                                        |
| `migrate`    | The Workers are not deployed. The schema is ahead of the code, which is safe because migrations are backward compatible. | Fix the migration, or deploy the old code manually.  |
| `deploy-api` | The web app is not deployed. The API may be running the new version.                                                     | Roll the Worker back, see section 10.                |
| `deploy-web` | The API runs the new version, the web app runs the old one.                                                              | Roll the web Worker back, see section 10.            |
| `smoke`      | The release is live but did not answer correctly.                                                                        | Roll back immediately, see section 10.               |

### 2.4 `mobile.yml` — Expo and EAS

**Trigger.** `workflow_dispatch` only. A merge into `main` never publishes a
mobile build, because store releases cannot be rolled back.

**Inputs.**

| Input       | Type   | Default         | Values                                                  |
| ----------- | ------ | --------------- | ------------------------------------------------------- |
| `operation` | choice | `build-preview` | `build-preview`, `build-production`, `submit`, `update` |
| `platform`  | choice | `all`           | `ios`, `android`, `all`                                 |
| `profile`   | choice | `preview`       | `preview`, `production`                                 |
| `message`   | string | empty           | Free-form build message                                 |
| `channel`   | string | empty           | The EAS Update channel. Only used by `update`.          |

**Behaviour per operation.**

| Operation          | Command                                    | Notes                                                                                                         |
| ------------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `build-preview`    | `eas build --profile <profile>`            | Internal distribution. The `preview` profile produces an APK and an ad-hoc IPA.                               |
| `build-production` | `eas build --profile production`           | Store distribution. `autoIncrement` is on.                                                                    |
| `submit`           | `eas submit --profile production --latest` | Needs the App Store Connect key and the Google Play service account key.                                      |
| `update`           | `eas update --channel <channel>`           | Only publishes when the project was initialised with `eas update:configure`. `eas update` has no `--profile`. |

The `platform` input is passed to the CLI unchanged. The EAS CLI accepts
`all` and builds for iOS and Android in one run.

`eas update` needs a target: it publishes to the `channel` input when it is
set, and to the `main` branch otherwise. In non-interactive mode the CLI also
requires a message, so the workflow falls back to the commit SHA when the
`message` input is empty.

**`eas update` requires `--environment` from Expo SDK 55 onwards.** The
workflow derives it from the channel, so a `preview` channel uses the
`preview` environment and the `production` channel uses the `production`
environment. Without the flag the CLI refuses to run.

**The `update` operation checks that the project can actually publish an
update.** Two things are required, and the job reports a notice instead of
failing when either is missing:

1. The `expo-updates` package must be a dependency. It is what delivers the
   update at runtime.
2. `eas.json` must have an `updates` section, which `eas update:configure`
   creates together with the branches and channels.

**The free-form inputs never reach the shell directly.** `message` and
`channel` are `type: string` inputs, and a `workflow_dispatch` input can
contain anything. Interpolating them straight into a `run:` block would turn
the input into shell code. They are passed through the step environment
instead:

```yaml
env:
  UPDATE_MESSAGE: ${{ inputs.message }}
  UPDATE_CHANNEL: ${{ inputs.channel }}
run: |
  message="$UPDATE_MESSAGE"
```

The same applies to the build message, which is passed as `BUILD_MESSAGE`.

**The EAS CLI install needs a relaxed build script policy.** The
`expo-github-action` installs the EAS CLI with `pnpm add` in a temporary
directory outside the repository. That directory has no workspace file, so pnpm
applies its default build script policy.

Since pnpm 12 that policy is strict: a dependency with a build script that is
not explicitly approved is an error, and the install of `eas-cli` pulls in
`dtrace-provider` and `protobufjs`, which both have one. The install therefore
fails with `ERR_PNPM_IGNORED_BUILDS` before the build even starts.

The `Set up EAS` step therefore sets the variable below:

```yaml
env:
  pnpm_config_strict_dep_builds: "false"
```

The variable applies to that step only, so the build script policy of the
repository stays strict for `pnpm install --frozen-lockfile`. The policy is not
relaxed for the whole workflow on purpose: the `allowBuilds` list of
`pnpm-workspace.yaml` is the reviewed list of the dependencies that may run a
build script, and a dependency that is missing from it must fail the install.

Do not "fix" this by adding `dtrace-provider` and `protobufjs` to
`allowBuilds`. They are not dependencies of the repository; they only exist in
the temporary installation of the CLI, and approving them in the workspace file
would widen the reviewed list for every install in the repository.

The `operation`, `platform` and `profile` inputs are `type: choice`, so their
value is always one of the declared options.

---

## 3. Runtime and dependency versions

| Tool                          | Version                                 | Source of truth                                               |
| ----------------------------- | --------------------------------------- | ------------------------------------------------------------- |
| Node.js                       | 24                                      | `package.json` → `engines.node`, `actions/setup-node`         |
| pnpm                          | 11.25.0                                 | `package.json` → `packageManager`, enabled through `corepack` |
| Turborepo                     | ^2.11.10                                | Root `devDependencies`                                        |
| TypeScript                    | 7.0.2 (root), 5.9.3 (api), 6.x (mobile) | Per-workspace `devDependencies`                               |
| Wrangler                      | ^4.160.0                                | `apps/api` → `devDependencies`                                |
| vinext / `@vinext/cloudflare` | latest                                  | `apps/web` → `dependencies`                                   |
| Cloudflare `cf` CLI           | latest                                  | `apps/web` → `devDependencies`                                |
| Expo SDK                      | 58 (`expo ~58.0.23`)                    | `apps/mobile` → `dependencies`                                |
| Expo Router                   | ~58.0.30                                | `apps/mobile` → `dependencies`                                |
| React Native                  | 0.88.1                                  | `apps/mobile` → `dependencies`                                |
| EAS CLI                       | `latest` at run time                    | `expo-github-action` → `eas-version`                          |
| Playwright                    | ^1.65.0                                 | `apps/web` → `devDependencies`                                |
| Vitest                        | ^4.1.12                                 | Forced by an `overrides` entry in `pnpm-workspace.yaml`       |

**Dependency overrides.** `pnpm-workspace.yaml` pins the transitive
development dependencies that `pnpm audit --audit-level=high` reports, so that
the security gate passes:

| Package         | Constraint | Reason                                     |
| --------------- | ---------- | ------------------------------------------ |
| `vitest`        | `^4.1.12`  | One vitest version for the whole workspace |
| `flatted`       | `^3.4.4`   | GHSA-2vqw-h2vv-4c53, GHSA-hj48-42vr-x3v9   |
| `picomatch`     | `^2.3.2`   | GHSA-mwqq-44jv-h5vq                        |
| `source-map-js` | `^1.2.2`   | GHSA-9x4h-8wgj-8xfg                        |
| `vite`          | `8.3.3`    | GHSA-g4jq-h2w9-997c                        |

`vite` is pinned to an exact version rather than a range so that the bundler
does not change underneath a release. 8.3.3 is the lowest release that fixes
the advisory. Raise it deliberately and re-run `pnpm build` afterwards.

**The advisories that no version fixes.** `pnpm-workspace.yaml` also carries an
`auditConfig.ignoreGhsas` list, for the advisories that no published version
resolves. Today it holds one entry:

| Advisory    | Package     | Why it is ignored                                                                                                    |
| ----------- | ----------- | --------------------------------------------------------------------------------------------------------------------- |
| `GHSA-fc5q-39xc-vjpf` | `picomatch` | Every published version is affected, up to and including the latest 4.0.7, so there is no version to upgrade to. The vulnerable path is a glob that an attacker would have to control; every package that pulls `picomatch` in this workspace matches a path the build or the test runner already knows. The package is never part of a shipped bundle: it is a transitive dependency of `vitest`, of `vite` and of the Expo Metro toolchain, all of which run on the developer machine or on the CI runner. |

The entry is reviewed on every dependency update. When a patched version of
`picomatch` is published, remove the entry **and** the `picomatch` override
above.

Four **moderate** advisories remain (`@humanfs/node`, `fflate`, `glob` and
`minimatch`). They all sit below the `high` threshold that the gate uses, they
only affect local tooling, and none of them has a fix that can be applied
without an upstream major upgrade. They are listed here so that the noise is
not mistaken for a new finding.

**Worker Previews require Wrangler 4.135.0 or later.** The pinned `^4.160.0`
satisfies this.

**GitHub Actions are pinned to commit SHAs**, never to a floating tag:

| Action                     | Tag  | Commit SHA                                 | Runtime |
| -------------------------- | ---- | ------------------------------------------ | ------- |
| `actions/checkout`         | `v6` | `d23441a48e516b6c34aea4fa41551a30e30af803` | node24  |
| `actions/setup-node`       | `v7` | `949feb2413d6458794dcd2491c4babbbce0c15c1` | node24  |
| `actions/cache`            | `v6` | `55cc8345863c7cc4c66a329aec7e433d2d1c52a9` | node24  |
| `actions/github-script`    | `v9` | `3a2844b7e9c422d3c10d287c895573f7108da1b3` | node24  |
| `actions/upload-artifact`  | `v7` | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | node24  |
| `gitleaks/gitleaks-action` | `v3` | `e0c47f4f8be36e29cdc102c57e68cb5cbf0e8d1e` | node24  |
| `expo/expo-github-action`  | `v9` | `5273c2136bd09c2a341fe3340d3e767ce5a13015` | node24  |

> `dorny/paths-filter` is no longer used. The change detection reads git
> through `scripts/ci/detect-changes.sh` instead, for the reason described in
> section 2.1.

> Every action runs on the Node 24 runtime. GitHub removed the Node 20
> runtime from the hosted runners, so an action that still declares
> `using: node20` fails to start. `actions/setup-node`, `actions/cache`,
> `actions/upload-artifact` and `actions/github-script` only publish a Node 24
> build in their next major version, which is why the table above does not use
> the previous majors.

---

## 4. GitHub secrets

Placeholders in the examples are never real values.

### 4.1 Repository secrets

Used by more than one workflow. These are available to every job of a
workflow, including jobs triggered by a pull request from a branch of the same
repository.

| Name                    | Purpose                                                          | Scope      |
| ----------------------- | ---------------------------------------------------------------- | ---------- |
| `CLOUDFLARE_API_TOKEN`  | Authenticates `wrangler` and the `cf` CLI against Cloudflare     | repository |
| `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account that owns the Workers and the D1 database | repository |

### 4.2 Environment secrets

Stored on a GitHub Environment, not on the repository. They are only readable
by a job that declares that environment.

| Name                          | Purpose                                        | Environment  |
| ----------------------------- | ---------------------------------------------- | ------------ |
| `CLOUDFLARE_API_TOKEN`        | Production deployment token, with write access | `production` |
| `CLOUDFLARE_ACCOUNT_ID`       | The Cloudflare account id                      | `production` |
| `EXPO_TOKEN`                  | Authenticates the EAS CLI                      | `mobile`     |
| `APP_STORE_CONNECT_KEY_ID`    | App Store Connect API key id                   | `mobile`     |
| `APP_STORE_CONNECT_ISSUER_ID` | App Store Connect API issuer id                | `mobile`     |
| `APP_STORE_CONNECT_KEY`       | App Store Connect API private key (`.p8`)      | `mobile`     |
| `PLAY_SERVICE_ACCOUNT_KEY`    | Google Play service account key, as JSON       | `mobile`     |

> The `preview` environment is declared in `preview.yml` but currently holds
> no secret of its own, so it falls back to the repository secrets. Add a
> separate `CLOUDFLARE_API_TOKEN` there if previews should use a restricted
> token.

### 4.3 Environment variables

Not secret. They hold the public addresses the smoke test checks and the
public identifiers of the store submissions.

| Name                   | Purpose                                                      | Scope                |
| ---------------------- | ------------------------------------------------------------ | -------------------- |
| `AIVO_API_URL`         | The public base URL of the API Worker                        | repository variable  |
| `AIVO_WEB_URL`         | The public base URL of the web Worker                        | repository variable  |
| `AIVO_PREVIEW_API_URL` | The API the web preview calls. Optional, falls back to `AIVO_API_URL` | repository variable  |
| `ASC_APP_ID`           | The App Store Connect app id, used by the `submit` operation | environment variable |

### 4.4 GitHub secrets versus Cloudflare Worker secrets

These are two different things and are never mixed:

- **GitHub secrets** authenticate the CI pipeline. They live in the GitHub
  repository or environment settings and are exposed to a workflow as
  environment variables.
- **Cloudflare Worker secrets** are the values the running Worker reads. They
  are set with `wrangler secret put` and are stored encrypted inside
  Cloudflare. They are never written to a file in the repository.

```text
GitHub Secret                     Cloudflare Worker Secret
─────────────                     ───────────────────────
CLOUDFLARE_API_TOKEN  ──▶ lets CI call the Cloudflare API
EXPO_TOKEN            ──▶ lets CI call the Expo API

AUTH_SESSION_SECRET   ──▶ read by the Worker at runtime
GOOGLE_CLIENT_SECRET  ──▶ read by the Worker at runtime
```

---

## 5. Cloudflare configuration

### 5.1 The account

| Item                    | Value                                  |
| ----------------------- | -------------------------------------- |
| Account name            | `htdung-aivo`                          |
| Account id              | `fb243e7d5e9d8f9abe092940eac52539`     |
| `workers.dev` subdomain | `htdung-aivo`                          |
| API Worker              | `api`                                  |
| Web Worker              | `web`                                  |
| D1 database             | `aivo`                                 |
| D1 database id          | `6da2a146-c4fe-4c6d-8fdf-37529659252e` |

The `workers.dev` subdomain is confirmed to exist, so preview URLs have the
form `pr-<n>-api.htdung-aivo.workers.dev` and `pr-<n>-web.htdung-aivo.workers.dev`.
Both Workers have `workers_dev` and `previews_enabled` set to `true`.

### 5.2 The API token

Create a token with the **Edit** template for Cloudflare Workers, plus the
permissions the release pipeline needs:

| Permission             | Why                                       |
| ---------------------- | ----------------------------------------- |
| Workers Scripts: Edit  | `wrangler deploy`, `wrangler preview`     |
| D1: Edit               | `wrangler d1 migrations apply --remote`   |
| Account Settings: Read | `wrangler whoami`, reading the account id |
| Workers Tail: Read     | Optional, only for debugging in CI        |

Never use the global API key. Never put the token into `wrangler.jsonc`.

### 5.3 Setting the Worker secrets

The Worker secrets are stored in Cloudflare, not in GitHub. Run these once
from `apps/api`:

```bash
# The HMAC secret for OTP, session token, OAuth state and exchange code hashing.
# Generate a fresh one for every environment.
openssl rand -base64 48
pnpm exec wrangler secret put AUTH_SESSION_SECRET

# The public base URL of the API. Used to build the OAuth callback URLs.
pnpm exec wrangler secret put AUTH_API_BASE_URL

# Google OAuth.
pnpm exec wrangler secret put GOOGLE_CLIENT_ID
pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET

# Facebook OAuth.
pnpm exec wrangler secret put FACEBOOK_CLIENT_ID
pnpm exec wrangler secret put FACEBOOK_CLIENT_SECRET

# The sender address for the OTP emails, through the Cloudflare Email Service.
pnpm exec wrangler secret put EMAIL_FROM

# The secret that protects the internal switch of the AI. Optional: without it
# the internal endpoints stay off.
openssl rand -base64 48
pnpm exec wrangler secret put AI_ADMIN_TOKEN
```

`wrangler secret put` prompts for the value and never echoes it.

**`AUTH_API_BASE_URL`** must match the public address of the Worker, which is
`https://api.aivo.website`. The OAuth callback URLs are derived from it:

```text
Google:  https://api.aivo.website/auth/oauth/google/callback
Facebook: https://api.aivo.website/auth/oauth/facebook/callback
```

Those exact URLs have to be registered in the Google Cloud Console
(OAuth client, redirect URI) and in the Meta developer dashboard (Facebook
Login, valid OAuth redirect URI).

**`EMAIL_FROM`** must be a domain that is verified in the Cloudflare Email
Service. It is the sender of the OTP email, not a secret, but it is stored as
a secret so that it can be changed without a code change.

The remaining configuration is a plain `var` and lives in
`apps/api/wrangler.jsonc`: the session and OTP lifetimes, the attempt limit,
the resend cooldown, the cookie name and the redirect allowlists.

### 5.4 The redirect allowlists

`AUTH_WEB_ALLOWED_REDIRECTS` and `AUTH_MOBILE_ALLOWED_REDIRECTS` are the
server-side allowlists. They are the only redirect destinations the API
accepts.

```text
AUTH_WEB_ALLOWED_REDIRECTS=https://web.aivo.website,http://localhost:5173
AUTH_MOBILE_ALLOWED_REDIRECTS=aivo://auth/callback
```

The first entry of `AUTH_WEB_ALLOWED_REDIRECTS` is the fallback destination of
a sign-in that does not name one, so it must be the production web app.

### 5.5 The local environment files

Every app reads its configuration from an environment file. The tracked files
carry the documented placeholders, the local files carry the real values and
are git-ignored.

The complete guide, including which tool reads which file and the loading
order, lives in [environment.md](./environment.md).

| File                         | Read by          | Contains                                  |
| ---------------------------- | ---------------- | ----------------------------------------- |
| `.env.example`               | the Turbo tasks  | the public addresses of the workspace     |
| `.env.local`                 | the Turbo tasks  | the same addresses, with the local values |
| `apps/api/.dev.vars.example` | the local Worker | the secrets of the Auth Service           |
| `apps/api/.dev.vars`         | the local Worker | the secrets of the Auth Service           |
| `apps/mobile/.env.example`   | the Expo CLI     | the public addresses of the mobile app    |
| `apps/mobile/.env.local`     | the Expo CLI     | the public addresses of the mobile app    |
| `apps/web/.env.example`      | Vite             | the public address of the API             |
| `apps/web/.env.local`        | Vite             | the public address of the API             |

The local files are created by copying the tracked example and adjusting the
values:

```bash
cp .env.example .env.local
cp apps/api/.dev.vars.example apps/api/.dev.vars
cp apps/mobile/.env.example apps/mobile/.env.local
cp apps/web/.env.example apps/web/.env.local
```

**The mobile app in the development mode talks to the deployed API.** The
Auth Service already runs on the Cloudflare Worker, so the app does not need a
local API to sign in. `EXPO_PUBLIC_AIVO_API_URL` therefore points at the
deployed address:

```text
EXPO_PUBLIC_AIVO_API_URL=https://api.aivo.website
```

The Expo CLI inlines every `EXPO_PUBLIC_*` variable into the JavaScript
bundle, so the dev server has to be restarted after a change. A variable that
is already present in the shell environment wins over the value in the file.

**The deep link is configurable too.** `EXPO_PUBLIC_AIVO_REDIRECT_URI` holds
the deep link the Auth Service redirects to after a successful OAuth login.
The value must be present in the `AUTH_MOBILE_ALLOWED_REDIRECTS` allowlist of
the API, otherwise the API rejects the post-authentication redirect.

**Every environment needs its own `AUTH_SESSION_SECRET`.** The secret hashes
the OTPs, the session tokens, the OAuth state and the exchange codes. A
secret that is shared between the local Worker and the deployed Worker lets a
value that was produced in one environment be replayed in the other, so each
environment gets a freshly generated one:

```bash
openssl rand -base64 48
```

---

## 6. Expo and EAS configuration

### 6.1 One-time setup

```bash
cd apps/mobile

# Log in to the Expo account.
npx eas-cli login

# Link the project to an Expo project. This writes `extra.eas.projectId`
# into app.json and `projectId` into eas.json.
npx eas-cli init
```

Both files must then be committed. The `eas.json` in this repository
deliberately **omits** `projectId`, because a project id cannot be invented.
The first `eas init` adds it.

`apps/mobile/app.json` likewise has no `extra.eas.projectId` yet. The same
`eas init` adds it.

**The mobile workflow refuses to run without the project link.** The preflight
step of `mobile.yml` asserts that `apps/mobile/app.json` declares
`extra.eas.projectId` and that `apps/mobile/eas.json` declares the same id.
Without the check the CLI fails with "Project ... is not linked to an Expo
project" only after it has already uploaded the sources, and the failure is
much harder to read than a preflight error.

### 6.2 The build profiles

`apps/mobile/eas.json` defines three build profiles and one submit profile.

| Profile       | Distribution | Channel       | Output                                    |
| ------------- | ------------ | ------------- | ----------------------------------------- |
| `development` | `internal`   | `development` | A development client, iOS simulator build |
| `preview`     | `internal`   | `preview`     | An APK and an ad-hoc IPA for the team     |
| `production`  | `store`      | `production`  | An AAB and an IPA for the stores          |

The `preview` profile uses `distribution: "internal"` and
`android.buildType: "apk"`, because the Play Store does not accept an APK.
The `production` profile uses `android.buildType: "app-bundle"`, because the
Play Store requires an AAB.

### 6.3 Store credentials

The submit profile in `apps/mobile/eas.json` refers to the credential files
through environment placeholders:

```json
"submit": {
  "production": {
    "ios": {
      "ascApiKeyPath": "$ASC_API_KEY_PATH",
      "ascApiKeyId": "$ASC_API_KEY_ID",
      "ascApiKeyIssuerId": "$ASC_API_KEY_ISSUER_ID"
    },
    "android": {
      "serviceAccountKeyPath": "$SERVICE_ACCOUNT_KEY_PATH",
      "track": "internal",
      "releaseStatus": "completed"
    }
  }
}
```

The EAS CLI expands those from the environment before it reads the profile.
That is why no credential file ever has to be committed, and why there is no
placeholder path such as `./credentials/play-service-account.json` in the
repository.

The CI pipeline writes the credentials to disk from the GitHub secrets:

| Platform | Credential                        | Where it comes from                                                                                |
| -------- | --------------------------------- | -------------------------------------------------------------------------------------------------- |
| iOS      | App Store Connect API key id      | Secret `APP_STORE_CONNECT_KEY_ID`                                                                  |
| iOS      | App Store Connect API issuer id   | Secret `APP_STORE_CONNECT_ISSUER_ID`                                                               |
| iOS      | App Store Connect API key (`.p8`) | Secret `APP_STORE_CONNECT_KEY`, written to `$RUNNER_TEMP/credentials/asc.p8`                       |
| iOS      | App Store Connect app id          | Variable `ASC_APP_ID`                                                                              |
| Android  | Google Play service account JSON  | Secret `PLAY_SERVICE_ACCOUNT_KEY`, written to `$RUNNER_TEMP/credentials/play-service-account.json` |

`ascAppId` is the one field that the EAS CLI does **not** expand from the
environment, so the workflow injects it into `eas.json` with `jq` before the
submission runs. A non-interactive submission without it fails with
`Set ascAppId in the submit profile`.

The key files are written with mode `600` into the runner temporary directory
and are never copied into the repository. EAS also keeps its own copy of the
credentials inside the Expo project, which is what `eas build` uses by
default.

### 6.4 The `EXPO_TOKEN` scope

`EXPO_TOKEN` is a personal access token from the Expo account. It lets the
CI pipeline read the project configuration and start builds. Create it in the
Expo dashboard under **Account settings → Access tokens**.

Treat it as a full account credential: it can start builds for every project
the account owns.

The `mobile.yml` workflow checks the token before it installs anything. Without
it the EAS CLI refuses to run, and it refuses halfway through the job, so a
missing token would otherwise be reported as a failed build instead of a
missing configuration.

### 6.5 EAS Update compatibility

EAS Update is only enabled in the `update` operation, and the job checks
whether the project can publish an update before it publishes anything. Two
things have to be in place: the `expo-updates` package must be a dependency,
and `eas.json` must have an `updates` section.

The compatibility requirement is that a native change requires a new build.
An over-the-air update can only carry JavaScript changes. The app uses Expo
SDK 58, Expo Router 58 and React Native 0.88, and every native module is
installed through Expo's config plugins, so a JavaScript-only change can
always be shipped as an update.

To enable updates:

```bash
cd apps/mobile
npx expo install expo-updates
npx eas-cli update:configure
```

---

## 7. The preview flow

### 7.1 How to trigger it

Open a pull request against `main`. The `preview.yml` workflow runs
automatically. The URL is posted as a pull request comment:

```text
### API preview for #42

- URL: https://pr-42-api.htdung-aivo.workers.dev
- Commit: 1a2b3c4...
- The preview has no database binding, so only `/health` and `/message` answer.
```

The comment is edited in place on every new push, so the pull request always
shows the latest preview.

### 7.2 What works in a preview

| Capability                   | Available | Notes                                   |
| ---------------------------- | --------- | --------------------------------------- |
| `GET /health`                | yes       | The only reliable endpoint in a preview |
| `GET /message`               | yes       |                                         |
| The full authentication flow | no        | Needs a database and the email binding  |
| The web home page            | yes       | The web preview has no database either  |
| The web login screen         | partially | The screen renders, the API call fails  |

### 7.3 Enabling the full authentication flow in previews

This needs two things that are deliberately not configured by default:

1. A **separate D1 database** for previews. Create it once and add it to the
   `previews` block of `apps/api/wrangler.jsonc`:

   ```jsonc
   "previews": {
     "vars": { "DEPLOY_ENVIRONMENT": "preview" },
     "d1_databases": [
       {
         "binding": "DB",
         "database_name": "aivo-preview",
         "database_id": "<PREVIEW_DATABASE_ID>"
       }
     ]
   }
   ```

   Then apply the migrations to that database:

   ```bash
   pnpm exec wrangler d1 migrations apply aivo-preview --remote
   ```

2. The **email binding**. The `send_email` binding is only available on
   accounts with the Cloudflare Email Service enabled. Add it to the
   `previews` block as well, and set the preview OAuth secrets with
   `wrangler preview secret put`.

Until then, a preview must never be trusted for anything beyond the health
check. The current configuration is the safe default: no database, no email,
no way to reach production data.

### 7.4 Resource cleanup

Previews are limited to 100 per Worker on the free plan. The `cleanup` job
runs when a pull request is closed and deletes the previews of that pull
request:

```bash
cd apps/api
pnpm exec wrangler preview delete --name pr-<n> --skip-confirmation

cd apps/web
pnpm exec cf previews delete pr-<n> --worker web --force
```

The `cf previews delete` command requires the `--worker` flag, which names the
Worker that owns the Preview, and `--force`, which skips the confirmation
prompt that would otherwise block a non-interactive runner.

To delete a preview by hand:

```bash
pnpm --filter api exec wrangler preview delete --name pr-42 --skip-confirmation
pnpm --filter web exec cf previews delete pr-42 --worker web --force
```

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

### 11.9 The preview is not created

```text
Error: The wrangler output file does not contain a preview URL.
```

- The preview URL is read from the file named by `WRANGLER_OUTPUT_FILE_PATH`,
  from the entry whose `"type"` is `"preview"`, in the field `preview_urls[0]`.
  A newer Wrangler version may have changed the shape.
- The `previews` block is missing from `apps/api/wrangler.jsonc`. Worker
  Previews require it, even an empty one.
- The pull request comes from a fork. The preview job is skipped by design.

**No preview job runs at all.** The change detection reports no change. It
reads git through `scripts/ci/detect-changes.sh`, so it only reports no change
when the pull request genuinely touches nothing. Run it locally to see what it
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

## 12. Manual configuration checklist

Everything in this list has to be done once, by a human.

### GitHub

- [ ] Create the `production` environment and add the required reviewers.
- [ ] Restrict `production` to the `main` branch.
- [ ] Create the `mobile` environment and add the required reviewers.
- [ ] Create the `preview` environment.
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
- [ ] Optionally add the repository variable `AIVO_PREVIEW_API_URL`, so that
      the web preview of a pull request calls an API other than the production
      one.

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
