import { OpenAPIHono } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";

import { getHealthRoute, getMessageRoute } from "./routes/system";

type AppBindings = {
  Bindings: CloudflareBindings;
};

const app = new OpenAPIHono<AppBindings>();

app.openapi(getMessageRoute, (c) => {
  return c.text("Hello Hono!", 200);
});

app.openapi(getHealthRoute, (c) => {
  return c.json({ status: "ok" }, 200);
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
