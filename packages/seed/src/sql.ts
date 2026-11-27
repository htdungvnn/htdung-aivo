/**
 * The helpers that build the statements of the seed.
 *
 * The seed of AIVO is data, never schema: the tables are created by the
 * migrations of the API and the rows are written by the seed. The two live
 * apart on purpose, so a schema change and a data change never travel
 * together and a deploy can apply them in the order it needs.
 *
 * The helpers here are the only place that knows how a value of the seed
 * becomes a value of SQL, so every file of the seed is written the same way.
 */

/**
 * Escape a value of a statement of SQL.
 *
 * The value of a string is wrapped in quotes and every quote inside it is
 * doubled, so a text of the seed can never end the string and start a
 * statement of its own.
 */
export function literal(value: string | number | null): string {
  if (value === null || value === undefined) {
    return "null";
  }

  if (typeof value === "number") {
    return String(value);
  }

  return "'" + String(value).replaceAll("'", "''") + "'";
}

/**
 * Build a statement that inserts the rows of a table.
 *
 * The statement is `INSERT OR IGNORE`, so the seed is idempotent: applying it
 * twice writes the same rows and never fails. A row that is already there and
 * that carries a different value is left alone, so a value an operator
 * changed by hand is never overwritten by the seed.
 *
 * @param table The name of the table.
 * @param columns The columns of the rows, in the order of the values.
 * @param rows The rows, each one an array of the values of the columns.
 * @returns The statement, or `null` when there is no row to insert.
 */
export function insertStatement(
  table: string,
  columns: readonly string[],
  rows: ReadonlyArray<ReadonlyArray<string | number | null>>,
): string | null {
  if (rows.length === 0) {
    return null;
  }

  const lines = [
    `INSERT OR IGNORE INTO "${table}"`,
    `  (${columns.map((column) => `"${column}"`).join(", ")})`,
    "VALUES",
  ];

  lines.push(
    rows
      .map((row, index) => {
        const values = row.map((value) => literal(value)).join(", ");
        return `  (${values})${index === rows.length - 1 ? ";" : ","}`;
      })
      .join("\n"),
  );

  return lines.join("\n");
}

/**
 * The comment that opens a file of the seed.
 *
 * The comment explains what the file holds and where it comes from, so a
 * reader of the database finds the reason of the row and not only the row.
 *
 * @param title The title of the file.
 * @param lines The lines of the explanation.
 * @returns The lines of the comment.
 */
export function seedHeader(title: string, lines: readonly string[]): string[] {
  return [
    `-- ${title}`,
    "--",
    ...lines.map((line) => (line.length === 0 ? "--" : `-- ${line}`)),
  ];
}
