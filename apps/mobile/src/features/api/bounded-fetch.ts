/**
 * The bounded call of the API.
 *
 * A request that never answers leaves the screen waiting for ever: the user
 * presses a button and nothing happens. Every call of the Mobile app
 * therefore carries a deadline and an abort signal.
 *
 * The deadline is a client concern, so it lives here and not in the API: the
 * API bounds the model it calls, but it cannot bound the network of a device
 * that lost its connection.
 */

import { API_BASE_URL } from "@/features/auth/constants";

/**
 * The longest wait of a call, in milliseconds.
 *
 * A call of the AI is the slowest one: the model of the platform answers in
 * twenty seconds at the worst. The deadline is a little longer, so a slow
 * answer still arrives, and a dead network is given up on.
 */
export const API_TIMEOUT_MS = 30_000;

/**
 * The error thrown when a call did not answer in time.
 *
 * The code is stable, so the screen can localize the sentence instead of
 * showing the raw message of a failure.
 */
export class ApiTimeoutError extends Error {
  readonly code = "API_TIMEOUT";

  constructor(timeoutMs: number) {
    super(`The request did not answer within ${timeoutMs} ms.`);
    this.name = "ApiTimeoutError";
  }
}

/**
 * The options of a bounded call.
 */
export type BoundedFetchOptions = RequestInit & {
  /** The deadline of the call, in milliseconds. */
  timeoutMs?: number;
};

/**
 * Call the API with a deadline.
 *
 * The call is aborted when the deadline passes, so the connection is closed
 * instead of being left open, and the caller always gets an answer.
 */
export async function boundedFetch(
  path: string,
  options: BoundedFetchOptions = {},
): Promise<Response> {
  const { timeoutMs = API_TIMEOUT_MS, signal, ...rest } = options;
  const controller = new AbortController();

  // The caller may bring its own signal, for example to cancel a request
  // when the screen goes away. The two are joined, so either one stops the
  // call.
  const abortFromCaller = () => controller.abort(signal?.reason);

  if (signal) {
    if (signal.aborted) {
      controller.abort(signal.reason);
    } else {
      signal.addEventListener("abort", abortFromCaller, { once: true });
    }
  }

  const timer = setTimeout(() => {
    controller.abort(new ApiTimeoutError(timeoutMs));
  }, timeoutMs);

  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      signal: controller.signal,
    });
  } catch (caught) {
    // An aborted call is a timeout when the deadline caused it, and a
    // cancellation when the caller did.
    if (controller.signal.aborted && controller.signal.reason instanceof ApiTimeoutError) {
      throw controller.signal.reason;
    }

    throw caught;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abortFromCaller);
  }
}
