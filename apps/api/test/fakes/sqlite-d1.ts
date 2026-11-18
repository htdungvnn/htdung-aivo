import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

/**
 * A D1 database backed by the SQLite engine of Node, for the tests.
 *
 * The in-memory fakes reproduce the behaviour the services expect, but they
 * cannot catch a statement that the real engine refuses, such as a column
 * that no migration creates. This adapter applies every migration of
 * `apps/api/migrations` in order and runs the real SQL of a repository, so
 * a repository test fails exactly where D1 would fail.
 *
 * Only the part of the D1 API the repositories use is implemented.
 */

type Bound = string | number | bigint | null | Uint8Array;

function normalize(value: unknown): Bound {
  if (value === undefined) {
    throw new Error("D1_TYPE_ERROR: undefined is not a supported value.");
  }

  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }

  return value as Bound;
}

class SqliteStatement {
  constructor(
    private readonly db: DatabaseSync,
    readonly sql: string,
    private readonly values: Bound[] = [],
  ) {}

  bind(...values: unknown[]): SqliteStatement {
    return new SqliteStatement(this.db, this.sql, values.map(normalize));
  }

  async all<T>() {
    const rows = this.db.prepare(this.sql).all(...this.values) as T[];

    return { results: rows.map((row) => ({ ...row })), success: true, meta: {} };
  }

  async first<T>(column?: string): Promise<T | null> {
    const row = this.db.prepare(this.sql).get(...this.values) as
      | Record<string, unknown>
      | undefined;

    if (!row) {
      return null;
    }

    return (column ? row[column] : { ...row }) as T;
  }

  async run() {
    return this.execute();
  }

  execute() {
    const result = this.db.prepare(this.sql).run(...this.values);

    return {
      success: true,
      results: [],
      meta: {
        changes: Number(result.changes),
        last_row_id: Number(result.lastInsertRowid),
      },
    };
  }
}

/**
 * Create a fresh database with every migration applied.
 */
export function createSqliteD1(): { db: D1Database; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(":memory:");
  const directory = join(
    dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "migrations",
  );

  const files = readdirSync(directory)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    sqlite.exec(readFileSync(join(directory, file), "utf8"));
  }

  const db = {
    prepare(sql: string) {
      return new SqliteStatement(sqlite, sql);
    },
    async batch(statements: SqliteStatement[]) {
      // A batch of D1 is a transaction: it is applied entirely or not at all.
      sqlite.exec("BEGIN");

      try {
        const results = statements.map((statement) => statement.execute());
        sqlite.exec("COMMIT");

        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
    async exec(sql: string) {
      sqlite.exec(sql);

      return { count: 1, duration: 0 };
    },
  };

  return { db: db as unknown as D1Database, sqlite };
}

/**
 * Insert a user, so the rows that reference `auth_user` can be stored.
 */
export function insertUser(
  sqlite: DatabaseSync,
  id: string,
  email: string | null = null,
): void {
  const now = "2026-11-15T00:00:00.000Z";

  sqlite
    .prepare(
      `INSERT INTO auth_user (id, email, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?3)`,
    )
    .run(id, email, now);
}
