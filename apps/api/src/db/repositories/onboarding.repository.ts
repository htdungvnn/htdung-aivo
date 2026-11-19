import type {
  InitialPlan,
  OnboardingProfile,
  OnboardingStatus,
} from "@aivo/types";

import type {
  CreateInitialPlanInput,
  InitialPlanRow,
  OnboardingProfileRow,
  OnboardingRepository,
  SaveOnboardingProfileInput,
  UpdateOnboardingProfileInput,
} from "../types";

type D1Result<T> = { results?: T[] } | undefined;

function firstRow<T>(result: D1Result<T>): T | null {
  return result?.results?.[0] ?? null;
}

/**
 * Parse the stored JSON payload.
 *
 * A corrupted payload must not crash the request; an empty profile is used
 * instead so that the user can simply continue the onboarding.
 */
function parseProfile(value: string): OnboardingProfile {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as OnboardingProfile;
    }
  } catch {
    // Fall through to the empty profile below.
  }
  return {};
}

function parsePlan(value: string): InitialPlan {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as InitialPlan;
    }
  } catch {
    // Fall through to the empty plan below.
  }
  return {
    goal: "MAINTAIN_HEALTH",
    nutrition: null,
    training: { daysPerWeek: 0, sessionMinutes: 0, focus: [], weeklySplit: [] },
    movement: { dailySteps: 0 },
    generatedAt: "",
  };
}

function mapProfile(row: Record<string, unknown>): OnboardingProfileRow {
  return {
    userId: String(row["user_id"]),
    status: String(row["status"]) as OnboardingStatus,
    currentStep: String(row["current_step"]),
    data: parseProfile(String(row["data"] ?? "{}")),
    dismissed: Number(row["dismissed"] ?? 0) === 1,
    createdAt: String(row["created_at"]),
    updatedAt: String(row["updated_at"]),
    completedAt: (row["completed_at"] as string | null) ?? null,
  };
}

function mapPlan(row: Record<string, unknown>): InitialPlanRow {
  return {
    id: String(row["id"]),
    userId: String(row["user_id"]),
    data: parsePlan(String(row["data"] ?? "{}")),
    createdAt: String(row["created_at"]),
  };
}

/**
 * Create the D1 backed onboarding repository.
 *
 * All statements use bound parameters; no user input is ever interpolated
 * into SQL.
 */
export function createD1OnboardingRepository(
  db: D1Database,
): OnboardingRepository {
  return {
    async findProfile(userId: string): Promise<OnboardingProfileRow | null> {
      const result = await db
        .prepare(
          `SELECT user_id, status, current_step, data, dismissed, created_at, updated_at, completed_at
           FROM onboarding_profile WHERE user_id = ?1`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapProfile(row) : null;
    },

    async saveProfile(
      input: SaveOnboardingProfileInput,
    ): Promise<OnboardingProfileRow> {
      const data = JSON.stringify(input.data);
      await db
        .prepare(
          `INSERT INTO onboarding_profile
             (user_id, status, current_step, data, dismissed, created_at, updated_at, completed_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6, NULL)
           ON CONFLICT (user_id) DO UPDATE SET
             status = ?2,
             current_step = ?3,
             data = ?4,
             dismissed = ?5,
             updated_at = ?6`,
        )
        .bind(
          input.userId,
          input.status,
          input.currentStep,
          data,
          input.dismissed ? 1 : 0,
          input.now,
        )
        .run();

      const stored = await this.findProfile(input.userId);
      if (!stored) {
        throw new Error("Onboarding profile could not be read after saving.");
      }
      return stored;
    },

    /**
     * Update the answers of a user without touching the lifecycle of the
     * onboarding.
     *
     * A user who finished the onboarding keeps the status, the step and the
     * dismissal: only the answers themselves change. The statement is scoped
     * to the user, so a user can never update the answers of another one.
     */
    async updateProfile(
      input: UpdateOnboardingProfileInput,
    ): Promise<OnboardingProfileRow> {
      const data = JSON.stringify(input.data);
      await db
        .prepare(
          `UPDATE onboarding_profile
           SET data = ?2, updated_at = ?3
           WHERE user_id = ?1`,
        )
        .bind(input.userId, data, input.now)
        .run();

      const stored = await this.findProfile(input.userId);
      if (!stored) {
        throw new Error("Onboarding profile could not be read after updating.");
      }
      return stored;
    },

    async completeProfile(userId: string, now: string): Promise<void> {
      await db
        .prepare(
          `UPDATE onboarding_profile
           SET status = 'COMPLETED', completed_at = ?2, updated_at = ?2
           WHERE user_id = ?1`,
        )
        .bind(userId, now)
        .run();
    },

    async createInitialPlan(
      input: CreateInitialPlanInput,
    ): Promise<InitialPlanRow> {
      const data = JSON.stringify(input.data);
      await db
        .prepare(
          `INSERT INTO initial_plan (id, user_id, data, created_at)
           VALUES (?1, ?2, ?3, ?4)
           ON CONFLICT (user_id) DO NOTHING`,
        )
        .bind(input.id, input.userId, data, input.now)
        .run();

      const stored = await this.findInitialPlan(input.userId);
      if (!stored) {
        throw new Error("Initial plan could not be read after creating it.");
      }
      return stored;
    },

    async findInitialPlan(userId: string): Promise<InitialPlanRow | null> {
      const result = await db
        .prepare(
          `SELECT id, user_id, data, created_at FROM initial_plan WHERE user_id = ?1`,
        )
        .bind(userId)
        .all<Record<string, unknown>>();
      const row = firstRow(result);
      return row ? mapPlan(row) : null;
    },

    async updateInitialPlan(input): Promise<InitialPlanRow | null> {
      // Scoped to the user: a user can never rewrite the plan of another.
      // An UPDATE never creates a plan, so the onboarding stays the only
      // place a plan is born.
      await db
        .prepare(`UPDATE initial_plan SET data = ?2 WHERE user_id = ?1`)
        .bind(input.userId, JSON.stringify(input.data))
        .run();

      return this.findInitialPlan(input.userId);
    },
  };
}
