import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { createSqliteD1, insertUser } from "../../../test/fakes/sqlite-d1";

import { createD1ScheduleRepository } from "./schedule.repository";

const MIGRATION = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "migrations",
  "0017_aivo_schedule_explanation.sql",
);

function insertItem(
  sqlite: ReturnType<typeof createSqliteD1>["sqlite"],
  id: string,
): void {
  sqlite
    .prepare(
      `INSERT INTO schedule_item
         (id, user_id, date, type, title, start_time, end_time,
          duration_minutes, priority, status, source, reason, created_at,
          updated_at)
       VALUES (?1, 'user-1', '2026-11-19', 'WORKOUT', 'Tập toàn thân', '07:00',
               '07:30', 30, 'HIGH', 'PLANNED', 'ENGINE', 'GOAL', ?2, ?2)`,
    )
    .run(id, "2026-11-19T00:00:00.000Z");
}

describe("the D1 schedule repository", () => {
  it("reads the items of a database created with the first 0008", async () => {
    const { db, sqlite } = createSqliteD1();
    insertUser(sqlite, "user-1");

    // The first version of 0008 had no "explanation" column, and a database
    // that applied it never got the column: 0008 was edited afterwards.
    sqlite.exec(`ALTER TABLE schedule_item DROP COLUMN explanation`);
    insertItem(sqlite, "item-1");

    sqlite.exec(readFileSync(MIGRATION, "utf8"));

    const items = await createD1ScheduleRepository(db).listItemsBetween(
      "user-1",
      "2026-11-19",
      "2026-11-19",
    );

    expect(items.map((item) => item.id)).toEqual(["item-1"]);
    expect(items[0]?.explanation).toBeNull();
  });

  it("stores the items of a day and updates them on a second save", async () => {
    const { db, sqlite } = createSqliteD1();
    insertUser(sqlite, "user-1");
    const repository = createD1ScheduleRepository(db);

    const item = {
      id: "item-1",
      userId: "user-1",
      date: "2026-11-19",
      type: "WORKOUT",
      titleKey: null,
      title: "Tập toàn thân",
      description: null,
      startTime: "07:00",
      endTime: "07:30",
      durationMinutes: 30,
      priority: "HIGH",
      status: "PLANNED",
      source: "ENGINE",
      relatedEntityId: null,
      isLocked: false,
      reason: "GOAL",
      explanation: "Buổi sáng là lúc bạn rảnh nhất.",
      metadata: { intensity: "moderate" },
      now: "2026-11-19T00:00:00.000Z",
    } as unknown as Parameters<typeof repository.saveItems>[0][number];

    await repository.saveItems([item]);
    await repository.saveItems([
      { ...item, title: "Đi bộ nhanh", now: "2026-11-19T01:00:00.000Z" },
    ]);

    const items = await repository.listItems("user-1", "2026-11-19");

    expect(items).toHaveLength(1);
    expect(items[0]?.title).toBe("Đi bộ nhanh");
    expect(items[0]?.explanation).toBe("Buổi sáng là lúc bạn rảnh nhất.");
    expect(items[0]?.updatedAt).toBe("2026-11-19T01:00:00.000Z");
  });

  it("reads the items of a database created with the current 0008", async () => {
    const { db, sqlite } = createSqliteD1();
    insertUser(sqlite, "user-1");
    insertItem(sqlite, "item-1");

    const items = await createD1ScheduleRepository(db).listItems(
      "user-1",
      "2026-11-19",
    );

    expect(items).toHaveLength(1);
  });
});
