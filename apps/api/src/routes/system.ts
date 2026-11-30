import { createRoute, z } from "@hono/zod-openapi";

export const MessageResponseSchema = z
  .object({
    message: z.string().openapi({ example: "Hello Hono!" }),
  })
  .openapi("MessageResponse");

export const HealthResponseSchema = z
  .object({
    status: z.string().openapi({ example: "ok" }),
  })
  .openapi("HealthResponse");

export const getMessageRoute = createRoute({
  method: "get",
  path: "/message",
  operationId: "getMessage",
  summary: "Greeting",
  description: "Returns a plain text greeting.",
  tags: ["System"],
  responses: {
    200: {
      description: "The greeting",
      content: {
        "text/plain": {
          schema: z.string().openapi({ example: "Hello Hono!" }),
        },
      },
    },
  },
});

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
