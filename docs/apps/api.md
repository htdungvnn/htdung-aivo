# `apps/api`

The AIVO backend: Hono on Cloudflare Workers, and the only place where the
business rules, the authentication, the authorization and the paid access
are decided.

## Request flow

```text
route → middleware → validation → service → repository → D1 / Workers AI
```

Routes stay thin. They extract the request, validate it, resolve the
authentication context, call the service and map the response.

## Layout

```text
apps/api/
├── migrations/           the D1 schema, applied in order
└── src/
    ├── index.ts          the Worker entry: mounts every feature per request
    ├── db/
    │   ├── repositories/ the D1 access, one repository per feature
    │   └── types.ts      the rows and the repository contracts
    ├── features/         ai, analysis, auth, billing, body, coach, dashboard,
    │                     missions, nutrition, onboarding, profile, schedule,
    │                     weekly-report
    ├── middleware/       authentication, error mapping, rate limit
    └── openapi/          the route specifications and the OpenAPI document
```

A feature folder holds its `*.routes.ts`, its services, its configuration and
its tests. The tests of the repositories run the real migrations on
`node:sqlite` (`apps/api/test/fakes/sqlite-d1.ts`).

## Commands

```bash
pnpm --filter api dev                # local Worker on http://localhost:8787
pnpm --filter api deploy             # deploy the Worker
pnpm --filter api cf-typegen         # refresh the CloudflareBindings types
pnpm --filter api db:migrate:local   # apply the migrations to the local D1
pnpm --filter api db:migrate         # apply the migrations to the remote D1
pnpm --filter api lint
pnpm --filter api check-types
pnpm --filter api test
```

Regenerate the binding types after every change of `apps/api/wrangler.jsonc`.

## Configuration

Copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and fill in the real
values. `.dev.vars` is git-ignored and is never committed.

```bash
openssl rand -base64 48   # a value for AUTH_SESSION_SECRET
```

Every binding and secret is described in
[docs/infra/environment](../infra/environment/README.md). The Google and
Facebook providers are configured with
[docs/infra/oauth-setup](../infra/oauth-setup/README.md).

## Endpoints

The endpoints are grouped by prefix in the root [README](../../README.md#appsapi)
and listed one by one in the [API reference](../features/api-reference/README.md).
The Worker serves its own interactive reference, behind the password of
`DOCS_PASSWORD` (set it in `apps/api/.dev.vars` for a local Worker):

```text
http://localhost:8787/docs
```
