# CI/CD Runbook — 3. Runtime and dependency versions

> [CI/CD Runbook](README.md) · Part 2 of 4 · [← Previous](01-architecture-overview.md) · [Next →](03-the-preview-flow.md)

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
| Vitest                        | ^5.1.0                                 | Forced by an `overrides` entry in `pnpm-workspace.yaml`       |

**The self-hosted Windows runner needs three tools that the other runners
already have.** They are installed by the action
`.github/actions/setup-runner-tools`, which downloads them on the Windows
runner, verifies them against the checksum that the release publishes and puts
them on the `PATH` of the job:

| Tool             | Version     | Why                                                                                    |
| ---------------- | ----------- | -------------------------------------------------------------------------------------- |
| `jq`             | 1.8.2       | The gate reads the JSON of Wrangler and of the Cloudflare CLI with it.                 |
| `gh`             | 2.106.0     | The release workflow creates the GitHub release with it.                                |
| Git for Windows | Any recent  | Its `bash` runs every step of the gate. A Windows runner defaults to PowerShell, so every step that runs a script declares `shell: bash`. |

The action only runs when the runner is the Windows one, so the Mac and the
hosted runners keep the tools they already have.

**Dependency overrides.** `pnpm-workspace.yaml` pins the transitive
development dependencies that `pnpm audit --audit-level=high` reports, so that
the security gate passes:

| Package         | Constraint | Reason                                     |
| --------------- | ---------- | ------------------------------------------ |
| `vitest`        | `^5.1.0`   | One vitest version for the whole workspace |
| `flatted`       | `^3.4.4`   | GHSA-2vqw-h2vv-4c53, GHSA-hj48-42vr-x3v9   |
| `picomatch`     | `^2.3.2`   | GHSA-mwqq-44jv-h5vq                        |
| `source-map-js` | `^1.2.2`   | GHSA-9x4h-8wgj-8xfg                        |
| `vite`          | `8.3.3`    | GHSA-g4jq-h2w9-997c                        |
| `fflate`        | `0.7.5`    | GHSA-px8p-9vwx-vf98                        |
| `minimatch@10`  | `11.0.1`   | GHSA-g3hv-75wg-m249                        |

`vite` is pinned to an exact version rather than a range so that the bundler
does not change underneath a release. 8.3.3 is the lowest release that fixes
the advisory. Raise it deliberately and re-run `pnpm build` afterwards.

`fflate` is pinned to an exact version for the same reason, and because
`satori` pins `fflate` to an exact version, so the override has to win over
that pin.

The `minimatch` override is scoped to the `10` line. Only the `10.x` line is
vulnerable, and only the `10.x` line is installed. The `3.x` line is left
alone on purpose: `eslint-plugin-react`, `eslint-plugin-import`,
`@eslint/eslintrc` and `@eslint/config-array` 0.21 still depend on it, they
call the module as a function and they import the default export, and
`minimatch` 11 has no callable default export. The `3.x` line is also outside
the advisory range, which only covers `>= 7.0.0`.

**The advisories that no version fixes.** `pnpm-workspace.yaml` also carries an
`auditConfig.ignoreGhsas` list, for the advisories that no published version
resolves. Today it holds one entry:

| Advisory    | Package     | Why it is ignored                                                                                                    |
| ----------- | ----------- | --------------------------------------------------------------------------------------------------------------------- |
| `GHSA-fc5q-39xc-vjpf` | `picomatch` | Every published version is affected, up to and including the latest 4.0.7, so there is no version to upgrade to. The vulnerable path is a glob that an attacker would have to control; every package that pulls `picomatch` in this workspace matches a path the build or the test runner already knows. The package is never part of a shipped bundle: it is a transitive dependency of `vitest`, of `vite` and of the Expo Metro toolchain, all of which run on the developer machine or on the CI runner. |

The entry is reviewed on every dependency update. When a patched version of
`picomatch` is published, remove the entry **and** the `picomatch` override
above.

`pnpm audit` reports no known vulnerability for the workspace. The two
**moderate** advisories that used to remain, `fflate` and `minimatch`, are
cleared by the overrides above. The `@humanfs/node` and `glob` advisories
that this runbook used to list are gone: newer releases of the packages that
pull them in already resolve them.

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

> No workflow uses the `preview` environment any more. It can be deleted in
> the settings of the repository.

### 4.3 Environment variables

Not secret. They hold the public addresses the smoke test checks and the
public identifiers of the store submissions.

| Name                   | Purpose                                                      | Scope                |
| ---------------------- | ------------------------------------------------------------ | -------------------- |
| `AIVO_API_URL`         | The public base URL of the API Worker                        | repository variable  |
| `AIVO_WEB_URL`         | The public base URL of the web Worker                        | repository variable  |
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
order, lives in [environment.md](../environment/README.md).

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

[CI/CD Runbook](README.md) · Part 2 of 4 · [← Previous](01-architecture-overview.md) · [Next →](03-the-preview-flow.md)
