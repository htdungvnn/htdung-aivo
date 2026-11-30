import { createRoute, z } from "@hono/zod-openapi";

import { emailSchema, otpCodeSchema } from "./auth.schema";

export const UserSchema = z
  .object({
    id: z.string().openapi({ example: "0f6c1f9e-6f5b-4a70-9d4a-2b8f5c9e1a11" }),
    email: z.string().nullable().openapi({ example: "user@example.com" }),
    name: z.string().nullable().openapi({ example: "Nguyen Van A" }),
    avatarUrl: z.string().nullable().openapi({ example: null }),
  })
  .openapi("AuthUser");

export const SessionSchema = z
  .object({
    accessToken: z.string().openapi({ example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }),
    expiresIn: z.number().openapi({ example: 3600 }),
    user: UserSchema,
  })
  .openapi("AuthSession");

export const ErrorSchema = z
  .object({
    error: z.object({
      code: z.string().openapi({ example: "OTP_INVALID" }),
      message: z.string().openapi({ example: "The code is invalid or expired" }),
    }),
  })
  .openapi("AuthError");

const otpRequestBody = {
  content: {
    "application/json": {
      schema: z.object({
        email: emailSchema,
      }),
    },
  },
  required: true,
};

const otpVerifyBody = {
  content: {
    "application/json": {
      schema: z.object({
        email: emailSchema,
        code: otpCodeSchema,
      }),
    },
  },
  required: true,
};

const providerBody = (provider: "Google" | "Facebook") => ({
  content: {
    "application/json": {
      schema: z.object({
        credential: z
          .string()
          .min(1)
          .openapi({ example: "provider-issued-token" }),
      }),
    },
  },
  required: true,
});

const unauthorized = {
  description: "The request is not authenticated",
  content: {
    "application/json": {
      schema: ErrorSchema,
    },
  },
};

const badRequest = {
  description: "The request could not be processed",
  content: {
    "application/json": {
      schema: ErrorSchema,
    },
  },
};

export const requestOtpRoute = createRoute({
  method: "post",
  path: "/auth/otp/request",
  operationId: "requestOtp",
  summary: "Request an email OTP",
  description:
    "Sends a 6-digit code to the address. The response never contains the code.",
  tags: ["Auth"],
  request: { body: otpRequestBody },
  responses: {
    200: {
      description: "The code was sent when the address is eligible for one",
      content: {
        "application/json": {
          schema: z.object({ sent: z.boolean() }),
        },
      },
    },
    400: badRequest,
    429: {
      description: "Too many requests",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

export const verifyOtpRoute = createRoute({
  method: "post",
  path: "/auth/otp/verify",
  operationId: "verifyOtp",
  summary: "Verify an email OTP",
  description: "Exchanges a valid code for an access token.",
  tags: ["Auth"],
  request: { body: otpVerifyBody },
  responses: {
    200: {
      description: "The code was accepted",
      content: {
        "application/json": {
          schema: SessionSchema,
        },
      },
    },
    400: badRequest,
    401: unauthorized,
    429: {
      description: "Too many attempts",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});

export const googleLoginRoute = createRoute({
  method: "post",
  path: "/auth/google",
  operationId: "loginWithGoogle",
  summary: "Sign in with Google",
  description:
    "Verifies a Google credential server-side and returns an access token.",
  tags: ["Auth"],
  request: { body: providerBody("Google") },
  responses: {
    200: {
      description: "The credential was accepted",
      content: {
        "application/json": {
          schema: SessionSchema,
        },
      },
    },
    400: badRequest,
    401: unauthorized,
  },
});

export const facebookLoginRoute = createRoute({
  method: "post",
  path: "/auth/facebook",
  operationId: "loginWithFacebook",
  summary: "Sign in with Facebook",
  description:
    "Verifies a Facebook credential server-side and returns an access token.",
  tags: ["Auth"],
  request: { body: providerBody("Facebook") },
  responses: {
    200: {
      description: "The credential was accepted",
      content: {
        "application/json": {
          schema: SessionSchema,
        },
      },
    },
    400: badRequest,
    401: unauthorized,
  },
});

export const meRoute = createRoute({
  method: "get",
  path: "/auth/me",
  operationId: "getCurrentUser",
  summary: "Get the current user",
  description: "Returns the profile of the authenticated caller.",
  tags: ["Auth"],
  security: [{ Bearer: [] }],
  responses: {
    200: {
      description: "The current user",
      content: {
        "application/json": {
          schema: UserSchema,
        },
      },
    },
    401: unauthorized,
  },
});
