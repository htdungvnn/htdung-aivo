import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandMark, LandingBrandLockup, LandingMark, Logo } from "./logo";

/**
 * The logo of AIVO on the Web.
 *
 * The logo is drawn from the shared geometry of `@aivo/theme`, so the
 * rendered markup has to carry the path of the mark and the tokens of the
 * badge. A change of the geometry that never reaches this file is caught
 * here, and a stale path is caught by the assertion on the old letterform.
 */
describe("the logo of AIVO on the Web", () => {
  it("renders the delta peak of the mark", () => {
    const { container } = render(<BrandMark />);

    const path = container.querySelector("path");

    expect(path).toBeDefined();
    expect(path?.getAttribute("d")).toContain("M30 14 C31.1 14 32.1 14.7 32.5 15.7");
  });

  it("draws the mark in the tight view box, so it fills its own square", () => {
    const { container } = render(<BrandMark />);

    const svg = container.querySelector("svg");

    expect(svg?.getAttribute("viewBox")).toBe("13.52 14 32.78 32.78");
  });

  it("renders the badge with its hairline border", () => {
    const { container } = render(<LandingMark />);

    const rect = container.querySelector("rect");

    expect(rect?.getAttribute("rx")).toBe("18");
    expect(rect?.getAttribute("stroke-width")).toBe("1.5");
    expect(rect?.getAttribute("fill-opacity")).toBe("0.12");
    expect(rect?.getAttribute("stroke-opacity")).toBe("0.4");
  });

  it("renders the logo of the product as the badge of the brand", () => {
    const { container } = render(<Logo />);

    expect(container.querySelector("rect")).toBeDefined();
    expect(container.querySelector("rect")?.getAttribute("rx")).toBe("18");
  });

  it("renders the lockup with the wordmark and the tagline", () => {
    const { container } = render(
      <LandingBrandLockup tagline="Health intelligence" />,
    );

    expect(container.textContent).toContain("AIVO");
    expect(container.textContent).toContain("Health intelligence");
  });
});
