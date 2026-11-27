# AIVO API Reference

## 1. Overview

The AIVO API is documented with an OpenAPI 3.1 document and an interactive API reference.

| URL             | Content                                |
| --------------- | -------------------------------------- |
| `/openapi.json` | The OpenAPI 3.1 document               |
| `/docs`         | The interactive API reference (Scalar) |

Both endpoints are served by the Worker in `apps/api`:

```text
local      http://localhost:8787/docs
production https://api.aivo.website/docs
```

Both are behind a password, because the document describes every route of the
API. The browser asks for it with HTTP Basic authentication; the user name is
ignored. The password is the Worker secret `DOCS_PASSWORD` (at least twelve
characters); without it both endpoints answer 404, so a missing secret never
makes the reference public. The check is
`apps/api/src/middleware/docs-auth.middleware.ts`, and an answer that needed
the password is sent with `cache-control: private, no-store`.

```bash
cd apps/api
pnpm exec wrangler secret put DOCS_PASSWORD   # production
# local: set DOCS_PASSWORD in apps/api/.dev.vars
```

The reference lets a reader browse the endpoints, read the schemas of the request
bodies and the responses, and send a real request to the deployment the
reference was opened on.

---

## 2. Libraries

| Package                      | Version   | Role                                                       |
| ---------------------------- | --------- | ---------------------------------------------------------- |
| `hono-openapi`               | `1.5.0`   | Generates the OpenAPI 3.1 document from the route metadata |
| `@scalar/hono-api-reference` | `0.12.20` | Renders the interactive API reference                      |
| `zod`                        | `^4.6.7`  | The single Zod instance of the workspace                   |

`hono-openapi` reads the metadata that `describeRoute()` attaches to a route.
The document is generated from those routes, never from a hand-written list.

### The Zod version

The workspace pins a single Zod version through a `pnpm` override:

```yaml
overrides:
  zod: ^4.6.7
```

The Zod v4 types are nominal in places: with two installed copies, a schema of
`@aivo/validation` is not assignable to the helpers of `hono-openapi`. One
instance for the whole workspace removes the problem at its source.

---

## 3. Architecture

### The problem

The Worker builds its feature apps per request, because the routes need the
Worker bindings and secrets:

```typescript
app.all("/nutrition/*", (c) => {
  const nutritionApp = buildNutritionRoutes(c.env);
  // ...
});
```

The bindings only exist while a request is being served, so the live top-level
app cannot be inspected to build a document. A document generated from the live
app would be empty.

### The solution

Every feature declares its routes once, in a specification array:

```typescript
export const NUTRITION_ROUTES: RouteSpecification<
  NutritionEnv,
  NutritionRouteDependencies
>[] = [
  {
    method: "post",
    path: "/scans",
    spec: { operationId: "createFoodScan" /* ... */ },
    handler: (deps) => async (c) => {
      /* ... */
    },
  },
];
```

The handler is a factory: it receives the dependencies of the feature when the
route is registered. The runtime app registers the routes with the real
dependencies, and the documentation app registers the same routes without a
handler.

```typescript
// The runtime app.
registerRoutes(app, NUTRITION_ROUTES, dependencies);

// The documentation app.
describeRoutes(documentationApp, NUTRITION_ROUTES);
```

Both apps read the same array, so the document and the Worker always describe
the same API. A route that is not declared in a specification is not served
and is not documented. A route that is declared is both.

### The files

```text
apps/api/src/openapi/
├── route-spec.ts    The route specification type and the registration helpers
├── components.ts    The shared error responses and the response helper
├── parameters.ts    The query and path parameter helpers
└── document.ts      The document builder
```

The features export their specifications:

```text
apps/api/src/features/auth/auth.routes.ts               → AUTH_ROUTES
apps/api/src/features/onboarding/onboarding.routes.ts   → ONBOARDING_ROUTES
apps/api/src/features/nutrition/nutrition.routes.ts     → NUTRITION_ROUTES
apps/api/src/features/coach/coach.routes.ts             → COACH_ROUTES
apps/api/src/features/body/body.routes.ts               → BODY_ROUTES
apps/api/src/features/analysis/analysis.routes.ts       → ANALYSIS_ROUTES
apps/api/src/features/dashboard/dashboard.routes.ts     → DASHBOARD_ROUTES
apps/api/src/features/missions/missions.routes.ts       → MISSIONS_ROUTES
apps/api/src/features/schedule/schedule.routes.ts       → SCHEDULE_ROUTES
apps/api/src/features/weekly-report/weekly-report.routes.ts → WEEKLY_REPORT_ROUTES
apps/api/src/features/billing/billing.routes.ts         → BILLING_ROUTES
```

The document builder mounts them at these prefixes:

```text
/auth  /onboarding  /nutrition  /coach  /body
/analysis  /dashboard  /missions  /schedule  /reports  /billing
```

---

## 4. The route specification

```typescript
export type RouteSpecification<TEnv extends Env, TDeps> = {
  method: DocumentedMethod;
  path: string;
  spec: DescribeRouteOptions;
  handler: (dependencies: TDeps) => Handler<TEnv>;
};
```

The `spec` field holds the OpenAPI metadata of the route:

```typescript
{
  operationId: "createMeal",
  summary: "Log a meal",
  description: "Logs a meal, either from a confirmed scan or by hand.",
  tags: ["Nutrition"],
  security: SESSION_SECURITY,
  requestBody: {
    required: true,
    content: { "application/json": { schema: resolver(createMealRequestSchema) } },
  },
  responses: {
    201: jsonResponse("The logged meal.", mealSchema),
    400: errorResponses[400],
    401: errorResponses[401],
  },
}
```

### The shared building blocks

| Helper                              | Role                                                     |
| ----------------------------------- | -------------------------------------------------------- |
| `jsonResponse(description, schema)` | A documented JSON response, built from a Zod schema      |
| `errorResponses[status]`            | The standard error response of a status code             |
| `queryParameters(schema)`           | The query parameters of a route, built from a Zod schema |
| `pathParameters(names)`             | The path parameters of a route                           |
| `SESSION_SECURITY`                  | The security requirement of a protected route            |
| `SESSION_SECURITY_SCHEMES`          | The security schemes of the document                     |
| `pathParameter(c, name)`            | Read a path parameter as a string                        |

### The schemas

The request schemas live in `packages/validation`, next to the schemas the
clients use. The response schemas live in `packages/validation/src/responses.ts`.

A response schema is constrained against the shared type, so the document and
the implementation cannot drift apart:

```typescript
export const mealSchema: z.ZodType<Meal> = z.object({/* ... */});
```

### The localized fields

The API never returns a user facing sentence. A field that has to be shown to
the user carries a stable code instead, and the client renders it in the
language of the user.

`POST /nutrition/recommendations` answers with a `notice` of this kind:

| Code                    | Meaning                                                  |
| ----------------------- | -------------------------------------------------------- |
| `NO_MATCH_WITH_BUDGET`  | No dish fits the budget the user gave                    |
| `NO_MATCH_WITH_TIME`    | No dish fits the preparation time the user gave          |
| `NO_MATCH`              | No dish fits the filters, and no single cause dominates  |

The field is `null` when the request produced at least one recommendation.

---

## 5. The security schemes

The document declares two security schemes:

```json
{
  "sessionCookie": { "type": "apiKey", "in": "cookie", "name": "aivo_session" },
  "sessionBearer": { "type": "http", "scheme": "bearer" }
}
```

A protected route requires either of them:

```json
"security": [{ "sessionCookie": [] }, { "sessionBearer": [] }]
```

The web client sends the session as an HttpOnly cookie, the mobile client sends
it as a bearer token. Both carry the same session.

The sign-in endpoints and the health check declare no security requirement.

---

## 6. The document

The document is built in `apps/api/src/openapi/document.ts`:

```typescript
export async function buildOpenApiDocument(): Promise<Record<string, unknown>> {
  const document = await generateSpecs(createDocumentationApp(), {
    documentation: DOCUMENTATION,
  });

  return document as unknown as Record<string, unknown>;
}
```

The document itself does not carry a server. The Worker adds the URL of the
deployment the request came from:

```typescript
app.get("/openapi.json", async (c) => {
  openApiDocument ??= buildOpenApiDocument();

  const origin = new URL(c.req.url).origin;

  return c.json(withServer(await openApiDocument, origin));
});
```

So the "Try it" button of the interactive reference always calls the
deployment the reader opened.

The document is cached after the first build, because the routes never change
while the Worker runs.

---

## 6.1 The endpoints of the API

Every route the Worker serves, grouped by the feature that owns it. The
OpenAPI document is generated from the route specifications, so it always
matches what the Worker answers. This table is hand written, and
`scripts/ci/check-api-reference.mjs` compares it with the code on every
change, so it cannot drift.

### System

| Method | Path         | Purpose                                     |
| ------ | ------------ | ------------------------------------------- |
| `GET`  | `/health`    | The status and the commit of the deployment |
| `GET`  | `/openapi.json` | The OpenAPI 3.1 document               |
| `GET`  | `/docs`      | The interactive API reference               |

### Authentication — `/auth`

| Method | Path                            | Purpose                          |
| ------ | ------------------------------- | -------------------------------- |
| `POST` | `/auth/email/otp/request`       | Request an OTP                   |
| `POST` | `/auth/email/otp/verify`        | Verify an OTP and open a session |
| `GET`  | `/auth/oauth/:provider`          | Start an OAuth sign-in           |
| `GET`  | `/auth/oauth/:provider/callback` | The OAuth callback               |
| `POST` | `/auth/session/exchange`         | Exchange an OAuth code           |
| `GET`  | `/auth/session`                  | Read the session of the caller   |
| `GET`  | `/auth/identities`               | List the identities of the caller |
| `POST` | `/auth/logout`                   | Revoke the session               |

### Onboarding — `/onboarding`

| Method | Path                     | Purpose                       |
| ------ | ------------------------ | ----------------------------- |
| `GET`  | `/onboarding`            | Read the onboarding profile   |
| `PUT`  | `/onboarding`            | Save the onboarding draft     |
| `POST` | `/onboarding/dismiss`    | Dismiss the onboarding        |
| `POST` | `/onboarding/complete`   | Complete the onboarding       |

### Nutrition — `/nutrition`

| Method | Path                                              | Purpose                        |
| ------ | ------------------------------------------------- | ------------------------------ |
| `POST` | `/nutrition/scans`                                 | Scan a photo of a meal         |
| `GET`  | `/nutrition/scans/:id`                             | Read a scan                    |
| `GET`  | `/nutrition/scans/policy`                          | Read the scan policy of the plan |
| `POST` | `/nutrition/meals`                                 | Log a meal                     |
| `PUT`  | `/nutrition/meals/:id`                             | Update a meal                  |
| `DELETE` | `/nutrition/meals/:id`                          | Delete a meal                  |
| `GET`  | `/nutrition/meals/:id/photo`                      | Read the photo of a meal       |
| `GET`  | `/nutrition/today`                                 | The diary of the day           |
| `GET`  | `/nutrition/diary`                                 | The diary of the day, assembled |
| `GET`  | `/nutrition/history`                               | The history of the diary       |
| `GET`  | `/nutrition/foods`                                 | The food library               |
| `POST` | `/nutrition/recommendations`                       | Recommend meals                |
| `POST` | `/nutrition/meal-plans`                            | Plan the meals of a period     |
| `GET`  | `/nutrition/meal-plans`                            | The meal plans of the user     |
| `GET`  | `/nutrition/meal-plans/:id`                        | Read a meal plan               |
| `POST` | `/nutrition/meal-plans/:id/meals/:mealId/replace`  | Replace a planned meal         |
| `POST` | `/nutrition/meal-plans/:id/meals/:mealId/complete` | Complete a planned meal        |

### Coach — `/coach`

| Method | Path                             | Purpose                        |
| ------ | -------------------------------- | ------------------------------ |
| `POST` | `/coach/workout-sessions`        | Upload a workout session       |
| `GET`  | `/coach/workout-sessions`        | List the workout sessions      |
| `GET`  | `/coach/workout-sessions/:sessionId` | Read a workout session     |
| `GET`  | `/coach/body-state`              | Read the body state            |
| `GET`  | `/coach/recommendations`         | Read the recommendations       |
| `GET`  | `/coach/exercises/:exerciseId/guide` | Read the guide of an exercise |
| `POST` | `/coach/chat`                    | Ask the coach a question       |
| `GET`  | `/coach/chat/conversations`      | List the conversations         |
| `GET`  | `/coach/chat/conversations/:conversationId` | Read a conversation   |

### Body — `/body`

| Method | Path                     | Purpose                       |
| ------ | ------------------------ | ----------------------------- |
| `POST` | `/body/measurements`     | Record a measurement          |
| `GET`  | `/body/measurements`     | List the measurements         |

### Profile — `/profile`

| Method | Path                   | Purpose                       |
| ------ | ---------------------- | ----------------------------- |
| `GET`  | `/profile/preferences` | Read the preferences of the user |
| `PUT`  | `/profile/preferences` | Save the preferences (a new goal recomputes the nutrition target) |
| `GET`  | `/profile/body`        | Read age, physiological profile, height, weight and the daily target |
| `PUT`  | `/profile/body`        | Save the four, recompute the nutrition part of the plan |

### Analysis — `/analysis`

| Method | Path                 | Purpose                      |
| ------ | -------------------- | ---------------------------- |
| `GET`  | `/analysis/overview` | The overview of the period   |
| `GET`  | `/analysis/body`     | The body metrics             |
| `GET`  | `/analysis/nutrition`| The nutrition metrics        |
| `GET`  | `/analysis/workouts` | The workout metrics          |
| `GET`  | `/analysis/movement` | The movement metrics         |
| `GET`  | `/analysis/recovery` | The recovery estimates       |
| `GET`  | `/analysis/insights` | The insights of the period   |

### Dashboard — `/dashboard`

| Method | Path         | Purpose                          |
| ------ | ------------ | -------------------------------- |
| `GET`  | `/dashboard` | The summary of the day           |

The query of the dashboard takes:

| Parameter   | Values          | Purpose                                   |
| ----------- | --------------- | ----------------------------------------- |
| `period`    | `7d`, `30d`, `3m`, `1y` | The window of the report            |
| `tz`        | IANA time zone  | The time zone of the user                 |
| `bodyMetric`| `weight`, `bmi` | The metric of the body the chart shows. The request is a wish: the dashboard falls back to the weight when the data of the user does not support the metric. |

### Missions — `/missions`

| Method | Path                    | Purpose                        |
| ------ | ----------------------- | ------------------------------ |
| `GET`  | `/missions/today`       | The missions of the day        |
| `GET`  | `/missions/calendar`    | The streak calendar            |
| `GET`  | `/missions/streak`      | The current and the longest    |
| `POST` | `/missions/:id/complete` | Complete a mission             |

### Schedule — `/schedule`

| Method | Path                       | Purpose                        |
| ------ | -------------------------- | ------------------------------ |
| `GET`  | `/schedule/today`          | The activities of the day      |
| `GET`  | `/schedule/week`           | The activities of the week     |
| `GET`  | `/schedule/preferences`    | The preferences of the user    |
| `PUT`  | `/schedule/preferences`    | Save the preferences           |
| `POST` | `/schedule/items`          | Add an activity                |
| `PUT`  | `/schedule/items/:id`      | Update an activity             |
| `POST` | `/schedule/items/:id/move` | Move an activity               |
| `POST` | `/schedule/items/:id/skip` | Skip an activity               |
| `POST` | `/schedule/items/:id/swap-meal` | Swap the meal of an activity |
| `POST` | `/schedule/items/:id/swap-exercise` | Swap the exercise of an activity |
| `POST` | `/schedule/conflicts/resolve`     | Resolve the conflicts of the day |

### Weekly Report — `/reports`

| Method | Path                  | Purpose                        |
| ------ | --------------------- | ------------------------------ |
| `GET`  | `/reports`            | The history of the reports     |
| `GET`  | `/reports/latest`     | The most recent report         |
| `GET`  | `/reports/preferences`| The delivery preferences       |
| `PUT`  | `/reports/preferences`| Save the delivery preferences  |
| `GET`  | `/reports/:id`        | Read a report                  |

### Billing — `/billing`

| Method | Path                   | Purpose                                    |
| ------ | ---------------------- | ------------------------------------------ |
| `GET`  | `/billing/plans`       | The catalogue of the plans                 |
| `GET`  | `/billing/subscription` | The subscription and the effective plan    |
| `GET`  | `/billing/entitlements` | The entitlements of the user              |
| `GET`  | `/billing/usage`       | The usage of the user in its windows       |
| `GET`  | `/billing/trial`       | The state of the trial                     |
| `POST` | `/billing/checkout`    | Start the purchase of a plan               |
| `POST` | `/billing/portal`      | Open the portal of the subscriber          |
| `POST` | `/billing/cancel`      | Cancel at the end of the paid period       |
| `POST` | `/billing/resume`      | Resume the subscription                    |
| `POST` | `/billing/restore`     | Restore the purchases of the user          |
| `POST` | `/billing/webhooks/sepay` | Receive the payment notification of SePay |
| `GET`  | `/billing/referral`    | The invite code and the referral program   |
| `POST` | `/billing/referral/redeem` | Redeem the invite code of a friend     |

Every endpoint except the sign-in endpoints and `/health` requires a session.
The web client sends the session as an HttpOnly cookie, the mobile client
sends it as a bearer token.

`POST /billing/webhooks/sepay` is the exception: it is called by the SePay
gateway, never by a client, and is authenticated by the `X-Secret-Key` header
instead of a session.

---

## 7. Testing

`apps/api/src/openapi/document.test.ts` checks that:

- the document declares OpenAPI 3.1 and the metadata of the API;
- the security schemes are declared;
- every route of every feature is described;
- no route that the API does not serve is described;
- every operation has a unique identifier;
- the protected routes require a session;
- the sign-in routes do not require a session;
- every endpoint declares its responses;
- the path and query parameters are described;
- the request bodies are described;
- the multipart body of the scan endpoint is described;
- the health endpoint is described;
- the server of the document is the deployment the request came from.

`apps/api/src/index.test.ts` checks that `/openapi.json` and `/docs` ask for
the password, refuse a wrong one, answer 404 without `DOCS_PASSWORD`, and are
served with the right password.

`scripts/ci/check-api-reference.mjs` compares the endpoint table of this
document with the route specifications of the code, so a route that is served
but not documented fails the gate.

---

## 8. Adding an endpoint

1. Declare the route in the specification array of the feature:

   ```typescript
   export const NUTRITION_ROUTES: RouteSpecification<
     NutritionEnv,
     NutritionRouteDependencies
   >[] = [
     {
       method: "get",
       path: "/water",
       spec: {
         operationId: "readWater",
         summary: "Read the water intake" /* ... */,
       },
       handler: (deps) => async (c) => {
         /* ... */
       },
     },
   ];
   ```

2. Give the operation a unique `operationId`, a summary, a description and its
   responses.

3. Declare the security requirement if the route needs a session.

4. Use the shared helpers (`jsonResponse`, `errorResponses`, `queryParameters`,
   `pathParameters`) so that the route reads like the others.

5. Add a test in `document.test.ts` if the route introduces a new shape.

The document needs no change: it is generated from the specification.

---

## 9. Acceptance Criteria

- [ ] `/openapi.json` serves a valid OpenAPI 3.1 document
- [ ] `/docs` serves the interactive API reference
- [ ] Every endpoint of the API is described
- [ ] The described endpoints are exactly the served endpoints
- [ ] The request and response bodies carry their schemas
- [ ] The protected endpoints declare their security requirement
- [ ] The reference can send a request to the deployment it was opened on
- [ ] The API tests pass
- [ ] The typecheck passes
- [ ] The lint passes
