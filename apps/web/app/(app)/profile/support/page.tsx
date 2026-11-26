"use client";

import { NavigationPlaceholder } from "@/src/features/navigation/navigation-placeholder";

/**
 * The support page.
 *
 * The route is a placeholder: the feature is not built yet. It exists so a
 * deep link to it opens the right destination instead of a page that does
 * not exist.
 */
export default function PlaceholderPage() {
  return <NavigationPlaceholder />;
}
