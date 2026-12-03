#!/usr/bin/env node
/**
 * Check that the documentation of the repository is written in English.
 *
 * AIVO is a Vietnam-first product, so Vietnamese appears in the documentation
 * on purpose: the quoted copy of the interface, the names of the dishes of
 * the food library, the names of the Vietnamese legal texts, and the
 * bilingual tables that pair a Vietnamese term with its English equivalent.
 * Those are data, not prose.
 *
 * What must never happen is a sentence of prose in another language, because
 * the reader of the repository cannot follow it. A line that holds Vietnamese
 * next to English is data. A line that holds only Vietnamese is a defect.
 *
 * Usage:
 *   node scripts/ci/check-docs-language.mjs
 *
 * Exit code:
 *   0 when the documentation is in English
 *   1 when a line of prose is not
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { relativePosix } from "../lib/paths.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const docsRoot = join(root, "docs");

/**
 * The Vietnamese letters with their diacritics.
 *
 * The ranges cover Latin-1 Supplement, the Latin Extended-A block and the
 * Latin Extended Additional block, which is where the Vietnamese alphabet
 * lives. The mathematical symbols (`×`, `÷`, `°`, `²`, `±`) sit inside the
 * Latin-1 range, so they are excluded by hand.
 */
const VIETNAMESE = /[À-ÿĀ-ſḀ-ỹ]/;

/** The symbols of Latin-1 that are mathematics, not letters. */
const NOT_LETTERS = new Set([
  "×", // ×
  "÷", // ÷
  "°", // °
  "²", // ²
  "³", // ³
  "±", // ±
  "µ", // µ
  "¶", // ¶
  "§", // §
  "¥", // ¥
  "£", // £
  "€", // €
  "¢", // ¢
]);

/**
 * True when the text holds a Vietnamese letter.
 */
function holdsVietnamese(text) {
  for (const character of text) {
    if (VIETNAMESE.test(character) && !NOT_LETTERS.has(character)) {
      return true;
    }
  }

  return false;
}

/**
 * The words of a text.
 *
 * A word is a run of letters. The Vietnamese letters and the English letters
 * are both letters, so a word is a run of either.
 */
function words(text) {
  return text.match(/[\p{L}]+/gu) ?? [];
}

/**
 * True when the text holds a Vietnamese word.
 *
 * A word is Vietnamese when it carries at least one Vietnamese letter. The
 * word is checked letter by letter, because stripping the accents of a word
 * would leave fragments that look like English ("Việt" becomes "Vit").
 */
function holdsVietnameseWord(text) {
  return words(text).some((word) =>
    [...word].some(
      (character) =>
        VIETNAMESE.test(character) && !NOT_LETTERS.has(character),
    ),
  );
}

/**
 * Remove the Vietnamese words of a text.
 */
function withoutVietnameseWords(text) {
  return words(text)
    .filter(
      (word) =>
        ![...word].some(
          (character) =>
            VIETNAMESE.test(character) && !NOT_LETTERS.has(character),
        ),
    )
    .join(" ");
}

/**
 * The characters that open and close a quoted literal.
 *
 * A quoted literal holds data: the copy of the interface, the name of a dish
 * or the name of a legal text. The prose of the documentation is never
 * inside one.
 */
const QUOTES = new Set([
  "`",
  '"',
  "'",
  "“",
  "”",
  "‘",
  "’",
  "«",
  "»",
]);

/**
 * Collect the files of a directory, recursively.
 */
function collect(directory) {
  const found = [];

  for (const entry of readdirSync(directory)) {
    if (entry === ".DS_Store") {
      continue;
    }

    const path = join(directory, entry);

    if (statSync(path).isDirectory()) {
      found.push(...collect(path));
      continue;
    }

    if (path.endsWith(".md")) {
      found.push(path);
    }
  }

  return found;
}

/**
 * Remove the quoted literals of a line.
 */
function stripQuoted(line) {
  let result = "";
  let quoted = false;

  for (const character of line) {
    if (QUOTES.has(character)) {
      quoted = !quoted;
      continue;
    }

    if (!quoted) {
      result += character;
    }
  }

  return result;
}

/**
 * The lines of a file that hold prose instead of data.
 *
 * The text of a code fence, the quoted literals of a line and the rows of a
 * table are data. Every other line is prose.
 *
 * A row of a table is data because it holds structured values: a key, a
 * path, a label of the interface, a price. A Vietnamese label in a cell is
 * a name, not a sentence.
 */
function proseLines(source) {
  const lines = [];
  let inFence = false;

  source.split("\n").forEach((line, index) => {
    if (line.trimStart().startsWith("```")) {
      inFence = !inFence;
      return;
    }

    if (inFence) {
      return;
    }

    const trimmed = line.trim();

    if (trimmed.startsWith("|")) {
      return;
    }

    const prose = stripQuoted(line);

    if (prose.trim().length > 0) {
      lines.push({ number: index + 1, text: prose });
    }
  });

  return lines;
}

const findings = [];

for (const file of collect(docsRoot).sort()) {
  const source = readFileSync(file, "utf8");

  for (const line of proseLines(source)) {
    if (!holdsVietnameseWord(line.text)) {
      continue;
    }

    // A line that also holds English is data: a bilingual table, a quoted
    // term next to its translation, or a sentence that names a Vietnamese
    // thing. Only a line of pure Vietnamese is a defect.
    const stripped = withoutVietnameseWords(line.text);

    if (/[A-Za-z]{3,}/.test(stripped)) {
      continue;
    }

    findings.push({
      file: relativePosix(root, file),
      line: line.number,
      text: line.text.trim().slice(0, 160),
    });
  }
}

if (findings.length === 0) {
  console.log("The documentation is in English.");
  process.exit(0);
}

console.error("These lines of the documentation are not English:");
for (const finding of findings) {
  console.error(`  ${finding.file}:${finding.line}  ${finding.text}`);
}

process.exit(1);
