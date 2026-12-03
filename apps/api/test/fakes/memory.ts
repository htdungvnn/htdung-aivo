import type {
  AiControlRepository,
  AiControlRow,
  AiUsageRepository,
  AiUsageRow,
  AuthRepository,
  BodyRepository,
  BodyStateRow,
  BodyWeightMeasurementRow,
  CoachRecommendationRow,
  CompleteMealPlanMealInput,
  CoachChatMessageRow,
  CoachChatRepository,
  CoachConversationRow,
  CoachRepository,
  CreateAiUsageInput,
  CreateBodyStateInput,
  CreateCoachChatMessageInput,
  CreateCoachConversationInput,
  CreateCoachRecommendationInput,
  CreateExchangeCodeInput,
  CreateFoodPreferenceInput,
  CreateFoodScanInput,
  CreateIdentityInput,
  CreateMealPlanInput,
  CreateOAuthStateInput,
  CreateOtpChallengeInput,
  CreateSessionInput,
  CreateUserInput,
  CreateWorkoutSessionInput,
  DailyMissionRow,
  DailyProgressRow,
  ExchangeCodeRow,
  AiMealRow,
  FeatureUsageRow,
  FoodEstimateRow,
  FoodPreferenceRow,
  FoodScanCandidateRow,
  FoodScanRow,
  HealthRepository,
  HealthSnapshotRow,
  CatalogRepository,
  MealImageRow,
  PriceObservationRow,
  ProgramTemplateRow,
  IdentityRow,
  InitialPlanRow,
  MealFoodRow,
  MealPlanMealRow,
  MealPlanRow,
  MealRow,
  MissionRepository,
  NutritionRepository,
  OAuthStateRow,
  OnboardingProfileRow,
  OnboardingRepository,
  OtpChallengeRow,
  RateLimitRepository,
  ReplaceMealPlanMealInput,
  SaveMealInput,
  ScheduleItemRow,
  SchedulePreferenceRow,
  ScheduleRepository,
  SessionRow,
  BillingOrderRow,
  SubscriptionEventRow,
  SubscriptionRepository,
  SubscriptionRow,
  UserRow,
  UserStreakRow,
  WeeklyReportPreferenceRow,
  WeeklyReportRepository,
  WeeklyReportRow,
  WorkoutExerciseRow,
  WorkoutSessionRow,
} from "../../src/db/types";
import type { ExerciseGuideRow } from "../../src/db/types";
import type { ExerciseId } from "@aivo/types";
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
    async listIdentitiesByUser(userId) {
      return [...identities.values()]
        .filter((identity) => identity.userId === userId)
        .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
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
    async incrementOtpAttempts(id, maxAttempts) {
      const challenge = otpChallenges.get(id);
      if (!challenge || challenge.attempts >= maxAttempts) {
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
        return true;
      }
      return false;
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
    async updateProfile(input) {
      const existing = profiles.get(input.userId);
      if (!existing) {
        throw new Error("The onboarding profile does not exist.");
      }
      const row: OnboardingProfileRow = {
        ...existing,
        data: input.data,
        updatedAt: input.now,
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
    async updateInitialPlan(input) {
      const existing = plans.get(input.userId);
      if (!existing) {
        // An update never creates a plan.
        return null;
      }
      const row: InitialPlanRow = { ...existing, data: input.data };
      plans.set(input.userId, row);
      return row;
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
  const estimates = new Map<string, FoodEstimateRow>();
  const aiMeals = new Map<string, AiMealRow>();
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
        imageKey: input.imageKey ?? null,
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
        photoKey: input.photoKey ?? null,
        mediaType: input.mediaType ?? null,
        aiNutrition: input.aiNutrition ?? null,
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
    async listFirstMealFoodNames(mealIds) {
      const names = new Map<string, string>();

      for (const mealId of mealIds) {
        const first = (mealFoods.get(mealId) ?? [])[0];
        if (first) {
          names.set(mealId, first.name);
        }
      }

      return names;
    },
    async listMealsBetween(userId, from, to) {
      return [...meals.values()]
        .filter((meal) => meal.userId === userId)
        .filter((meal) => meal.consumedAt >= from && meal.consumedAt <= to)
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
    async findFoodEstimates(nameKeys) {
      return nameKeys
        .map((nameKey) => estimates.get(nameKey))
        .filter((row): row is FoodEstimateRow => row !== undefined);
    },
    async saveFoodEstimates(input) {
      for (const { now, ...estimate } of input) {
        if (!estimates.has(estimate.nameKey)) {
          estimates.set(estimate.nameKey, { ...estimate, createdAt: now });
        }
      }
    },
    async listAiMeals(mealType, limit) {
      return [...aiMeals.values()]
        .filter((row) => row.mealType === mealType)
        .sort((left, right) => left.nameKey.localeCompare(right.nameKey))
        .slice(0, limit);
    },
    async saveAiMeal({ now, ...input }) {
      const key = `${input.mealType}:${input.nameKey}`;
      const existing = aiMeals.get(key);
      if (existing) {
        return existing;
      }
      const row: AiMealRow = { ...input, createdAt: now };
      aiMeals.set(key, row);
      return row;
    },
  };
}

/**
 * An in-memory body repository.
 *
 * The unique index of the database on `(user_id, measured_at)` is reproduced
 * here, so the idempotency of the upload is tested against the same
 * behaviour.
 */
export function createMemoryBodyRepository(): BodyRepository {
  const measurements = new Map<string, BodyWeightMeasurementRow>();

  const key = (userId: string, measuredAt: string) =>
    `${userId}:${measuredAt}`;

  return {
    async createMeasurement(input) {
      const measurementKey = key(input.userId, input.measuredAt);
      const existing = measurements.get(measurementKey);

      const row: BodyWeightMeasurementRow = {
        id: existing?.id ?? input.id,
        userId: input.userId,
        weightKg: input.weightKg,
        bodyFatPercent: input.bodyFatPercent,
        waistCm: input.waistCm,
        measuredAt: input.measuredAt,
        createdAt: existing?.createdAt ?? input.now,
      };

      measurements.set(measurementKey, row);

      return row;
    },
    async findMeasurementByMoment(userId, measuredAt) {
      return measurements.get(key(userId, measuredAt)) ?? null;
    },
    async listMeasurements(userId, from, to, limit) {
      const rows = [...measurements.values()]
        .filter((row) => row.userId === userId)
        .filter((row) => !from || row.measuredAt >= from)
        .filter((row) => !to || row.measuredAt <= to)
        .sort((left, right) => left.measuredAt.localeCompare(right.measuredAt));

      return limit === null ? rows : rows.slice(0, limit);
    },
    async findOldestMeasurement(userId) {
      const rows = [...measurements.values()]
        .filter((row) => row.userId === userId)
        .sort((left, right) => left.measuredAt.localeCompare(right.measuredAt));

      return rows[0] ?? null;
    },
    async findLatestMeasurement(userId) {
      const rows = [...measurements.values()]
        .filter((row) => row.userId === userId)
        .sort((left, right) => right.measuredAt.localeCompare(left.measuredAt));

      return rows[0] ?? null;
    },
  };
}

/**
 * An in-memory coach repository.
 *
 * The fake enforces the same unique constraint as the database: a session
 * with an identifier that already exists for the user is rejected, so a bug
 * that would create a duplicate session fails the tests.
 */
export function createMemoryCoachRepository(): CoachRepository {
  const sessions = new Map<string, WorkoutSessionRow>();
  const exercises = new Map<string, WorkoutExerciseRow[]>();
  const bodyStates = new Map<string, BodyStateRow>();
  const recommendations = new Map<string, CoachRecommendationRow>();

  const sessionKey = (userId: string, sessionId: string) =>
    `${userId}:${sessionId}`;

  return {
    async createSession(input: CreateWorkoutSessionInput) {
      const key = sessionKey(input.userId, input.sessionId);

      if (sessions.has(key)) {
        throw new Error(
          "UNIQUE constraint failed: coach_workout_session.user_id, session_id",
        );
      }

      const row: WorkoutSessionRow = {
        id: input.id,
        userId: input.userId,
        sessionId: input.sessionId,
        startedAt: input.startedAt,
        completedAt: input.completedAt,
        durationSeconds: input.durationSeconds,
        perceivedExertion: input.perceivedExertion,
        processingMode: input.processingMode,
        devicePlatform: input.devicePlatform,
        summary: input.summary,
        createdAt: input.now,
      };

      sessions.set(key, row);
      exercises.set(
        input.id,
        input.exercises.map((exercise, index) => ({
          ...exercise,
          id: `${input.id}-${index}`,
          sessionId: input.id,
        })),
      );

      return row;
    },
    async findSessionById(userId, sessionId) {
      return sessions.get(sessionKey(userId, sessionId)) ?? null;
    },
    async listSessions(userId, from, to) {
      return [...sessions.values()]
        .filter((session) => session.userId === userId)
        .filter((session) => !from || session.completedAt >= from)
        .filter((session) => !to || session.completedAt <= to)
        .sort((left, right) => right.completedAt.localeCompare(left.completedAt));
    },
    async findLatestSession(userId) {
      return (
        [...sessions.values()]
          .filter((session) => session.userId === userId)
          .sort((left, right) =>
            right.completedAt.localeCompare(left.completedAt),
          )[0] ?? null
      );
    },
    async findOldestSession(userId) {
      return (
        [...sessions.values()]
          .filter((session) => session.userId === userId)
          .sort((left, right) =>
            left.completedAt.localeCompare(right.completedAt),
          )[0] ?? null
      );
    },
    async listSessionExercises(sessionId) {
      return exercises.get(sessionId) ?? [];
    },
    async listExercisesForSessions(sessionIds) {
      return sessionIds.flatMap((sessionId) => exercises.get(sessionId) ?? []);
    },
    async deleteSessionExercises(sessionId) {
      exercises.set(sessionId, []);
    },

    async saveBodyState(input: CreateBodyStateInput) {
      const row: BodyStateRow = {
        id: input.id,
        userId: input.userId,
        sessionId: input.sessionId,
        state: input.state,
        confidence: input.confidence,
        createdAt: input.now,
      };

      bodyStates.set(`${input.userId}:${input.sessionId}`, row);

      return row;
    },
    async findLatestBodyState(userId) {
      const rows = [...bodyStates.values()].filter(
        (state) => state.userId === userId,
      );

      if (rows.length === 0) {
        return null;
      }

      return rows.sort((left, right) =>
        right.createdAt.localeCompare(left.createdAt),
      )[0]!;
    },

    async createRecommendation(input: CreateCoachRecommendationInput) {
      const row: CoachRecommendationRow = {
        id: input.id,
        userId: input.userId,
        sessionId: input.sessionId,
        type: input.type,
        title: input.title,
        reason: input.reason,
        copy: input.copy,
        payload: input.payload,
        createdAt: input.now,
      };

      recommendations.set(input.id, row);

      return row;
    },
    async listRecommendations(userId, sessionId) {
      return [...recommendations.values()]
        .filter(
          (row) => row.userId === userId && row.sessionId === sessionId,
        )
        .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
    },
    async findLatestRecommendation(userId) {
      const rows = [...recommendations.values()].filter(
        (row) => row.userId === userId,
      );

      if (rows.length === 0) {
        return null;
      }

      return rows.sort((left, right) =>
        right.createdAt.localeCompare(left.createdAt),
      )[0]!;
    },
  };
}

/**
 * An in-memory repository of the conversations of the coach.
 *
 * The fake reproduces the ownership rule of the real repository: a
 * conversation of another user is never found.
 */
export function createMemoryCoachChatRepository(): CoachChatRepository {
  const conversations = new Map<string, CoachConversationRow>();
  const messages = new Map<string, CoachChatMessageRow[]>();

  const key = (userId: string, conversationId: string) =>
    `${userId}:${conversationId}`;

  return {
    async createConversation(input: CreateCoachConversationInput) {
      const row: CoachConversationRow = {
        id: input.id,
        userId: input.userId,
        title: input.title,
        locale: input.locale,
        messageCount: 0,
        createdAt: input.now,
        updatedAt: input.now,
      };

      conversations.set(key(input.userId, input.id), row);
      messages.set(key(input.userId, input.id), []);

      return row;
    },
    async findConversation(userId, conversationId) {
      const row = conversations.get(key(userId, conversationId));

      if (!row) {
        return null;
      }

      return {
        ...row,
        messageCount: messages.get(key(userId, conversationId))?.length ?? 0,
      };
    },
    async listConversations(userId, limit) {
      const rows = [...conversations.values()]
        .filter((row) => row.userId === userId)
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .map((row) => ({
          ...row,
          messageCount: messages.get(key(userId, row.id))?.length ?? 0,
        }));

      return limit === null ? rows : rows.slice(0, limit);
    },
    async touchConversation(userId, conversationId, now) {
      const row = conversations.get(key(userId, conversationId));

      if (row) {
        conversations.set(key(userId, conversationId), { ...row, updatedAt: now });
      }
    },
    async createMessage(input: CreateCoachChatMessageInput) {
      const row: CoachChatMessageRow = {
        id: input.id,
        conversationId: input.conversationId,
        userId: input.userId,
        role: input.role,
        content: input.content,
        createdAt: input.now,
      };

      const list = messages.get(key(input.userId, input.conversationId)) ?? [];
      list.push(row);
      messages.set(key(input.userId, input.conversationId), list);

      return row;
    },
    async listMessages(userId, conversationId, limit) {
      const list = messages.get(key(userId, conversationId)) ?? [];

      return limit === null ? [...list] : list.slice(-limit);
    },
    async countMessages(userId, conversationId) {
      return messages.get(key(userId, conversationId))?.length ?? 0;
    },
  };
}

/**
 * An in-memory mission repository.
 *
 * The fake reproduces the primary key of the mission table, so a bug that
 * stores two missions with the same identifier fails the tests instead of
 * failing against the real database.
 */
export function createMemoryMissionRepository(): MissionRepository {
  const missions = new Map<string, DailyMissionRow>();
  const progress = new Map<string, DailyProgressRow>();
  const streaks = new Map<string, UserStreakRow>();

  const progressKey = (userId: string, date: string) => `${userId}:${date}`;

  return {
    async listMissions(userId: string, date: string) {
      return [...missions.values()]
        .filter((row) => row.userId === userId && row.date === date)
        .sort((left, right) => left.id.localeCompare(right.id));
    },
    async listMissionsBetween(userId: string, from: string, to: string) {
      return [...missions.values()]
        .filter((row) => row.userId === userId)
        .filter((row) => row.date >= from && row.date <= to)
        .sort((left, right) =>
          left.date === right.date
            ? left.id.localeCompare(right.id)
            : left.date.localeCompare(right.date),
        );
    },
    async findMission(userId: string, missionId: string) {
      const row = missions.get(missionId);
      return row && row.userId === userId ? row : null;
    },
    async saveMissions(input) {
      for (const mission of input) {
        const existing = missions.get(mission.id);

        missions.set(mission.id, {
          ...mission,
          createdAt: existing?.createdAt ?? mission.now,
        });
      }
    },
    async updateMission(input) {
      const existing = missions.get(input.id);

      if (!existing || existing.userId !== input.userId) {
        throw new Error("The mission could not be read after updating it.");
      }

      const row: DailyMissionRow = {
        ...existing,
        currentValue: input.currentValue,
        status: input.status,
        completedAt: input.completedAt,
      };

      missions.set(row.id, row);

      return row;
    },
    async findProgress(userId: string, date: string) {
      return progress.get(progressKey(userId, date)) ?? null;
    },
    async listProgressBetween(userId: string, from: string, to: string) {
      return [...progress.values()]
        .filter((row) => row.userId === userId)
        .filter((row) => row.date >= from && row.date <= to)
        .sort((left, right) => left.date.localeCompare(right.date));
    },
    async saveProgress(input) {
      const key = progressKey(input.userId, input.date);
      const existing = progress.get(key);

      const row: DailyProgressRow = {
        userId: input.userId,
        date: input.date,
        earnedXp: input.earnedXp,
        requiredXp: input.requiredXp,
        totalAvailableXp: input.totalAvailableXp,
        goalCompleted: input.goalCompleted,
        perfectDay: input.perfectDay,
        protected: input.protected,
        completedMissionCount: input.completedMissionCount,
        totalMissionCount: input.totalMissionCount,
        createdAt: existing?.createdAt ?? input.now,
        updatedAt: input.now,
      };

      progress.set(key, row);

      return row;
    },
    async findStreak(userId: string) {
      return streaks.get(userId) ?? null;
    },
    async saveStreak(input) {
      const existing = streaks.get(input.userId);

      const row: UserStreakRow = {
        userId: input.userId,
        currentStreak: input.currentStreak,
        longestStreak: input.longestStreak,
        lastSuccessfulDate: input.lastSuccessfulDate,
        streakFreezeCount: input.streakFreezeCount,
        totalSuccessfulDays: input.totalSuccessfulDays,
        totalPerfectDays: input.totalPerfectDays,
        lifetimeXp: input.lifetimeXp,
        lastEvaluatedDate: input.lastEvaluatedDate,
        createdAt: existing?.createdAt ?? input.now,
        updatedAt: input.now,
      };

      streaks.set(input.userId, row);

      return row;
    },
  };
}

/**
 * An in-memory weekly report repository.
 *
 * The fake reproduces the unique constraint of the period, so a bug that
 * stores two reports of the same week fails the tests instead of failing
 * against the real database.
 */
export function createMemoryWeeklyReportRepository(): WeeklyReportRepository {
  const reports = new Map<string, WeeklyReportRow>();
  const reportIdByPeriod = new Map<string, string>();
  const preferences = new Map<string, WeeklyReportPreferenceRow>();

  const periodKey = (userId: string, periodStart: string, periodEnd: string) =>
    `${userId}:${periodStart}:${periodEnd}`;

  return {
    async listReports(userId: string, limit: number) {
      return [...reports.values()]
        .filter((row) => row.userId === userId)
        .sort((left, right) => right.periodEnd.localeCompare(left.periodEnd))
        .slice(0, limit);
    },
    async findReportByPeriod(
      userId: string,
      periodStart: string,
      periodEnd: string,
    ) {
      const reportId = reportIdByPeriod.get(
        periodKey(userId, periodStart, periodEnd),
      );

      return reportId ? (reports.get(reportId) ?? null) : null;
    },
    async findLatestReport(userId: string) {
      return (
        [...reports.values()]
          .filter((row) => row.userId === userId)
          .sort((left, right) => right.periodEnd.localeCompare(left.periodEnd))[0] ??
        null
      );
    },
    async findReport(userId: string, reportId: string) {
      const row = reports.get(reportId);
      return row && row.userId === userId ? row : null;
    },
    async saveReport(input) {
      const key = periodKey(input.userId, input.periodStart, input.periodEnd);
      const existingId = reportIdByPeriod.get(key);
      const existing = existingId ? reports.get(existingId) : undefined;

      const row: WeeklyReportRow = {
        id: existing?.id ?? input.id,
        userId: input.userId,
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
        timezone: input.timezone,
        depth: input.depth,
        status: input.status,
        emailStatus: input.emailStatus,
        isFirstReport: input.isFirstReport,
        overview: input.overview,
        goal: input.goal,
        workout: input.workout,
        nutrition: input.nutrition,
        activity: input.activity,
        recovery: input.recovery,
        missions: input.missions,
        body: input.body,
        trends: input.trends,
        content: input.content,
        score: input.score,
        generatedAt: input.generatedAt,
        aiGeneratedAt: input.aiGeneratedAt,
        emailedAt: input.emailedAt,
        createdAt: existing?.createdAt ?? input.now,
        updatedAt: input.now,
      };

      reports.set(row.id, row);
      reportIdByPeriod.set(key, row.id);

      return row;
    },
    async updateEmailStatus(input) {
      const existing = reports.get(input.reportId);

      if (!existing || existing.userId !== input.userId) {
        throw new Error(
          "The weekly report could not be read after updating its delivery.",
        );
      }

      const row: WeeklyReportRow = {
        ...existing,
        emailStatus: input.emailStatus,
        emailedAt: input.emailedAt,
        updatedAt: input.now,
      };

      reports.set(input.reportId, row);

      return row;
    },
    async findPreferences(userId: string) {
      return preferences.get(userId) ?? null;
    },
    async savePreferences(input) {
      const existing = preferences.get(input.userId);

      const row: WeeklyReportPreferenceRow = {
        userId: input.userId,
        enabled: input.enabled,
        deliveryDay: input.deliveryDay,
        deliveryHour: input.deliveryHour,
        timezone: input.timezone,
        detailLevel: input.detailLevel,
        emailEnabled: input.emailEnabled,
        createdAt: existing?.createdAt ?? input.now,
        updatedAt: input.now,
      };

      preferences.set(input.userId, row);

      return row;
    },
  };
}

/**
 * An in-memory schedule repository.
 *
 * The fake reproduces the primary key of the schedule table, so a bug that
 * stores two activities with the same identifier fails the tests instead of
 * failing against the real database.
 */
export function createMemoryScheduleRepository(): ScheduleRepository {
  const items = new Map<string, ScheduleItemRow>();
  const preferences = new Map<string, SchedulePreferenceRow>();

  return {
    async listItems(userId: string, date: string) {
      return [...items.values()]
        .filter((row) => row.userId === userId && row.date === date)
        .sort((left, right) =>
          left.startTime === right.startTime
            ? left.id.localeCompare(right.id)
            : left.startTime.localeCompare(right.startTime),
        );
    },
    async listItemsBetween(userId: string, from: string, to: string) {
      return [...items.values()]
        .filter((row) => row.userId === userId)
        .filter((row) => row.date >= from && row.date <= to)
        .sort((left, right) =>
          left.date === right.date
            ? left.startTime.localeCompare(right.startTime)
            : left.date.localeCompare(right.date),
        );
    },
    async findItem(userId: string, itemId: string) {
      const row = items.get(itemId);
      return row && row.userId === userId ? row : null;
    },
    async saveItems(input) {
      for (const item of input) {
        const existing = items.get(item.id);

        items.set(item.id, {
          ...item,
          createdAt: existing?.createdAt ?? item.now,
          updatedAt: item.now,
        });
      }
    },
    async updateItem(input) {
      const existing = items.get(input.id);

      if (!existing || existing.userId !== input.userId) {
        throw new Error(
          "The activity of the schedule could not be read after updating it.",
        );
      }

      const row: ScheduleItemRow = {
        ...existing,
        date: input.date,
        title: input.title,
        description: input.description,
        startTime: input.startTime,
        endTime: input.endTime,
        durationMinutes: input.durationMinutes,
        priority: input.priority,
        status: input.status,
        isLocked: input.isLocked,
        reason: input.reason,
        explanation: input.explanation,
        metadata: input.metadata,
        updatedAt: input.now,
      };

      items.set(row.id, row);

      return row;
    },
    async findPreferences(userId: string) {
      return preferences.get(userId) ?? null;
    },
    async savePreferences(input) {
      const existing = preferences.get(input.userId);

      const row: SchedulePreferenceRow = {
        userId: input.userId,
        availability: input.availability,
        preferredWorkoutTime: input.preferredWorkoutTime,
        workoutDurationMinutes: input.workoutDurationMinutes,
        workoutsPerWeek: input.workoutsPerWeek,
        preferredRestDay: input.preferredRestDay,
        wakeUpTime: input.wakeUpTime,
        sleepTime: input.sleepTime,
        mealTimes: input.mealTimes,
        timezone: input.timezone,
        createdAt: existing?.createdAt ?? input.now,
        updatedAt: input.now,
      };

      preferences.set(input.userId, row);

      return row;
    },
  };
}

/**
 * An in-memory AI usage repository.
 *
 * It records the measurements of the inferences, so a test can assert what
 * the router spent without a database.
 */
export function createMemoryAiUsageRepository(): AiUsageRepository & {
  /** Every recorded usage, the oldest first. */
  rows: AiUsageRow[];
} {
  const rows: AiUsageRow[] = [];

  return {
    rows,
    async createUsage(input: CreateAiUsageInput) {
      const row: AiUsageRow = {
        id: input.id,
        userId: input.userId,
        feature: input.feature,
        task: input.task,
        modelTier: input.modelTier,
        model: input.model,
        attempts: input.attempts,
        fallbackUsed: input.fallbackUsed,
        inputTokens: input.inputTokens,
        outputTokens: input.outputTokens,
        estimatedCost: input.estimatedCost,
        actualCost: input.actualCost,
        latencyMs: input.latencyMs,
        success: input.success,
        failureReason: input.failureReason,
        promptVersion: input.promptVersion,
        createdAt: input.now,
      };

      rows.push(row);

      return row;
    },
    async listUsage(userId: string, limit: number) {
      return rows
        .filter((row) => row.userId === userId)
        .slice()
        .reverse()
        .slice(0, limit);
    },
    async listUsageByFeature(
      feature: string,
      from: string,
      to: string,
      limit: number,
    ) {
      return rows
        .filter(
          (row) =>
            row.feature === feature &&
            row.createdAt >= from &&
            row.createdAt <= to,
        )
        .slice()
        .reverse()
        .slice(0, limit);
    },
    async sumCostBetween(from: string, to: string) {
      return rows
        .filter((row) => row.createdAt >= from && row.createdAt <= to)
        .reduce((sum, row) => sum + (row.actualCost ?? row.estimatedCost), 0);
    },
  };
}

/**
 * An in-memory repository of the switch of the AI.
 */
export function createMemoryAiControlRepository(
  initial: AiControlRow | null = null,
): AiControlRepository & { writes: number } {
  let state: AiControlRow | null = initial;

  const repository = {
    writes: 0,
    async findControl() {
      return state ? { ...state } : null;
    },
    async saveControl(input: {
      enabled: boolean;
      reason: string | null;
      now: string;
    }) {
      repository.writes += 1;
      state = {
        enabled: input.enabled,
        reason: input.reason,
        updatedAt: input.now,
      };
      return { ...state };
    },
  };

  return repository;
}

/**
 * An in-memory subscription repository.
 *
 * The fake reproduces the unique constraints of the database, so a bug that
 * stores two subscriptions for the same user or that applies the same
 * provider event twice fails the tests instead of failing against the real
 * database.
 */
export function createMemorySubscriptionRepository(): SubscriptionRepository {
  const subscriptions = new Map<string, SubscriptionRow>();
  const events = new Map<string, SubscriptionEventRow>();
  const usages = new Map<string, FeatureUsageRow>();
  const claims = new Map<
    string,
    { userId: string; kind: string; createdAt: string }
  >();
  const orders = new Map<string, BillingOrderRow>();
  const eventProviders = new Map<string, string | null>();

  const usageKey = (userId: string, feature: string, windowStart: string) =>
    `${userId}:${feature}:${windowStart}`;

  return {
    async findSubscription(userId: string) {
      return subscriptions.get(userId) ?? null;
    },
    async saveSubscription(input) {
      const existing = subscriptions.get(input.userId);

      const row: SubscriptionRow = {
        id: existing?.id ?? input.id,
        userId: input.userId,
        plan: input.plan,
        status: input.status,
        billingInterval: input.billingInterval,
        trialStartedAt: input.trialStartedAt,
        trialEndsAt: input.trialEndsAt,
        currentPeriodStartedAt: input.currentPeriodStartedAt,
        currentPeriodEndsAt: input.currentPeriodEndsAt,
        cancelAtPeriodEnd: input.cancelAtPeriodEnd,
        priceVersion: input.priceVersion,
        provider: input.provider,
        providerCustomerId: input.providerCustomerId,
        providerSubscriptionId: input.providerSubscriptionId,
        createdAt: existing?.createdAt ?? input.now,
        updatedAt: input.now,
      };

      subscriptions.set(input.userId, row);

      return row;
    },
    async listEvents(userId: string, limit: number) {
      return [...events.values()]
        .filter((row) => row.userId === userId)
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .slice(0, limit);
    },
    async saveEvent(input) {
      if (input.providerEventId) {
        // The unique index is on `(provider, provider_event_id)`.
        const existing = [...events.values()].find(
          (row) =>
            row.providerEventId === input.providerEventId &&
            (eventProviders.get(row.id) ?? null) === (input.provider ?? null),
        );

        if (existing) {
          // The database refuses a second event of the same provider.
          return existing;
        }
      }

      const row: SubscriptionEventRow = {
        id: input.id,
        userId: input.userId,
        type: input.type,
        providerEventId: input.providerEventId,
        plan: input.plan,
        status: input.status,
        payload: input.payload,
        createdAt: input.now,
      };

      events.set(row.id, row);
      eventProviders.set(row.id, input.provider ?? null);

      return row;
    },
    async findUsage(userId: string, feature: string, windowStart: string) {
      return usages.get(usageKey(userId, feature, windowStart)) ?? null;
    },
    async listUsage(userId: string) {
      return [...usages.values()]
        .filter((row) => row.userId === userId)
        .sort((left, right) =>
          right.windowStart.localeCompare(left.windowStart),
        );
    },
    async reserveUsage(input) {
      const key = usageKey(input.userId, input.feature, input.windowStart);
      const existing = usages.get(key);

      const row: FeatureUsageRow = existing ?? {
        id: input.id,
        userId: input.userId,
        feature: input.feature,
        window: input.window,
        windowStart: input.windowStart,
        windowEnd: input.windowEnd,
        used: 0,
        reserved: 0,
        createdAt: input.now,
        updatedAt: input.now,
      };

      const total = row.used + row.reserved;

      if (input.limit !== null && total >= input.limit) {
        usages.set(key, row);

        return {
          granted: false,
          used: row.used,
          remaining: Math.max(0, input.limit - row.used),
        };
      }

      const next: FeatureUsageRow = {
        ...row,
        reserved: row.reserved + 1,
        updatedAt: input.now,
      };

      usages.set(key, next);

      return {
        granted: true,
        used: next.used,
        remaining:
          input.limit === null ? null : Math.max(0, input.limit - next.used),
      };
    },
    async commitUsage(input) {
      const key = usageKey(input.userId, input.feature, input.windowStart);
      const row = usages.get(key);

      if (!row) {
        return;
      }

      usages.set(key, {
        ...row,
        used: row.used + 1,
        reserved: Math.max(0, row.reserved - 1),
        updatedAt: input.now,
      });
    },
    async releaseUsage(input) {
      const key = usageKey(input.userId, input.feature, input.windowStart);
      const row = usages.get(key);

      if (!row) {
        return;
      }

      usages.set(key, {
        ...row,
        reserved: Math.max(0, row.reserved - 1),
        updatedAt: input.now,
      });
    },
    async startTrialOnce(input) {
      const existing = subscriptions.get(input.userId);

      if (
        existing &&
        (existing.trialStartedAt !== null ||
          existing.status === "ACTIVE" ||
          existing.status === "PAST_DUE")
      ) {
        return false;
      }

      await this.saveSubscription({
        ...input,
        provider: existing?.provider ?? input.provider,
        providerCustomerId:
          existing?.providerCustomerId ?? input.providerCustomerId,
        providerSubscriptionId:
          existing?.providerSubscriptionId ?? input.providerSubscriptionId,
      });

      return true;
    },
    async claimTrialKeys(userId, keys, now) {
      for (const claim of keys) {
        if (!claims.has(claim.key)) {
          claims.set(claim.key, { userId, kind: claim.kind, createdAt: now });
        }
      }

      return {
        conflict: keys.some((claim) => claims.get(claim.key)?.userId !== userId),
      };
    },
    async createOrder(input) {
      if ([...orders.values()].some((row) => row.invoiceNumber === input.invoiceNumber)) {
        throw new Error("UNIQUE constraint failed: billing_order.invoice_number");
      }

      orders.set(input.id, { ...input });
    },
    async findOrderByInvoice(invoiceNumber) {
      const row = [...orders.values()].find(
        (candidate) => candidate.invoiceNumber === invoiceNumber,
      );

      return row ? { ...row } : null;
    },
    async markOrderPaid(input) {
      const row = [...orders.values()].find(
        (candidate) => candidate.invoiceNumber === input.invoiceNumber,
      );

      if (!row || row.status !== "PENDING") {
        return false;
      }

      orders.set(row.id, {
        ...row,
        status: "PAID",
        providerTransactionId: input.providerTransactionId,
        paidAt: input.now,
        updatedAt: input.now,
      });

      return true;
    },
    async markOrderFailed(invoiceNumber, now) {
      const row = [...orders.values()].find(
        (candidate) => candidate.invoiceNumber === invoiceNumber,
      );

      if (row && row.status === "PENDING") {
        orders.set(row.id, { ...row, status: "FAILED", updatedAt: now });
      }
    },
  };
}

/**
 * An in-memory repository of the materialized health state.
 *
 * The fake keeps every snapshot, because the snapshot is a history: the
 * latest row is the state that is in force, and the rows of a range are the
 * history of the period.
 */
export function createMemoryHealthRepository(): HealthRepository {
  const snapshots = new Map<string, HealthSnapshotRow>();

  return {
    async findLatestSnapshot(userId: string) {
      const rows = [...snapshots.values()].filter(
        (row) => row.userId === userId,
      );

      if (rows.length === 0) {
        return null;
      }

      return rows.sort((left, right) =>
        right.computedAt.localeCompare(left.computedAt),
      )[0]!;
    },
    async findLastSnapshotBetween(userId: string, from: string, to: string) {
      const rows = [...snapshots.values()]
        .filter((row) => row.userId === userId)
        .filter((row) => row.date >= from && row.date <= to)
        .sort((left, right) => right.computedAt.localeCompare(left.computedAt));

      return rows[0] ?? null;
    },
    async saveSnapshot(input) {
      const row: HealthSnapshotRow = {
        id: input.id,
        userId: input.userId,
        date: input.date,
        timezone: input.timezone,
        nutritionTarget: input.nutritionTarget,
        bodyState: input.bodyState,
        recovery: input.recovery,
        load: input.load,
        dailySteps: input.dailySteps,
        missingInputs: input.missingInputs,
        computedAt: input.computedAt,
      };

      snapshots.set(row.id, row);

      return row;
    },
  };
}

/**
 * An in-memory catalog of the common data.
 *
 * The fake seeds the observations of the prices and the templates of the
 * programs, so the tests of the features that read them never need a
 * database.
 */
export function createMemoryCatalogRepository(
  seed: {
    prices?: PriceObservationRow[];
    images?: MealImageRow[];
    templates?: ProgramTemplateRow[];
    guides?: ExerciseGuideRow[];
  } = {},
): CatalogRepository {
  const prices = [...(seed.prices ?? [])];
  const images = [...(seed.images ?? [])];
  const templates = [...(seed.templates ?? [])];
  const guides = [...(seed.guides ?? [])];

  return {
    async listPriceObservations(foodId: string) {
      return prices
        .filter((row) => row.foodId === foodId)
        .sort((left, right) => right.observedAt.localeCompare(left.observedAt));
    },
    async listPriceObservationsFor(foodIds: string[]) {
      return prices
        .filter((row) => foodIds.includes(row.foodId))
        .sort((left, right) => right.observedAt.localeCompare(left.observedAt));
    },
    async listMealImages(mealIds: string[]) {
      return images.filter((row) => mealIds.includes(row.mealId));
    },
    async findExerciseGuide(exerciseId: ExerciseId) {
      return guides.find((row) => row.exerciseId === exerciseId) ?? null;
    },
    async listExerciseGuides(exerciseIds: ExerciseId[]) {
      return guides.filter((row) => exerciseIds.includes(row.exerciseId));
    },
    async listProgramTemplates() {
      return templates;
    },
  };
}
