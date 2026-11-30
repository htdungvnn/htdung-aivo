# API

Hono running on Cloudflare Workers.

```txt
pnpm install
pnpm run dev
```

```txt
pnpm run deploy
```

```txt
pnpm run check-types
pnpm run test
```

[For generating/synchronizing types based on your Worker configuration run](https://developers.cloudflare.com/workers/wrangler/commands/#types):

```txt
pnpm run cf-typegen
```

The generated file only lists the bindings declared in `wrangler.jsonc`. The
secrets are read from `.dev.vars` at runtime, so they are typed by the
`AuthBindings` type in `src/modules/auth/auth.types.ts`.

Pass the `CloudflareBindings` as generics when instantiating the app:

```ts
// src/index.ts
const app = new OpenAPIHono<AuthEnv>()
```

## API documentation

Routes are declared with `@hono/zod-openapi` so the schema, the request
validation and the OpenAPI document share one source of truth.

```txt
GET /docs         Swagger UI
GET /openapi.json OpenAPI 3.1 document
```

Add a route in `src/routes`, then register it on the app:

```ts
// src/routes/system.ts
export const getHealthRoute = createRoute({
  method: "get",
  path: "/health",
  responses: {
    200: {
      description: "The service is healthy",
      content: { "application/json": { schema: HealthResponseSchema } },
    },
  },
})
```

```ts
// src/index.ts
app.openapi(getHealthRoute, (c) => c.json({ status: "ok" }, 200))
```

## Authentication

See [docs/auth.md](../../docs/auth.md) for the full design.

```txt
POST /auth/otp/request  request an email OTP
POST /auth/otp/verify   exchange the OTP for an access token
POST /auth/google       sign in with a Google credential
POST /auth/facebook     sign in with a Facebook credential
GET  /auth/me           the authenticated caller (bearer token)
```

The module lives in `src/modules/auth` and the middleware in
`src/middleware/auth.middleware.ts`.

### Cloudflare resources

| Binding      | Resource                 | Purpose                              |
| ------------ | ------------------------ | ------------------------------------ |
| `DB`         | D1 `aivo-users`          | the `users` table                    |
| `AUTH_OTP`   | KV                       | pending OTPs and rate-limit counters |
| `SEND_EMAIL` | Cloudflare Email binding | delivers the OTP                     |
| `ASSETS`     | Static assets            | the Worker assets                    |

### Secrets

Set the secrets with `wrangler secret put <NAME>`:

```txt
AUTH_SECRET          signs the access tokens and hashes the OTP codes
GOOGLE_CLIENT_ID     Google OAuth client id
FACEBOOK_APP_ID      Facebook app id
FACEBOOK_APP_SECRET  Facebook app secret
AUTH_EMAIL_FROM      the address the OTP emails are sent from
```

For local development, copy `.dev.vars.example` to `.dev.vars` and fill in
the values. The file is git-ignored.

### Migrations

```txt
pnpm exec wrangler d1 migrations apply aivo-users --local
```

### Tests

The tests run inside the Workers runtime against the real D1 and KV
bindings.

```txt
pnpm run test
```
