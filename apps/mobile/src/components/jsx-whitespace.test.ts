import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Raw text between two tags.
 *
 * In JSX, spaces between a closing `>` and the next tag on the same line are
 * kept as a string. React Native refuses a string outside a `<Text>`: in
 * development it raises "Text strings must be rendered within a <Text>
 * component", and in a release build the screen can crash. The Plan tab
 * shipped `>                <View` and failed as soon as the schedule loaded.
 *
 * The mobile tests have no React Native renderer, so the guard reads the
 * sources.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function sources(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);

    if (statSync(path).isDirectory()) {
      return sources(path);
    }

    return path.endsWith(".tsx") ? [path] : [];
  });
}

describe("the JSX of the mobile app", () => {
  it("never leaves spaces between two tags on the same line", () => {
    const offenders: string[] = [];

    for (const file of sources(root)) {
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, index) => {
          // `=> <Bubble />` is an arrow function, not text between tags.
          if (/[^=]>[ \t]+<[A-Z]/.test(line) && !/=>[ \t]+<[A-Z]/.test(line)) {
            offenders.push(`${relative(root, file)}:${index + 1}`);
          }
        });
    }

    expect(offenders).toEqual([]);
  });
});
