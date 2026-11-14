"use client";

import { useEffect, useState } from "react";

/**
 * The origin of the browser, known once the page has been hydrated.
 *
 * The server does not know the origin of the visitor, so the value is empty
 * during the first render and filled in afterwards. A component that uses the
 * value must therefore render the same markup on the server and on the
 * client during the first render, or the hydration fails.
 */
export function useClientOrigin(): string {
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  return origin;
}
