# `apps/api`

The AIVO backend. Hono on Cloudflare Workers, and the only place where the
business rules, the authentication and the authorization live.

The full project overview lives in the [root README](../../README.md).

## Request flow

```text
route → middleware → validation → service → repository → D1 / Workers AI
```

Routes stay thin. They extract the request, validate it, resolve the
authentication context, call the service and map the response.

## Layout

```text
src/
├── index.ts              the Worker entry, mounts the feature routes
├── db/repositories/      the D1 access, one repository per feature
├── features/
│   ├── auth/             OAuth, Email OTP, session, identity linking
│   ├── onboarding/       the onboarding state machine and the initial plan
│   └── nutrition/        scan, diary, recommendations, meal plans
├── middleware/           the authentication, the error mapping, the rate limit
└── openapi/              the route specifications and the OpenAPI document
```

## Commands

```bash
pnpm --filter api dev              # local Worker on http://localhost:8787
pnpm --filter api deploy           # deploy the Worker
pnpm --filter api cf-typegen       # refresh the CloudflareBindings types
pnpm --filter api db:migrate:local # apply the migrations to the local D1
pnpm --filter api db:migrate        # apply the migrations to the remote D1
pnpm --filter api lint
pnpm --filter api check-types
pnpm --filter api test
```

## Configuration

Copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and fill in the real
values. `.dev.vars` is git-ignored and must never be committed.

```bash
openssl rand -base64 48   # the AUTH_SESSION_SECRET
```

The bindings and their purpose are listed in the
[root README](../../README.md#api-bindings-and-secrets). The complete
environment guide, including how the deployed Worker is configured, lives in
[docs/infra/environment.md](../../docs/infra/environment.md). The Google and Facebook OAuth
providers are configured in
[docs/infra/oauth-setup.md](../../docs/infra/oauth-setup.md).

## Endpoints

| Prefix          | Feature                                   |
| --------------- | ----------------------------------------- |
| `/auth/*`       | Authentication: OAuth, Email OTP, session |
| `/onboarding/*` | Onboarding state, saving and completion   |
| `/nutrition/*`  | Scan, diary, recommendations, meal plans  |

The interactive reference is served by the Worker itself:

```text
http://localhost:8787/docs
```

## Types

Pass the bindings to Hono so the Worker environment stays typed:

```ts
// src/index.ts
const app = new Hono<{ Bindings: CloudflareBindings }>();
```

Regenerate `worker-configuration.d.ts` with `pnpm --filter api cf-typegen`
after every change of `wrangler.jsonc`.
