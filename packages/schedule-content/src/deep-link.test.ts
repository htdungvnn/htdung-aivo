import { describe, expect, it } from "vitest";

import {
  scheduleItemAnchor,
  scheduleItemHref,
  scheduleItemIdOfHref,
  scheduleItemIdOfQuery,
  scheduleItemNativeHref,
  SCHEDULE_ITEM_QUERY_KEY,
} from "./deep-link";

describe("the deep link of an activity", () => {
  it("opens the day with the activity as the anchor", () => {
    expect(scheduleItemHref("item-1")).toBe("/plan/today#item-item-1");
  });

  it("reads the activity back out of the link", () => {
    expect(scheduleItemIdOfHref("/plan/today#item-item-1")).toBe("item-1");
  });

  it("reads nothing out of a link without an anchor", () => {
    expect(scheduleItemIdOfHref("/plan/today")).toBeNull();
    expect(scheduleItemIdOfHref("/plan/today#something-else")).toBeNull();
    expect(scheduleItemIdOfHref("/plan/today#item-")).toBeNull();
    expect(scheduleItemIdOfHref(null)).toBeNull();
  });

  it("names the anchor of an activity", () => {
    expect(scheduleItemAnchor({ id: "abc" } as never)).toBe("item-abc");
  });

  it("builds a link the reader understands", () => {
    const href = scheduleItemHref("abc");

    expect(scheduleItemIdOfHref(href)).toBe("abc");
  });
});

describe("the deep link of an activity on a native client", () => {
  it("carries the activity in a query parameter", () => {
    expect(scheduleItemNativeHref("abc")).toBe("/plan/today?item=abc");
    expect(SCHEDULE_ITEM_QUERY_KEY).toBe("item");
  });

  it("reads the activity back out of the query", () => {
    expect(scheduleItemIdOfQuery("abc")).toBe("abc");
    expect(scheduleItemIdOfQuery("item=abc")).toBe("abc");
    expect(scheduleItemIdOfQuery("item=item-1")).toBe("item-1");
  });

  it("reads nothing out of a query without an activity", () => {
    expect(scheduleItemIdOfQuery("")).toBeNull();
    expect(scheduleItemIdOfQuery(null)).toBeNull();
    expect(scheduleItemIdOfQuery("item=")).toBeNull();
  });

  it("encodes an identifier that needs it", () => {
    const id = "item with space";

    expect(scheduleItemIdOfQuery(scheduleItemNativeHref(id))).toBe(id);
  });
});
