import NavigationPlaceholder from "@/features/navigation/navigation-placeholder";

/**
 * A screen of the app that is not built yet.
 *
 * The route exists so a deep link to it opens the right destination instead
 * of a screen that does not exist.
 */
export default function PlaceholderRoute({
  params,
}: {
  params: Record<string, string | string[]>;
}) {
  void params;

  return <NavigationPlaceholder />;
}
