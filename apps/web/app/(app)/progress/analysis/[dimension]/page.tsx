"use client";

import { NavigationPlaceholder } from "@/src/features/navigation/navigation-placeholder";

/**
 * A screen of the app that is not built yet.
 *
 * The route exists so a deep link to it opens the right destination instead
 * of a page that does not exist.
 */
export default function PlaceholderPage({
  params,
}: {
  params: Record<string, string | string[]>;
}) {
  void params;

  return <NavigationPlaceholder />;
}
