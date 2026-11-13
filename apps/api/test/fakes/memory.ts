import type {
  AuthRepository,
  CompleteMealPlanMealInput,
  CreateExchangeCodeInput,
  CreateFoodPreferenceInput,
  CreateFoodScanInput,
  CreateIdentityInput,
  CreateMealPlanInput,
  CreateOAuthStateInput,
  CreateOtpChallengeInput,
  CreateSessionInput,
  CreateUserInput,
  ExchangeCodeRow,
  FoodPreferenceRow,
  FoodScanCandidateRow,
  FoodScanRow,
  IdentityRow,
  InitialPlanRow,
  MealFoodRow,
  MealPlanMealRow,
  MealPlanRow,
  MealRow,
  NutritionRepository,
  OAuthStateRow,
  OnboardingProfileRow,
  OnboardingRepository,
  OtpChallengeRow,
  RateLimitRepository,
  ReplaceMealPlanMealInput,
  SaveMealInput,
  SessionRow,
  UserRow,
} from "../../src/db/types";
import type { EmailService } from "../../src/features/auth/email.service";

/**
 * An in-memory authentication repository.
 *
 * The repository contract is the only boundary the domain depends on, so the
 * whole authentication flow can be tested without a database.
 */
export function createMemoryAuthRepository(): AuthRepository {
  const users = new Map<string, UserRow>();
  const identities = new Map<string, IdentityRow>();
  const sessions = new Map<string, SessionRow>();
  const otpChallenges = new Map<string, OtpChallengeRow>();
  const oauthStates = new Map<string, OAuthStateRow>();
  const exchangeCodes = new Map<string, ExchangeCodeRow>();

  const identityKey = (provider: string, providerUserId: string) =>
    `${provider}:${providerUserId}`;

  return {
    async findUserById(id) {
      return users.get(id) ?? null;
    },
    async findUserByEmail(email) {
      for (const user of users.values()) {
        if (user.email === email) {
          return user;
        }
      }
      return null;
    },
    async createUser(input: CreateUserInput) {
      // The email column of a user is unique in the database, so the fake
      // enforces the same constraint. Without it, a bug that stores a
      // duplicate email would pass the tests and fail against the real
      // database.
      if (input.email) {
        const taken = [...users.values()].some((user) => user.email === input.email);
        if (taken) {
          throw new Error("UNIQUE constraint failed: auth_user.email");
        }
      }

      const row: UserRow = {
        id: input.id,
        email: input.email,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        createdAt: input.now,
        updatedAt: input.now,
      };
      users.set(row.id, row);
      return row;
    },

    async findIdentity(provider, providerUserId) {
      return identities.get(identityKey(provider, providerUserId)) ?? null;
    },
    async findIdentityByUserAndProvider(userId, provider) {
      for (const identity of identities.values()) {
        if (identity.userId === userId && identity.provider === provider) {
          return identity;
        }
      }
      return null;
    },
    async createIdentity(input: CreateIdentityInput) {
      const row: IdentityRow = {
        id: input.id,
        userId: input.userId,
        provider: input.provider,
        providerUserId: input.providerUserId,
        email: input.email,
        emailVerified: input.emailVerified,
        createdAt: input.now,
        updatedAt: input.now,
      };
      identities.set(identityKey(input.provider, input.providerUserId), row);
      return row;
    },

    async createSession(input: CreateSessionInput) {
      const row: SessionRow = {
        id: input.id,
        userId: input.userId,
        expiresAt: input.expiresAt,
        revokedAt: null,
        createdAt: input.now,
        updatedAt: input.now,
      };
      sessions.set(input.tokenHash, row);
      return row;
    },
    async findSessionByTokenHash(tokenHash) {
      return sessions.get(tokenHash) ?? null;
    },
    async revokeSession(id, now) {
      for (const [key, session] of sessions.entries()) {
        if (session.id === id) {
          sessions.set(key, { ...session, revokedAt: now, updatedAt: now });
        }
      }
    },

    async createOtpChallenge(input: CreateOtpChallengeInput) {
      const row: OtpChallengeRow = {
        id: input.id,
        email: input.email,
        codeHash: input.codeHash,
        expiresAt: input.expiresAt,
        attempts: 0,
        consumedAt: null,
        createdAt: input.now,
      };
      otpChallenges.set(row.id, row);
      return row;
    },
    async findLatestOtpChallenge(email) {
      const candidates = [...otpChallenges.values()]
        .filter(
          (challenge) =>
            challenge.email === email && challenge.consumedAt === null,
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return candidates[0] ?? null;
    },
    async incrementOtpAttempts(id) {
      const challenge = otpChallenges.get(id);
      if (!challenge) {
        return 0;
      }
      const next = { ...challenge, attempts: challenge.attempts + 1 };
      otpChallenges.set(id, next);
      return next.attempts;
    },
    async consumeOtpChallenge(id, now) {
      const challenge = otpChallenges.get(id);
      if (challenge && challenge.consumedAt === null) {
        otpChallenges.set(id, { ...challenge, consumedAt: now });
      }
    },

    async createOAuthState(input: CreateOAuthStateInput) {
      const row: OAuthStateRow = {
        id: input.id,
        provider: input.provider,
        client: input.client,
        redirectUri: input.redirectUri,
        postAuthRedirect: input.postAuthRedirect,
        expiresAt: input.expiresAt,
        consumedAt: null,
        createdAt: input.now,
      };
      oauthStates.set(input.stateHash, row);
    },
    async findOAuthStateByHash(stateHash) {
      return oauthStates.get(stateHash) ?? null;
    },
    async consumeOAuthState(id, now) {
      const entry = [...oauthStates.entries()].find(
        ([, state]) => state.id === id,
      );
      if (!entry) {
        return false;
      }
      const [key, state] = entry;
      if (state.consumedAt !== null) {
        return false;
      }
      if (new Date(state.expiresAt).getTime() <= new Date(now).getTime()) {
        return false;
      }
      oauthStates.set(key, { ...state, consumedAt: now });
      return true;
    },

    async createExchangeCode(input: CreateExchangeCodeInput) {
      const row: ExchangeCodeRow = {
        id: input.id,
        sessionId: input.sessionId,
        userId: input.userId,
        redirectUri: input.redirectUri,
        expiresAt: input.expiresAt,
        consumedAt: null,
        createdAt: input.now,
      };
      exchangeCodes.set(input.codeHash, row);
    },
    async findExchangeCodeByHash(codeHash) {
      return exchangeCodes.get(codeHash) ?? null;
    },
    async consumeExchangeCode(id, now) {
      const entry = [...exchangeCodes.entries()].find(
        ([, code]) => code.id === id,
      );
      if (!entry) {
        return false;
      }
      const [key, code] = entry;
      if (code.consumedAt !== null) {
        return false;
      }
      if (new Date(code.expiresAt).getTime() <= new Date(now).getTime()) {
        return false;
      }
      exchangeCodes.set(key, { ...code, consumedAt: now });
      return true;
    },
  };
}

/** An in-memory rate limit repository. */
export function createMemoryRateLimitRepository(): RateLimitRepository {
  const buckets = new Map<string, { count: number; lastRequestAt: number }>();

  return {
    async consume(bucket, key, limit, windowMs, now) {
      const bucketKey = `${bucket}:${key}`;
      const existing = buckets.get(bucketKey);
      if (!existing || existing.lastRequestAt < now - windowMs) {
        buckets.set(bucketKey, { count: 1, lastRequestAt: now });
        return { allowed: true, remaining: Math.max(0, limit - 1) };
      }
      if (existing.count >= limit) {
        return { allowed: false, remaining: 0 };
      }
      buckets.set(bucketKey, { count: existing.count + 1, lastRequestAt: now });
      return {
        allowed: true,
        remaining: Math.max(0, limit - existing.count - 1),
      };
    },
  };
}

/** An email service that records the delivered codes instead of sending them. */
export function createRecordingEmailService(): EmailService & {
  sent: Array<{ email: string; code: string; expiresInMinutes: number }>;
} {
  const sent: Array<{ email: string; code: string; expiresInMinutes: number }> =
    [];
  return {
    sent,
    async sendOtp(input) {
      sent.push(input);
    },
  };
}

/** A controllable clock. */
export function createClock(start: Date) {
  let current = start;
  return {
    now: () => new Date(current),
    advance(ms: number) {
      current = new Date(current.getTime() + ms);
    },
    set(date: Date) {
      current = date;
    },
  };
}

/**
 * An in-memory onboarding repository.
 *
 * The unique plan index of the database is reproduced here so that the
 * idempotency of the completion flow is tested against the same behaviour.
 */
export function createMemoryOnboardingRepository(): OnboardingRepository & {
  /** The number of times a plan was actually inserted. */
  planCreations: number;
} {
  const profiles = new Map<string, OnboardingProfileRow>();
  const plans = new Map<string, InitialPlanRow>();
  const state = { planCreations: 0 };

  return {
    async findProfile(userId) {
      return profiles.get(userId) ?? null;
    },
    async saveProfile(input) {
      const existing = profiles.get(input.userId);
      const row: OnboardingProfileRow = {
        userId: input.userId,
        status: input.status,
        currentStep: input.currentStep,
        data: input.data,
        dismissed: input.dismissed,
        createdAt: existing?.createdAt ?? input.now,
        updatedAt: input.now,
        completedAt: existing?.completedAt ?? null,
      };
      profiles.set(input.userId, row);
      return row;
    },
    async completeProfile(userId, now) {
      const existing = profiles.get(userId);
      if (!existing) {
        return;
      }
      profiles.set(userId, {
        ...existing,
        status: "COMPLETED",
        completedAt: now,
        updatedAt: now,
      });
    },
    async createInitialPlan(input) {
      const existing = plans.get(input.userId);
      if (existing) {
        // The database refuses a second plan for the same user.
        return existing;
      }
      state.planCreations += 1;
      const row: InitialPlanRow = {
        id: input.id,
        userId: input.userId,
        data: input.data,
        createdAt: input.now,
      };
      plans.set(input.userId, row);
      return row;
    },
    async findInitialPlan(userId) {
      return plans.get(userId) ?? null;
    },
    get planCreations() {
      return state.planCreations;
    },
  };
}

/**
 * An in-memory nutrition repository.
 *
 * The unique indexes of the database are reproduced here so that the
 * idempotency of the scan and the meal plan flows is tested against the same
 * behaviour.
 */
export function createMemoryNutritionRepository(): NutritionRepository {
  const scans = new Map<string, FoodScanRow>();
  const candidates = new Map<string, FoodScanCandidateRow[]>();
  const meals = new Map<string, MealRow>();
  const mealFoods = new Map<string, MealFoodRow[]>();
  const plans = new Map<string, MealPlanRow>();
  const planMeals = new Map<string, MealPlanMealRow[]>();
  const preferences = new Map<string, FoodPreferenceRow>();

  const scanKey = (userId: string, imageHash: string) =>
    `${userId}:${imageHash}`;
  const planKey = (userId: string, requestHash: string) =>
    `${userId}:${requestHash}`;
  const preferenceKey = (userId: string, kind: string, value: string) =>
    `${userId}:${kind}:${value}`;

  return {
    async createScan(input: CreateFoodScanInput) {
      const key = scanKey(input.userId, input.imageHash);
      const existing = scans.get(key);
      if (existing) {
        // The database refuses a second scan for the same image.
        return existing;
      }
      const row: FoodScanRow = {
        id: input.id,
        userId: input.userId,
        imageHash: input.imageHash,
        status: input.status,
        mealType: input.mealType,
        model: input.model,
        confidence: input.confidence,
        estimatedNutrition: input.estimatedNutrition,
        createdAt: input.now,
      };
      scans.set(key, row);
      candidates.set(
        row.id,
        input.candidates.map((candidate, position) => ({
          ...candidate,
          id: `${input.id}-${position}`,
          scanId: input.id,
        })),
      );
      return row;
    },
    async findScanById(userId, scanId) {
      for (const row of scans.values()) {
        if (row.userId === userId && row.id === scanId) {
          return row;
        }
      }
      return null;
    },
    async findScanByImageHash(userId, imageHash) {
      return scans.get(scanKey(userId, imageHash)) ?? null;
    },
    async listScanCandidates(scanId) {
      return candidates.get(scanId) ?? [];
    },
    async markScanConfirmed(userId, scanId) {
      for (const [key, row] of scans.entries()) {
        if (row.id === scanId && row.userId === userId) {
          scans.set(key, { ...row, status: "CONFIRMED" });
        }
      }
    },

    async saveMeal(input: SaveMealInput) {
      const existing = meals.get(input.id);
      const row: MealRow = {
        id: input.id,
        userId: input.userId,
        type: input.type,
        consumedAt: input.consumedAt,
        source: input.source,
        scanId: input.scanId,
        nutrition: input.nutrition,
        createdAt: existing?.createdAt ?? input.now,
        updatedAt: input.now,
      };
      meals.set(input.id, row);
      mealFoods.set(
        input.id,
        input.foods.map((food, position) => ({
          ...food,
          id: `${input.id}-${position}`,
          mealId: input.id,
        })),
      );
      return row;
    },
    async findMealById(userId, mealId) {
      const row = meals.get(mealId);
      if (!row || row.userId !== userId) {
        return null;
      }
      return row;
    },
    async listMealFoods(mealId) {
      return mealFoods.get(mealId) ?? [];
    },
    async listMealsByUser(userId) {
      return [...meals.values()]
        .filter((meal) => meal.userId === userId)
        .sort((a, b) => b.consumedAt.localeCompare(a.consumedAt));
    },
    async deleteMeal(userId, mealId) {
      const row = meals.get(mealId);
      if (!row || row.userId !== userId) {
        return false;
      }
      meals.delete(mealId);
      mealFoods.delete(mealId);
      return true;
    },

    async createMealPlan(input: CreateMealPlanInput) {
      const key = planKey(input.userId, input.requestHash);
      const existing = plans.get(key);
      if (existing) {
        // The database refuses a second plan for the same request.
        return existing;
      }
      const row: MealPlanRow = {
        id: input.id,
        userId: input.userId,
        period: input.period,
        budgetAmount: input.budgetAmount,
        currency: input.currency,
        requestHash: input.requestHash,
        createdAt: input.now,
      };
      plans.set(key, row);
      planMeals.set(
        row.id,
        input.meals.map((meal, position) => ({
          ...meal,
          id: `${input.id}-${position}`,
          planId: input.id,
        })),
      );
      return row;
    },
    async findMealPlanById(userId, planId) {
      for (const row of plans.values()) {
        if (row.userId === userId && row.id === planId) {
          return row;
        }
      }
      return null;
    },
    async findMealPlanByRequestHash(userId, requestHash) {
      return plans.get(planKey(userId, requestHash)) ?? null;
    },
    async listMealPlans(userId) {
      return [...plans.values()]
        .filter((plan) => plan.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async listMealPlanMeals(planId) {
      return planMeals.get(planId) ?? [];
    },
    async replaceMealPlanMeal(input: ReplaceMealPlanMealInput) {
      for (const [planId, meals] of planMeals.entries()) {
        const index = meals.findIndex((meal) => meal.id === input.id);
        if (index === -1) {
          continue;
        }
        const current = meals[index]!;
        meals[index] = {
          ...current,
          curatedMealId: input.curatedMealId,
          name: input.name,
          nameEn: input.nameEn,
          nutrition: input.nutrition,
          priceAmount: input.priceAmount,
          priceSource: input.priceSource,
          priceObservedAt: input.priceObservedAt,
          prepMinutes: input.prepMinutes,
        };
        planMeals.set(planId, meals);
        return;
      }
    },
    async completeMealPlanMeal(input: CompleteMealPlanMealInput) {
      for (const [planId, meals] of planMeals.entries()) {
        const index = meals.findIndex((meal) => meal.id === input.id);
        if (index === -1) {
          continue;
        }
        const current = meals[index]!;
        meals[index] = {
          ...current,
          completed: input.completed,
          completedMealId: input.completedMealId,
        };
        planMeals.set(planId, meals);
        return;
      }
    },

    async createFoodPreference(input: CreateFoodPreferenceInput) {
      const key = preferenceKey(input.userId, input.kind, input.value);
      const existing = preferences.get(key);
      if (existing) {
        return existing;
      }
      const row: FoodPreferenceRow = {
        id: input.id,
        userId: input.userId,
        kind: input.kind,
        value: input.value,
        createdAt: input.now,
      };
      preferences.set(key, row);
      return row;
    },
    async listFoodPreferences(userId) {
      return [...preferences.values()].filter(
        (entry) => entry.userId === userId,
      );
    },
  };
}
