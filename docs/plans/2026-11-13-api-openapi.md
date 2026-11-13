# Plan: OpenAPI / Swagger for the AIVO API

Date: 2026-11-13

## Goal

Serve an OpenAPI 3.1 document and an interactive API reference from the
Hono Worker in `apps/api`, describing every public endpoint of the
authentication, onboarding and nutrition features.

## Constraints discovered while inspecting the repository

1. The Worker builds its route sub-apps **per request**
   (`buildAuthRoutes(c.env)` in `apps/api/src/index.ts`), because the routes
   need the Worker bindings and secrets. An OpenAPI document generated from
   the live app would therefore be empty.
2. The routes are mounted through a delegating handler that rewrites the path
   (`/auth/*` -> `/`), so the mounted paths are not visible on the root app.
3. `packages/validation` holds the request schemas (Zod v4) and
   `packages/types` holds the response TypeScript types. The response schemas
   do not exist as Zod schemas yet.
4. `zod@4` is already a dependency of `apps/api` and `packages/validation`.

## Decisions

### Library

`hono-openapi` (1.5.0) + `@scalar/hono-api-reference` (0.12.20).

- `hono-openapi` derives the document from the routes themselves, so the
  document cannot drift from the implementation.
- It supports Zod v4 through the Standard Schema interface, and it does not
  require `extendZodWithOpenApi()`.
- `@scalar/hono-api-reference` renders the interactive reference from the same
  document, so only one description of the API exists.

`@hono/zod-openapi` was rejected because it requires rewriting every route
onto `OpenAPIHono.createRoute()`, which conflicts with the per-request
sub-app construction. `hono-swagger-ui` was rejected because it parses the
source files to infer the routes, which is not maintainable.

### Sharing the route definitions between the Worker and the document

Each feature module exports a **route specification** array that lists the
method, the path, the OpenAPI metadata and the handler factory. The feature
builds its Hono app from that array, and the OpenAPI builder mounts the same
arrays into a documentation-only app.

This keeps a single source of truth: a path that exists in the document is a
path the Worker serves, and a path the Worker serves is in the document.

### Response schemas

The response shapes live in `packages/types` as TypeScript types. They are
mirrored as Zod schemas in `packages/validation/src/responses.ts` so that the
document describes the real payloads. Each schema is declared with
`z.ZodType<T>` against its shared type, so a drift between the schema and the
type is a compile error.

### The document

The document is generated from the route specifications, so it is produced at
request time. The Worker caches the generated document in a module-level
promise, which is enough: the specification does not change while the Worker
is running.

The server of the document is the URL the request came from, so the "Try it"
button of the interactive reference always calls the deployment the reader
opened.

### The Zod version

`apps/api` depended on `zod@^4.4.3` and `packages/validation` on `zod@^4.6.7`,
which installed two copies. The Zod v4 types are nominal in places, so a schema
of `@aivo/validation` was not assignable to the helpers of `hono-openapi`. The
workspace now pins a single version through a `pnpm` override:

```yaml
overrides:
  zod: ^4.6.7
```

### Security

The document and the reference are served **without authentication**. They
describe the shape of the API and contain no user data and no secrets. The
sensitive data stays behind the session cookie or the bearer token, exactly
as before.

## Files

### New

- `packages/validation/src/responses.ts` - Zod schemas for the response bodies.
- `apps/api/src/openapi/route-spec.ts` - the shared route specification types.
- `apps/api/src/openapi/components.ts` - the shared error responses.
- `apps/api/src/openapi/parameters.ts` - the query and path parameter helpers.
- `apps/api/src/openapi/document.ts` - builds the OpenAPI document.
- `apps/api/src/openapi/document.test.ts` - tests for the document.
- `docs/features/api-reference.md` - documentation of the new endpoints.

### Changed

- `packages/validation/src/index.ts` - export the response schemas.
- `packages/validation/src/nutrition.ts` - the nutrition query and body schemas.
- `apps/api/src/features/auth/auth.routes.ts` - route specification array.
- `apps/api/src/features/auth/oauth/oauth.service.ts` - `hasProvider()`.
- `apps/api/src/features/onboarding/onboarding.routes.ts` - same.
- `apps/api/src/features/nutrition/nutrition.routes.ts` - same.
- `apps/api/src/index.ts` - mount `/openapi.json` and `/docs`.
- `apps/api/package.json` - the two new dependencies.
- `pnpm-workspace.yaml` - the single Zod version.

## Steps

1. Add the response schemas to `packages/validation`.
2. Add the shared route specification type to `apps/api/src/openapi`.
3. Convert the three route modules to route specification arrays.
4. Build the OpenAPI document and the documentation routes.
5. Mount the documentation routes in the Worker.
6. Add the tests.
7. Run typecheck, lint and tests.
8. Document the new endpoints.

## Verification

```bash
pnpm --filter api check-types
pnpm --filter api lint
pnpm --filter api test
pnpm --filter @aivo/validation check-types
pnpm --filter @aivo/validation lint
pnpm --filter @aivo/validation test
pnpm build
```

## Out of scope

- A Postman collection. The OpenAPI document is the contract; a collection
  would duplicate it.
- Documenting the internal Worker bindings.
