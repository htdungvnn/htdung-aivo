/**
 * The deep links of the schedule.
 *
 * A notification says "your workout starts in 20 minutes". The link it
 * carries has to open the activity itself and not the day, so the user lands
 * on the row they were told about.
 *
 * The helpers below build and read those links, so the two clients and the
 * API agree on the shape of the anchor.
 */

import type { ScheduleItem } from "@aivo/types";

/**
 * The pattern of the deep link of an activity of the day.
 *
 * The identifier of the activity is the anchor of the day, so the route
 * itself never grows a new segment.
 */
export const SCHEDULE_ITEM_ANCHOR_PATTERN = "item-";

/**
 * The link that opens one activity of the day.
 *
 * @param itemId The identifier of the activity.
 */
export function scheduleItemHref(itemId: string): string {
  return `/plan/today#${SCHEDULE_ITEM_ANCHOR_PATTERN}${itemId}`;
}

/**
 * The identifier of the activity a deep link points at.
 *
 * @param href The link of the notification or of the row.
 * @returns The identifier of the activity, or `null` when the link carries
 * no activity.
 */
export function scheduleItemIdOfHref(href: string | null): string | null {
  if (!href) {
    return null;
  }

  const anchor = href.split("#")[1];

  if (!anchor || !anchor.startsWith(SCHEDULE_ITEM_ANCHOR_PATTERN)) {
    return null;
  }

  const id = anchor.slice(SCHEDULE_ITEM_ANCHOR_PATTERN.length);

  return id.length > 0 ? id : null;
}

/**
 * The anchor of one activity of the day.
 *
 * @param item The activity.
 */
export function scheduleItemAnchor(item: ScheduleItem): string {
  return `${SCHEDULE_ITEM_ANCHOR_PATTERN}${item.id}`;
}

/**
 * The name of the query parameter that carries the activity of a deep link.
 *
 * The Web app uses the anchor of the path, because the browser scrolls to it
 * by itself. A native router has no anchor, so the Mobile app carries the
 * same identifier in a query parameter. Both clients read the same
 * identifier, so one notification opens the same activity on both platforms.
 */
export const SCHEDULE_ITEM_QUERY_KEY = "item";

/**
 * The link that opens one activity of the day on a native client.
 *
 * @param itemId The identifier of the activity.
 */
export function scheduleItemNativeHref(itemId: string): string {
  return `/plan/today?${SCHEDULE_ITEM_QUERY_KEY}=${encodeURIComponent(itemId)}`;
}

/**
 * The identifier of the activity a native deep link points at.
 *
 * @param value The value of the query parameter, or the whole query string.
 * @returns The identifier of the activity, or `null` when the link carries
 * no activity.
 */
export function scheduleItemIdOfQuery(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const raw = value.includes("=") ? value.split("=")[1] : value;

  if (!raw) {
    return null;
  }

  const id = decodeURIComponent(raw);

  return id.length > 0 ? id : null;
}
