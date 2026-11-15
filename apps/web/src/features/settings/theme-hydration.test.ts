import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The theme before the first paint.
 *
 * The theme script mutates the `<html>` element before React hydrates: it
 * sets the class of the theme and the color scheme. React compares the
 * attributes it rendered on the server with the ones it finds in the
 * document, and the difference is reported as a hydration mismatch.
 *
 * The mismatch is expected and harmless, because the script is the authority
 * of the theme: it must run before the stylesheets. The attribute that
 * carries it is therefore marked as one the server and the client are
 * allowed to disagree about.
 */
describe("the theme of the document", () => {
  it("marks the html element as one the client may correct", () => {
    const layout = readFileSync(
      join(process.cwd(), "app/layout.tsx"),
      "utf8",
    );

    expect(layout).toContain("suppressHydrationWarning");
  });

  it("keeps the theme script before the stylesheets", () => {
    const layout = readFileSync(
      join(process.cwd(), "app/layout.tsx"),
      "utf8",
    );

    const script = layout.indexOf("<ThemeScript />");
    const body = layout.indexOf("<body>");

    expect(script).toBeGreaterThan(-1);
    expect(script).toBeLessThan(body);
  });
});
