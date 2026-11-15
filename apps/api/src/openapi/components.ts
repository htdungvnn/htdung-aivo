import { apiErrorSchema } from "@aivo/validation";
import { resolver } from "hono-openapi";
import type { DescribeRouteOptions } from "hono-openapi";

/**
 * The shared OpenAPI building blocks.
 *
 * Every endpoint of the API answers with the same public error shape, so the
 * error responses are declared once and reused. Declaring them in one place
 * also keeps the document honest: an endpoint that forgets an error response
 * is visible in the review of the document.
 */

/** The JSON body of an error response. */
export const errorBody = resolver(apiErrorSchema);

/**
 * The error responses every endpoint can answer with.
 *
 * The status codes are the ones the API actually returns. An endpoint that
 * cannot return one of them simply does not list it.
 */
export const errorResponses = {
  400: {
    description: "The request is invalid.",
    content: { "application/json": { schema: errorBody } },
  },
  401: {
    description: "Authentication is required.",
    content: { "application/json": { schema: errorBody } },
  },
  402: {
    description: "The quota of the plan is exhausted.",
    content: { "application/json": { schema: errorBody } },
  },
  403: {
    description: "The feature is not part of the plan.",
    content: { "application/json": { schema: errorBody } },
  },
  404: {
    description: "The resource does not exist.",
    content: { "application/json": { schema: errorBody } },
  },
  409: {
    description: "The request conflicts with the current state.",
    content: { "application/json": { schema: errorBody } },
  },
  413: {
    description: "The photo is too large.",
    content: { "application/json": { schema: errorBody } },
  },
  415: {
    description: "The photo format is not supported.",
    content: { "application/json": { schema: errorBody } },
  },
  422: {
    description: "The request cannot be satisfied.",
    content: { "application/json": { schema: errorBody } },
  },
  429: {
    description: "Too many requests.",
    content: { "application/json": { schema: errorBody } },
  },
  500: {
    description: "Something went wrong on the server.",
    content: { "application/json": { schema: errorBody } },
  },
  501: {
    description: "The feature is not available yet.",
    content: { "application/json": { schema: errorBody } },
  },
} as const satisfies NonNullable<DescribeRouteOptions["responses"]>;

/**
 * Build a documented JSON response.
 *
 * The response is described with the schema of the body, so the document and
 * the implementation describe the same payload.
 */
export function jsonResponse<T extends Parameters<typeof resolver>[0]>(
  description: string,
  schema: T,
): {
  description: string;
  content: { "application/json": { schema: ReturnType<typeof resolver<T>> } };
} {
  return {
    description,
    content: { "application/json": { schema: resolver(schema) } },
  };
}
