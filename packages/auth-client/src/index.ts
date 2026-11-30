/**
 * The shared authentication client.
 *
 * The web and the mobile clients speak the same API, so the request shapes
 * and the error handling live here instead of being written twice.
 */

/** The shape the API returns after a successful sign-in. */
export type AuthUser = {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
};

export type AuthSession = {
  accessToken: string;
  /** The lifetime of the access token in seconds. */
  expiresIn: number;
  user: AuthUser;
};

/** The error codes the API returns. */
export type AuthErrorCode =
  | "RATE_LIMITED"
  | "OTP_INVALID"
  | "UNAUTHORIZED"
  | "INVALID_CREDENTIAL"
  | "PROVIDER_UNAVAILABLE";

export class AuthApiError extends Error {
  readonly status: number;
  readonly code: AuthErrorCode | "UNKNOWN";

  constructor(status: number, code: AuthErrorCode | "UNKNOWN", message: string) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
    this.code = code;
  }
}

export type AuthClientOptions = {
  /** The base URL of the API, without a trailing slash. */
  baseUrl: string;
  /** The access token of the current session, when there is one. */
  getToken?: () => string | null | Promise<string | null>;
};

type ErrorBody = {
  error?: { code?: string; message?: string };
};

const isAuthErrorCode = (value: string): value is AuthErrorCode =>
  value === "RATE_LIMITED" ||
  value === "OTP_INVALID" ||
  value === "UNAUTHORIZED" ||
  value === "INVALID_CREDENTIAL" ||
  value === "PROVIDER_UNAVAILABLE";

/**
 * Reads the error the API returned.
 *
 * The API always answers with `{ error: { code, message } }`, but a
 * network failure or a proxy can produce something else, so the body is
 * treated as untrusted.
 */
const toAuthError = async (response: Response): Promise<AuthApiError> => {
  let body: ErrorBody = {};

  try {
    body = (await response.json()) as ErrorBody;
  } catch {
    // The body is not JSON. The status still tells the client something.
  }

  const code = body.error?.code;

  return new AuthApiError(
    response.status,
    code && isAuthErrorCode(code) ? code : "UNKNOWN",
    body.error?.message ?? "The request failed.",
  );
};

const readJson = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    throw await toAuthError(response);
  }

  return (await response.json()) as T;
};

export const createAuthClient = (options: AuthClientOptions) => {
  const { baseUrl } = options;

  const url = (path: string): string => `${baseUrl}${path}`;

  const request = async (
    path: string,
    init: RequestInit & { authenticated?: boolean } = {},
  ): Promise<Response> => {
    const headers = new Headers(init.headers);

    if (init.body) {
      headers.set("content-type", "application/json");
    }

    if (init.authenticated) {
      const token = await options.getToken?.();

      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
    }

    return fetch(url(path), { ...init, headers });
  };

  /**
   * Requests an OTP for the address.
   *
   * The API never returns the code, so the caller only learns that the
   * email was sent.
   */
  const requestOtp = async (email: string): Promise<void> => {
    const response = await request("/auth/otp/request", {
      method: "POST",
      body: JSON.stringify({ email }),
    });

    await readJson<{ sent: boolean }>(response);
  };

  /**
   * Exchanges the OTP for a session.
   */
  const verifyOtp = async (
    email: string,
    code: string,
  ): Promise<AuthSession> => {
    const response = await request("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ email, code }),
    });

    return readJson<AuthSession>(response);
  };

  /**
   * Signs in with a Google credential.
   *
   * The credential is the ID token the client obtained from Google. The
   * server verifies it before it trusts the identity.
   */
  const signInWithGoogle = async (credential: string): Promise<AuthSession> => {
    const response = await request("/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    });

    return readJson<AuthSession>(response);
  };

  /**
   * Signs in with a Facebook access token.
   */
  const signInWithFacebook = async (
    credential: string,
  ): Promise<AuthSession> => {
    const response = await request("/auth/facebook", {
      method: "POST",
      body: JSON.stringify({ credential }),
    });

    return readJson<AuthSession>(response);
  };

  /**
   * Reads the authenticated user.
   */
  const getMe = async (): Promise<AuthUser> => {
    const response = await request("/auth/me", { authenticated: true });

    return readJson<AuthUser>(response);
  };

  return {
    requestOtp,
    verifyOtp,
    signInWithGoogle,
    signInWithFacebook,
    getMe,
  };
};

export type AuthClient = ReturnType<typeof createAuthClient>;
