#!/usr/bin/env node
/**
 * Create the placeholder routes of the mobile app.
 *
 * Every route of the navigation table exists, so a deep link always opens a
 * screen of the right destination instead of a screen that does not exist.
 * The screen explains what will live there until the feature is built.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const mobile = resolve(here, "../apps/mobile/src/app/(tabs)");

/**
 * The routes the web app already has a screen for.
 */
const WEB_ONLY = new Set([]);

/**
 * The routes that do not exist yet.
 *
 * A route that has a screen of its own is not in this list.
 */
const PLACEHOLDERS = [
  "home/streak",
  "home/missions",
  "plan/today",
  "plan/calendar",
  "plan/workout",
  "plan/workout/[workoutId]",
  "plan/workout/[workoutId]/start",
  "plan/workout/session/[sessionId]",
  "plan/nutrition/today",
  "plan/nutrition/meals",
  "plan/nutrition/log",
  "plan/nutrition/capture",
  "plan/missions",
  "plan/week",
  "coach/chat/[conversationId]",
  "coach/history",
  "progress/goals",
  "progress/analysis/[dimension]",
  "progress/reports/weekly/[reportId]",
  "progress/streak",
  "progress/achievements",
  "progress/records",
  "progress/reports",
  "profile/personal",
  "profile/goals",
  "profile/preferences",
  "profile/integrations",
  "profile/notifications",
  "profile/appearance",
  "profile/language",
  "profile/email",
  "profile/privacy",
  "profile/support",
];

/**
 * The screen of a placeholder.
 */
function pageFor(route) {
  const isDynamic = route.includes("[");

  if (!isDynamic) {
    return `import NavigationPlaceholder from "@/features/navigation/navigation-placeholder";

/**
 * A screen of the app that is not built yet.
 *
 * The route exists so a deep link to it opens the right destination instead
 * of a screen that does not exist.
 */
export default function PlaceholderRoute() {
  return <NavigationPlaceholder />;
}
`;
  }

  return `import NavigationPlaceholder from "@/features/navigation/navigation-placeholder";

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
`;
}

for (const route of PLACEHOLDERS) {
  if (WEB_ONLY.has(route)) {
    continue;
  }

  const directory = resolve(mobile, route);
  const file = resolve(directory, "index.tsx");

  await mkdir(directory, { recursive: true });
  await writeFile(file, pageFor(route));
}

console.log(`The ${PLACEHOLDERS.length} placeholder routes were created.`);