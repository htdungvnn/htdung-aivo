import { z } from "zod";

/**
 * The query parameter helpers of the document.
 *
 * The API validates its query parameters with the same Zod schemas the routes
 * use, so the document describes the parameters that are actually accepted.
 */

/** The OpenAPI schema of a Zod schema. */
export type OpenApiSchema = Record<string, unknown>;

/**
 * Convert a Zod schema into an OpenAPI 3.1 schema.
 *
 * The Zod v4 converter produces a JSON Schema, and OpenAPI 3.1 is based on
 * JSON Schema, so the result is used as it is.
 */
export function toOpenApiSchema(schema: z.ZodType): OpenApiSchema {
  return z.toJSONSchema(schema, {
    target: "openapi-3.1",
    io: "input",
    unrepresentable: "any",
  }) as OpenApiSchema;
}

/**
 * Describe the query parameters of a route.
 *
 * The schema is an object schema: every property becomes a query parameter of
 * its own, which is how an API reference shows them.
 */
export function queryParameters(
  schema: z.ZodType,
  options: { required?: boolean } = {},
): {
  name: string;
  in: "query";
  required: boolean;
  schema: OpenApiSchema;
}[] {
  const converted = toOpenApiSchema(schema);
  const properties = (converted["properties"] ?? {}) as Record<
    string,
    OpenApiSchema
  >;
  const required = new Set((converted["required"] ?? []) as string[]);

  return Object.entries(properties).map(([name, propertySchema]) => ({
    name,
    in: "query",
    required: options.required === true || required.has(name),
    schema: propertySchema,
  }));
}

/**
 * Describe the path parameters of a route.
 *
 * The path parameters of the API are always identifiers, so they are
 * described as plain strings.
 */
export function pathParameters(
  names: readonly string[],
): { name: string; in: "path"; required: true; schema: { type: "string" } }[] {
  return names.map((name) => ({
    name,
    in: "path",
    required: true,
    schema: { type: "string" },
  }));
}
