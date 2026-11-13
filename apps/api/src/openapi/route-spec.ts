import type { Env, Handler, Hono } from "hono";
import { describeRoute } from "hono-openapi";
import type { DescribeRouteOptions } from "hono-openapi";

/**
 * The shared route specification.
 *
 * The Worker builds its route sub-apps per request, because the routes need
 * the Worker bindings and secrets. An OpenAPI document generated from the
 * live app would therefore be empty.
 *
 * A feature therefore declares its routes once, in a specification array. The
 * feature builds its Hono app from that array, and the documentation builder
 * mounts the same arrays into a documentation-only app. The document and the
 * Worker therefore always describe the same API.
 */

/** The HTTP methods a documented route can use. */
export type DocumentedMethod = "get" | "post" | "put" | "delete";

/**
 * A documented route.
 *
 * The handler is a factory: it is called with the dependencies of the feature
 * when the route is registered, so the runtime app and the documentation app
 * share the same declaration.
 */
export type RouteSpecification<TEnv extends Env, TDeps> = {
  method: DocumentedMethod;
  /** The path, relative to the mount point of the feature. */
  path: string;
  /** The OpenAPI metadata of the route. */
  spec: DescribeRouteOptions;
  /** Build the handler of the route. */
  handler: (dependencies: TDeps) => Handler<TEnv>;
};

/**
 * A documented route, without the type of its handler.
 *
 * The documentation app only needs the metadata of a route, so it accepts the
 * routes of every feature, whatever the type of their handler.
 */
export type DocumentedRoute = {
  method: DocumentedMethod;
  path: string;
  spec: DescribeRouteOptions;
};

/**
 * Register the routes of a feature on a Hono app.
 *
 * Every route is described, so the app also carries the OpenAPI metadata.
 */
export function registerRoutes<TEnv extends Env, TDeps>(
  app: Hono<TEnv>,
  routes: readonly RouteSpecification<TEnv, TDeps>[],
  dependencies: TDeps,
): void {
  for (const route of routes) {
    app.on(
      route.method,
      route.path,
      describeRoute(route.spec) as Handler<TEnv>,
      route.handler(dependencies),
    );
  }
}

/**
 * Describe the routes of a feature without registering a handler.
 *
 * The documentation app mounts the same route specifications as the runtime
 * app, but without the handlers: the handlers need the Worker bindings, and
 * the documentation app never serves a request. The metadata comes from the
 * same arrays, so the document can never describe a route the API does not
 * serve.
 */
export function describeRoutes(
  app: Hono,
  routes: readonly DocumentedRoute[],
): void {
  for (const route of routes) {
    app.on(route.method, route.path, describeRoute(route.spec) as Handler);
  }
}

/**
 * The security schemes of the API.
 *
 * The web client sends the session as an HttpOnly cookie, the mobile client
 * sends it as a bearer token. Both carry the same session.
 */
export const SESSION_SECURITY_SCHEMES = {
  sessionCookie: {
    type: "apiKey",
    in: "cookie",
    name: "aivo_session",
    description: "The session cookie of the web client.",
  },
  sessionBearer: {
    type: "http",
    scheme: "bearer",
    description: "The session token of the mobile client.",
  },
} as const;

/**
 * The security requirement of a protected route.
 *
 * A route accepts either credential, so the requirement lists both.
 */
export const SESSION_SECURITY: NonNullable<DescribeRouteOptions["security"]> = [
  { sessionCookie: [] },
  { sessionBearer: [] },
];

/**
 * Read a path parameter of a route.
 *
 * The parameter is always part of the path of the route, so a missing value is
 * a bug in the routing table and not a client mistake.
 */
export function pathParameter(
  c: { req: { param(key: string): string | undefined } },
  name: string,
): string {
  const value = c.req.param(name);
  if (!value) {
    throw new Error(`The path parameter "${name}" is missing.`);
  }
  return value;
}
