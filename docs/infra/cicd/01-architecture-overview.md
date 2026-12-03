# CI/CD Runbook — 1. Architecture overview

> [CI/CD Runbook](README.md) · Part 1 of 4 · [Next →](02-runtime-and-dependency-versions.md)

## 1. Architecture overview

Three independent pipelines. Each one is triggered separately and never blocks
another. The pull request previews (`preview.yml`) were removed on 2026-11-20;
see §2.2.

```text
                        ┌──────────────────────────────────────────┐
   pull request ───────►│ ci.yml                                   │
   (opened /            │  runner → changes → quality, docs,      │
     synchronize /        │  database, security, web-e2e, mobile-ci │
     reopened)            │  gate: PR cannot merge until green       │
                         └──────────────────────────────────────────┘

   push to main ───────►┌──────────────────────────────────────────┐
                        │ deploy-production.yml                    │
                        │  runner → preflight → validate →        │
                        │  migrate → deploy-api → deploy-web →    │
                        │  smoke                                   │
                        │  concurrency: deploy-production,         │
                        │  never cancelled                         │
                        └──────────────────────────────────────────┘

   manual dispatch ────►┌──────────────────────────────────────────┐
                        │ mobile.yml                               │
                        │  runner → EAS build                      │
                        │  never runs on merge                    │
                        └──────────────────────────────────────────┘
```

The dependency direction between the pipelines is one way only:

```text
   ci.yml  ──►  deploy-production.yml
   (gate)         (release)

   mobile.yml is standalone: it never reads from the other pipelines.
```

The pipelines are not chained through `workflow_run` or `needs` across
workflows. `deploy-production.yml` does not wait for `ci.yml`; the branch protection rules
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

| Job         | Depends on          | Runs when                                 | What it does                                                |
| ----------- | ------------------- | ----------------------------------------- | ----------------------------------------------------------- |
| `runner`    | —                   | always                                    | Picks the machine of the run, see [the note of the runners](05-the-runners-of-the-gate.md#15-choosing-the-runner) |
| `changes`   | `runner`            | always                                    | Classifies the changed workspaces with `scripts/ci/detect-changes.sh` |
| `quality`   | `runner`, `changes` | any workspace changed                     | `turbo run lint`, `check-types`, `test` and `build` with `--filter=...[$base]` |
| `docs`      | `runner`, `changes` | any workspace, document or script changed | The six checks of the documentation, described below       |
| `database`  | `runner`, `changes` | any workspace changed                     | Builds a local D1 database from the migrations and the seed |
| `security`  | `runner`            | always                                    | `pnpm audit`, gitleaks scan, secret-file check              |
| `web-e2e`   | `runner`, `changes` | `apps/web/**` or `packages/**` changed    | Playwright suite against `vite preview`                     |
| `mobile-ci` | `runner`, `changes` | `apps/mobile/**` or `packages/**` changed | Mobile type check, unit tests and Expo dependency check     |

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

The `dorny/paths-filter` action was removed from `ci.yml`. It reads the changed files from the GitHub API when a token is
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

- `Quality`
- `Security`
- `Docs`
- `Web end-to-end tests`
- `Mobile CI`

A job that is skipped because nothing relevant changed reports as **skipped**,
not as passed. GitHub treats a skipped required check as successful, but the
`changes` job guarantees that the check that actually matters for a given
change is never skipped by accident.

**The `Quality` job holds four gates.** The lint, the type check, the test and
the build ran in four separate jobs. Each one repeated the same checkout, the
same Node.js setup and the same dependency install, and the runner executes
one job at a time, so the four jobs could never overlap: they only queued
behind each other and each one paid the setup again.

They are now one job. The four gates run in the order of the dependency graph
of Turborepo, and a task that a change did not touch is restored from the
cache of Turborepo instead of running again.

**The setup of the workspace is a composite action.** Every job that needs the
dependencies used to repeat four steps: `corepack enable`, `actions/setup-node`,
`pnpm install` and the restore of the cache of Turborepo. The action
`.github/actions/setup-workspace` holds the one true sequence, so the
repetitions cannot drift apart:

```yaml
- name: Set up the workspace
  uses: ./.github/actions/setup-workspace
```

The action takes two inputs:

| Input     | Meaning                                                              |
| --------- | -------------------------------------------------------------------- |
| `install` | `false` for the jobs that need only Node.js, like the job of the documentation. |
| `runner`  | `macos`, `windows` or `github-hosted`, the machine that the job `runner` picked. It decides whether the store of pnpm is downloaded. |

**The remote cache of GitHub is not used.** The `cache: pnpm` option of
`actions/setup-node` downloaded the whole pnpm store, which is 1.08 GB, on
every single job of the gate. It took between 168 and 268 seconds per job at
the bandwidth of the connection of the runner, and it was the single slowest
step of the pipeline by a wide margin.

It was also entirely redundant. The runner is a self-hosted Mac that keeps its
work directory between the jobs, and its pnpm store is already warm on the
disk. The install now links the packages from the local store instead of
downloading them again.

The cache of Turborepo stays on the disk of the runner too. It never held more
than a few hundred kilobytes, so the remote cache was not worth the download
either.

The hosted runner is different: it has no warm store and no tool cache
between the jobs. The action therefore enables the cache of the store when the
job does not run on the Mac, so the hosted mode keeps its speed.

**The measured result.** The gate ran on the runner on the 21st of November
2026, before and after the change, on the same pull request:

| Run       | Wall clock | Sum of the jobs | Jobs |
| --------- | ---------- | --------------- | ---- |
| Before    | 2390 s     | 2105 s          | 9    |
| After     | 362 s      | 340 s           | 6    |

The setup of the workspace fell from 210 to 268 seconds per job to 19
seconds, and the four gates of the `Quality` job finish in 89 seconds
together.

**The jobs prefer the self-hosted runners.** A self-hosted runner does not
consume the hosted minutes of the plan, so the gate keeps running when the
spending limit of the account is reached. The runner is registered for the
repository only, it never runs a workflow of another repository, and it
holds the credentials of this repository alone.

**Every run starts with the detection of the runner.** Every workflow holds
a small job that runs on the hosted Ubuntu and picks the machine of the run.
The policy lives in one place, the action
[`.github/actions/detect-runner`](../../../.github/actions/detect-runner/action.yml):

- The mode is the input `runner` of a manual dispatch, then the repository
  variable `AIVO_RUNNER`, then `auto`, the default.
- In the automatic mode the action reads the registered runners of the
  repository through the REST API of GitHub and picks the first machine
  that is online, not busy and carries the labels of the job, in the
  priority Windows, then macOS, then the hosted Ubuntu.
- Every path that does not prove an idle self-hosted runner lands on the
  hosted runner: an API that fails, an answer that is incomplete, both
  machines offline or busy, a pull request from a fork or from a bot.
- The explicit values `macos`, `windows` and `github-hosted` are preserved:
  they select the machine of their name and skip the detection of the API.

The other jobs read the decision through the outputs of the job:

```yaml
runs-on: ${{ fromJSON(needs.runner.outputs.labels) }}
```

`fromJSON` builds the array of the labels. A single string with commas in it
is read as one label, so the array is the only form that works. A job that
is already queued is never reassigned to another runner, so a machine that
turns busy between the detection and the dispatch holds the jobs in the
queue; the full limit and its workarounds are in
[the note of the runners](05-the-runners-of-the-gate.md#15-choosing-the-runner).

The setup of the workspace takes the same choice as its own input, so the
GitHub-hosted runner keeps the cache of the pnpm store and the self-hosted
machines do not download it again:

```yaml
- name: Set up the workspace
  uses: ./.github/actions/setup-workspace
  with:
    runner: ${{ needs.runner.outputs.runner }}
```

The runner lives outside the repository, at `~/aivo-runner`, and it is started
by `launchd` so it survives a reboot:

```bash
launchctl load ~/Library/LaunchAgents/com.aivo.actions.runner.plist
```

The `launchd` agent sets the `PATH` explicitly, because the runner does not
read the shell profile of the user. The Node.js of the runner is the one of
nvm, and `corepack` provides the pinned pnpm of the repository.

**The gate also runs on a self-hosted Windows computer.** The runner is
registered with the labels `self-hosted`, `Windows`, `X64` and `aivo`, and it
lives outside the repository, at `C:\aivo-runner`. The full setup is in
[the note of the runners](05-the-runners-of-the-gate.md#17-setting-up-the-self-hosted-windows-computer).

The Windows runner needs four adaptations, because it is not a macOS machine
and because the default shell of a Windows runner is PowerShell:

- Every step that runs a script declares `shell: bash`, so the `bash` of Git
  for Windows runs it. A step without that declaration runs in PowerShell on
  the Windows runner and in `bash` on the other runners.
- The temporary directory of the runner is a Windows path, and the `bash` of
  Git for Windows needs a POSIX path. The helpers of
  `.github/scripts/runner-env.sh` convert it, and the steps that write into
  the temporary directory use them.
- The Windows release of gitleaks is a `.zip` and its executable is
  `gitleaks.exe`, so the secret scan reads the archive and the name of the
  binary from the platform. The `gitleaks-action` cannot run on the Windows
  runner, because it builds the name of a `.tar.gz` for every platform, so
  the Windows runner scans the history with the same binary.
- The `jq` and the `gh` of the gate are not part of a fresh Windows machine.
  The action `.github/actions/setup-runner-tools` downloads them, verifies
  them against the checksum that the release publishes and puts them on the
  `PATH` of the job.

Two steps of the gate need a macOS variant, because their Linux form does not
exist on a Mac:

- The secret scan downloads the Darwin archive of gitleaks and verifies it
  with `shasum -a 256` instead of `sha256sum`. The step decides the archive
  from the platform, so it stays correct if the job is moved back to Linux.
- The Playwright step installs the browser without `--with-deps`, because
  that flag installs the system libraries of the browser and is supported on
  Linux only. The same flag fails on the Windows runner, where the
  dependencies are installed by the installer of the browser.

**The docs job keeps the documentation true.** The documentation of the
repository is written by hand, so it drifts from the code: a route is added
and the endpoint table does not mention it, a file is renamed and the note
still points at the old path. The job runs six checks that compare the
documentation with the code:

| Script                                  | What it compares                                       |
| --------------------------------------- | ------------------------------------------------------ |
| `scripts/ci/check-api-reference.mjs`    | The endpoint table of `docs/features/api-reference/README.md` with the routes the Worker serves. |
| `scripts/ci/check-docs-language.mjs`    | The documentation with the rule that it is written in English. |
| `scripts/ci/check-doc-paths.mjs`        | Every path the documentation names with the tree of the repository. |
| `scripts/ci/check-doc-migrations.mjs`   | Every migration the documentation names with `apps/api/migrations`. |
| `scripts/ci/check-navigation-routes.mjs`| The route table of the navigation note with `packages/navigation/src/routes.ts`. |
| `scripts/ci/check-seed-data.mjs`        | The files of the seed with the packages they are generated from, and the database the seed applies to. |

The check of the lock files, `scripts/ci/check-lock-files.mjs`, does not
compare the documentation with the code: it asserts that the repository holds
the one lock file of the workspace. It runs in the security job, and the
`docs:check` script of the root runs it as well.

The language check is deliberately narrow. AIVO is a Vietnam-first product,
so the documentation quotes the copy of the interface, the names of the
dishes of the food library and the names of the Vietnamese legal texts. Those
are data, not prose. The check fails only on a line that holds Vietnamese and
no English at all, outside of a quoted literal and outside of a table.

Each script runs on its own and needs nothing but Node.js, so a developer can
run it locally before pushing. The `docs:check` script of the root runs all
six in one command, together with the check of the lock files that the
security job runs:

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
file. It performs five checks:

1. `pnpm audit --audit-level=high` — fails on a high or critical advisory.
   The advisories that no published version fixes are listed in the
   `auditConfig.ignoreGhsas` of `pnpm-workspace.yaml`, and the reasoning of
   every entry is written next to it.
2. `scripts/ci/check-lock-files.mjs` — asserts that the repository holds the
   one lock file of the workspace, `pnpm-lock.yaml` at the root.
3. `gitleaks/gitleaks-action` — scans the committed git history.
4. A tracked-secret-file check — asserts that `apps/api/.dev.vars`,
   `apps/api/.dev.vars.local`, `.dev.vars`, `.env` and `.env.local` are not
   tracked, that `apps/api/.dev.vars.example` **is** tracked, and that the
   example file contains no assigned values.
5. A working-tree gitleaks scan — downloads the official release, verifies it
   against the published SHA-256 checksum, and scans the **tracked** files of
   the checkout. This catches a credential that was added to a tracked file
   without being committed yet.

   The scan copies `git ls-files` into a temporary directory before it runs,
   so it never sees the dependencies, the build output or the local agent
   state of the runner. Scanning the checkout directly reported false
   positives, for example the OAuth token of a local agent configuration.

**The repository holds one lock file.** The workspace is a pnpm workspace:
the root `package.json` pins the package manager with the `packageManager`
field, every job of every workflow installs with `pnpm install
--frozen-lockfile`, and EAS reads the same field to choose pnpm for the
mobile build. The lock file of the tree that is really built is therefore
`pnpm-lock.yaml`, at the root, and it is the only lock file of the
repository.

A lock file of another package manager is not merely redundant. It describes
a tree that nothing installs, so it drifts away from the tree that is built,
and it hides the advisories of that tree from `pnpm audit`.

It also breaks Dependabot. The npm ecosystem of Dependabot reads the npm
lock file of a directory, and the security update of an advisory it finds in
that file is opened against it. The updater then runs `npm update` in that
directory, where the `workspace:` protocol of the pnpm workspace cannot be
resolved, so the update is impossible and the security run fails with
`security_update_not_possible`.

The run of the 24th of November 2026 failed that way, on the `glob` and the
`minimatch` advisories of a lock file of npm that was left over from the
monorepo of the 11th of November and that no install had used since. The
`exclude-paths` of `.github/dependabot.yml` keeps the updater away from a
lock file of npm, and `scripts/ci/check-lock-files.mjs` fails the gate when
one is committed. The two are one line of defence each: the first protects
the run of Dependabot, the second protects the tree that is built.

> The `security` job needs the `pull-requests: read` permission.
> `gitleaks/gitleaks-action` reads the commits of a pull request through the
> API. Without the permission the action failed with
> `RequestError [HttpError]: Resource not accessible by integration` and the
> secret scan never ran on a pull request.

**The database job builds the database.** The seed of AIVO is the data the
product reads but never writes: the observed prices of the curated library,
the templates of the programs, the guides of the exercises and the state of
the switch of the AI.

The job applies the migrations of `apps/api/migrations` and the files of
`packages/seed/sql` to a local D1 database with Wrangler, the tool that runs
in production, and asserts that every table of the seed holds a row. The
local database starts empty on every run, so the job proves that the seed
builds a database that does not exist yet.

```bash
# The same command the release runs, against the remote database.
node scripts/apply-seed.mjs --remote --seed-only
```

The check of the docs job, `scripts/ci/check-seed-data.mjs`, compares the
committed files with the output of the builders of `packages/seed` and builds
the same database in memory with `node:sqlite`. The two checks are
complementary: the first proves that the seed and the packages agree, the
second proves that the seed applies to the schema the migrations create.

The details are in the runbook, section 9.4 of
[`03-the-preview-flow.md`](03-the-preview-flow.md).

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

### 2.2 `preview.yml` — removed

The pull request previews were removed on 2026-11-20 (commit `fb71999`). A
pull request now runs `ci.yml` only, and a change is first deployed by
`deploy-production.yml` after the merge. The previews had no database and no
email binding, so they could only prove that `/health` answered.

The workflow can be restored from git history. Its preview Workers were named
`pr-<n>`; previews that still exist can be deleted by hand:

```bash
pnpm --filter api exec wrangler preview delete --name pr-<n> --skip-confirmation
pnpm --filter web exec cf previews delete pr-<n> --worker web --force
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

| Job          | Depends on                        | Environment  | What it does                                                              |
| ------------ | --------------------------------- | ------------ | ------------------------------------------------------------------------- |
| `runner`     | —                                 | —            | Picks the machine of the run, see [the note of the runners](05-the-runners-of-the-gate.md#15-choosing-the-runner) |
| `preflight`  | `runner`                          | —            | Checks that the release secrets and variables exist                       |
| `validate`   | `runner`, `preflight`             | —            | Lint, type check, test and build the whole workspace                      |
| `migrate`    | `runner`, `validate`              | `production` | Applies pending D1 migrations, only when `apps/api/migrations/**` changed |
| `deploy-api` | `runner`, `validate`, `migrate`   | `production` | `wrangler deploy --minify` with `DEPLOY_VERSION`                          |
| `deploy-web` | `runner`, `validate`, `deploy-api`| `production` | `vinext-cloudflare deploy`                                                |
| `smoke`      | `runner`, `deploy-api`, `deploy-web` | `production` | Checks the API `/health` version and the web home page                    |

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
| `runner`    | choice | empty           | `auto`, `macos`, `windows`, `github-hosted`. Empty follows the repository variable `AIVO_RUNNER`, and the detection of the available runners when the variable is empty too. |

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

[CI/CD Runbook](README.md) · Part 1 of 4 · [Next →](02-runtime-and-dependency-versions.md)
