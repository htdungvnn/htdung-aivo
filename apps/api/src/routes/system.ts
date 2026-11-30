import { createRoute, z } from "@hono/zod-openapi";

export const HealthResponseSchema = z
  .object({
    status: z.string().openapi({ example: "ok" }),
  })
  .openapi("HealthResponse");

export const getHealthRoute = createRoute({
  method: "get",
  path: "/health",
  operationId: "getHealth",
  summary: "Health check",
  description: "Returns the service status.",
  tags: ["System"],
  responses: {
    200: {
      description: "The service is healthy",
      content: {
        "application/json": {
          schema: HealthResponseSchema,
        },
      },
    },
  },
});
