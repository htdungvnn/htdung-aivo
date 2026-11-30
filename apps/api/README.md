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
```

[For generating/synchronizing types based on your Worker configuration run](https://developers.cloudflare.com/workers/wrangler/commands/#types):

```txt
pnpm run cf-typegen
```

Pass the `CloudflareBindings` as generics when instantiating the app:

```ts
// src/index.ts
const app = new OpenAPIHono<{ Bindings: CloudflareBindings }>()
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
