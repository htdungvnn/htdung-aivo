#!/usr/bin/env node
/**
 * One-off migration of the `forest` color tokens to the role based `brand`
 * tokens, so the dark theme can switch them automatically.
 *
 * - `bg-forest` becomes `bg-brand-surface`: the solid brand background that
 *   carries white text. The decorative fills are fixed by hand afterwards.
 * - `bg-forest-deep` becomes `bg-brand-hover`.
 * - `text-forest`, `border-forest`, `outline-forest` become the `brand`
 *   accent, which is readable on the canvas in both themes.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { globSync } from "node:fs";

const root = process.argv[2];
const files = globSync("{src,app}/**/*.{ts,tsx}", { cwd: root });

for (const file of files) {
  const path = `${root}/${file}`;
  const before = readFileSync(path, "utf8");
  let after = before;

  after = after.replace(/\bbg-forest-deep\b/g, "bg-brand-hover");
  after = after.replace(/\bborder-forest-deep\b/g, "border-brand-hover");
  after = after.replace(/\bbg-forest\b/g, "bg-brand-surface");
  after = after.replace(/\btext-forest\b/g, "text-brand");
  after = after.replace(/\bborder-forest\b/g, "border-brand");
  after = after.replace(/\boutline-forest\b/g, "outline-brand");
  after = after.replace(/\bring-forest\b/g, "ring-brand");

  if (after !== before) {
    writeFileSync(path, after);
    console.log(`updated ${file}`);
  }
}
