import { exchangeCode } from "./api";

/**
 * One-time OAuth code redemption.
 *
 * The Auth Service issues a single-use code that is delivered to the app
 * through the `aivo://auth/callback` deep link. On Android the deep link is
 * observed twice: once by the `openAuthSessionAsync` polyfill and once by the
 * Expo Router deep-link listener. Both paths would otherwise redeem the same
 * code, and the second redemption fails because the API consumes the code
 * exactly once.
 *
 * `createExchangeRunner` therefore deduplicates by code: concurrent calls share
 * a single in-flight request and later calls resolve with the cached result.
 */

/** The result of a successful code redemption. */
export type ExchangeResult = {
  token: string;
  expiresAt: string;
};

/** The function that redeems a code against the API. */
export type ExchangeCodeFn = (code: string) => Promise<ExchangeResult>;

/** The number of completed redemptions kept in the cache. */
const RESULT_CACHE_LIMIT = 8;

/**
 * Extract the single-use code from a deep link.
 *
 * The React Native `URL` polyfill cannot parse custom schemes reliably, so the
 * query string is matched directly.
 *
 * @returns The code, or `null` when the URL does not carry one.
 */
export function parseExchangeCode(url: string): string | null {
  const match = /[?&]code=([^&#]+)/.exec(url);
  if (!match || !match[1]) {
    return null;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/**
 * Create a runner that redeems an exchange code at most once.
 *
 * The runner is intentionally stateful and lives for the lifetime of the app
 * so that every caller — the OAuth flow and the deep-link route — shares the
 * same deduplication state.
 */
export function createExchangeRunner(
  redeem: ExchangeCodeFn = exchangeCode,
): (code: string) => Promise<ExchangeResult> {
  const inFlight = new Map<string, Promise<ExchangeResult>>();
  const completed = new Map<string, ExchangeResult>();

  return async function exchangeOnce(code: string): Promise<ExchangeResult> {
    const cached = completed.get(code);
    if (cached) {
      return cached;
    }

    const pending = inFlight.get(code);
    if (pending) {
      return pending;
    }

    const request = redeem(code)
      .then((result) => {
        completed.set(code, result);
        // Keep the cache bounded so a long-lived session cannot grow it
        // without limit.
        if (completed.size > RESULT_CACHE_LIMIT) {
          const oldest = completed.keys().next();
          if (!oldest.done) {
            completed.delete(oldest.value);
          }
        }
        return result;
      })
      .finally(() => {
        inFlight.delete(code);
      });

    inFlight.set(code, request);
    return request;
  };
}

/**
 * The shared exchange runner.
 *
 * A module-level instance is required so the OAuth flow and the deep-link
 * route redeem a code only once between them.
 */
export const exchangeCodeOnce = createExchangeRunner();

/**
 * The state of the app after a failed code redemption.
 *
 * A signed-in user who opens an old or already used sign-in link must not be
 * shown as signed out: the code was refused before a new token was stored,
 * so the session they had is untouched and still valid. Only a visitor
 * without a session, or a new token that was stored but could not be
 * validated, ends signed out.
 */
export function stateAfterFailedExchange(input: {
  /** The session token before the redemption started. */
  tokenBefore: string | null;
  /** The session token when the redemption failed. */
  tokenAfter: string | null;
}): "authenticated" | "unauthenticated" {
  return input.tokenBefore !== null && input.tokenAfter === input.tokenBefore
    ? "authenticated"
    : "unauthenticated";
}
