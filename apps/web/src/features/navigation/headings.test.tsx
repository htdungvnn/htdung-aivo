import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NavigationPlaceholder } from "@/src/features/navigation/navigation-placeholder";

/**
 * The heading structure of the signed-in area.
 *
 * Every screen of the area opens exactly one heading of level one: the name
 * of the destination. A screen that opens a second one makes a screen reader
 * announce two titles, and the structure of the page is lost.
 */
describe("the headings of the signed-in area", () => {
  it("opens no heading of level one in the placeholder", () => {
    render(<NavigationPlaceholder />);

    expect(
      screen.queryByRole("heading", { level: 1 }),
    ).not.toBeInTheDocument();
  });

  it("opens a heading of level two in the placeholder", () => {
    render(<NavigationPlaceholder />);

    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
  });
});
