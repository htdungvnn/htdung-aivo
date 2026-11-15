/**
 * The return path of the mobile app.
 *
 * A deep link into a protected screen must not send the user to the home
 * screen after the sign-in. The screen the user wanted is remembered here and
 * returned to once the session exists.
 *
 * The path is checked against the destinations of the app before it is used,
 * so a crafted link can never send the app to a route it does not own.
 */

/**
 * The destinations of the app, and the routes that belong to them.
 *
 * A path is a return path when it starts with one of these.
 */
const ALLOWED_PREFIXES = [
  "/home",
  "/plan",
  "/coach",
  "/meals",
  "/progress",
  "/profile",
] as const;

/**
 * The key the return path is stored under.
 */
const STORAGE_KEY = "aivo.return-path";

/**
 * Check whether a path belongs to the app.
 *
 * The check is deliberately strict: the path must be absolute, must not leave
 * the origin and must start with a destination of the app.
 */
export function isAllowedReturnPath(
  path: string | null | undefined,
): boolean {
  if (!path) {
    return false;
  }

  const trimmed = path.trim();

  if (!trimmed.startsWith("/")) {
    return false;
  }

  // A path that starts with two slashes or a scheme leaves the origin.
  if (trimmed.startsWith("//") || trimmed.includes("://")) {
    return false;
  }

  return ALLOWED_PREFIXES.some(
    (prefix) => trimmed === prefix || trimmed.startsWith(`${prefix}/`),
  );
}

/**
 * The storage the return path is kept in.
 *
 * The storage is injected, so the module works the same in the app and in a
 * test.
 */
export type ReturnPathStorage = {
  getItem: (key: string) => string | null | Promise<string | null>;
  setItem: (key: string, value: string) => void | Promise<void>;
  removeItem: (key: string) => void | Promise<void>;
};

/**
 * Remember the screen the user was on.
 */
export async function saveReturnPath(
  path: string | null | undefined,
  storage: ReturnPathStorage,
): Promise<void> {
  if (!isAllowedReturnPath(path)) {
    return;
  }

  await storage.setItem(STORAGE_KEY, path as string);
}

/**
 * The screen the user was on.
 */
export async function readReturnPath(
  storage: ReturnPathStorage,
): Promise<string | null> {
  const stored = await storage.getItem(STORAGE_KEY);

  return isAllowedReturnPath(stored) ? stored : null;
}

/**
 * Forget the screen the user was on.
 */
export async function clearReturnPath(storage: ReturnPathStorage): Promise<void> {
  await storage.removeItem(STORAGE_KEY);
}