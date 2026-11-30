/**
 * Access token issuing and verification.
 *
 * Tokens are short-lived HS256 JWTs signed with a Worker secret. There is no
 * refresh token: when the access token expires the client signs in again.
 */

import { Jwt } from "hono/utils/jwt";

const ALGORITHM = "HS256";
const ISSUER = "aivo-api";

/** Access token lifetime in seconds. */
export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;

export type AccessTokenClaims = {
  sub: string;
  iat: number;
  exp: number;
};

export type TokenErrorReason =
  | "missing"
  | "malformed"
  | "expired"
  | "invalid_signature"
  | "invalid_claims";

export class TokenError extends Error {
  readonly reason: TokenErrorReason;

  constructor(reason: TokenErrorReason) {
    super(`Access token rejected: ${reason}`);
    this.name = "TokenError";
    this.reason = reason;
  }
}

export const createTokenService = (secret: string) => {
  const issueAccessToken = async (userId: string): Promise<string> => {
    const issuedAt = Math.floor(Date.now() / 1000);

    return Jwt.sign(
      {
        sub: userId,
        iat: issuedAt,
        exp: issuedAt + ACCESS_TOKEN_TTL_SECONDS,
        iss: ISSUER,
      },
      secret,
      ALGORITHM,
    );
  };

  const verifyAccessToken = async (
    token: string,
  ): Promise<AccessTokenClaims> => {
    let payload: Record<string, unknown>;

    try {
      payload = await Jwt.verify(token, secret, {
        alg: ALGORITHM,
        iss: ISSUER,
        typ: "JWT",
      });
    } catch (error) {
      throw new TokenError(classifyTokenError(error));
    }

    const subject = payload.sub;

    if (typeof subject !== "string" || subject.length === 0) {
      throw new TokenError("invalid_claims");
    }

    return {
      sub: subject,
      iat: typeof payload.iat === "number" ? payload.iat : 0,
      exp: typeof payload.exp === "number" ? payload.exp : 0,
    };
  };

  return { issueAccessToken, verifyAccessToken };
};

const classifyTokenError = (error: unknown): TokenErrorReason => {
  const name = error instanceof Error ? error.name : "";

  switch (name) {
    case "JwtTokenExpired":
      return "expired";
    case "JwtTokenSignatureMismatched":
      return "invalid_signature";
    case "JwtTokenInvalid":
    case "JwtHeaderInvalid":
    case "JwtTokenIssuer":
    case "JwtAlgorithmMismatch":
      return "malformed";
    default:
      return "invalid_claims";
  }
};

/**
 * Extracts the bearer token from an `Authorization` header.
 *
 * The scheme is compared case-insensitively, as RFC 7235 requires.
 */
export const extractBearerToken = (
  authorizationHeader: string | undefined | null,
): string | null => {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, ...rest] = authorizationHeader.trim().split(/\s+/);

  if (!scheme || scheme.toLowerCase() !== "bearer") {
    return null;
  }

  const token = rest.join(" ").trim();

  return token.length > 0 ? token : null;
};
