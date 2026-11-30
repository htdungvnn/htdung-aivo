import { OpenAPIHono } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";

import { registerAuthRoutes, type AuthEnv } from "./modules/auth";
import type { AuthVariables } from "./middleware/auth.middleware";
import { corsMiddleware } from "./middleware/cors.middleware";
import { getHealthRoute } from "./routes/system";

const app = new OpenAPIHono<AuthEnv>();

/**
 * The web client runs on its own origin, so the API has to allow the
 * browser to call it.
 */
app.use("*", corsMiddleware());

app.openapi(getHealthRoute, (c) => {
  return c.json({ status: "ok" }, 200);
});

registerAuthRoutes(app);

/**
 * The bearer scheme is registered on the registry, so the protected routes
 * can reference it and the Swagger UI offers an "Authorize" button.
 */
app.openAPIRegistry.registerComponent("securitySchemes", "Bearer", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

app.doc31("/openapi.json", (c) => ({
  openapi: "3.1.0",
  info: {
    title: "AIVO API",
    version: "0.1.0",
    description:
      "Vietnam-first AI fitness, nutrition and wellness platform API.",
  },
  servers: [{ url: new URL(c.req.url).origin }],
}));

app.get("/docs", swaggerUI({ url: "/openapi.json" }));

export default app;
