/**
 * The shared helpers of the D1 repositories.
 *
 * Every repository reads rows and parses the JSON columns the same way. The
 * helpers live here so that a row is read the same way in every feature: a
 * malformed column never breaks a request, and the caller always receives the
 * fallback it asked for.
 */

/** The result of a D1 statement that returns rows. */
export type D1Rows<T> = { results?: T[] } | undefined;

/**
 * The first row of a result, or `null` when the result is empty.
 */
export function firstRow<T>(result: D1Rows<T>): T | null {
  return result?.results?.[0] ?? null;
}

/**
 * The rows of a result, never `null`.
 */
export function rowsOf<T>(result: D1Rows<T>): T[] {
  return result?.results ?? [];
}

/**
 * Parse a JSON column.
 *
 * A malformed column never breaks the read: the caller receives the
 * fallback, so one broken row never costs the product its data.
 *
 * Only a string is parsed. A column that holds something else is treated as
 * a missing one, so a driver that returns a number or an object never makes
 * the caller believe it read a document.
 */
export function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || value.trim().length === 0) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(value) as unknown;

    if (parsed !== null && parsed !== undefined) {
      return parsed as T;
    }
  } catch {
    // The column is not valid JSON: the fallback is used.
  }

  return fallback;
}

/**
 * Parse a JSON column that holds an object.
 *
 * A column that holds a list, a number or a broken payload is not an object:
 * the fallback is used instead.
 */
export function parseJsonObject(value: unknown): Record<string, unknown> {
  const parsed = parseJson<unknown>(value, null);

  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return parsed as Record<string, unknown>;
  }

  return {};
}
