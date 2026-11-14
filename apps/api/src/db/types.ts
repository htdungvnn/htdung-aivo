import type {
  AuthProvider,
  BodyState,
  CoachRecommendation,
  ConfidenceLevel,
  Currency,
  ExerciseId,
  InitialPlan,
  MealSource,
  MealType,
  NutritionSource,
  NutritionSummary,
  OnboardingProfile,
  OnboardingStatus,
  PortionUnit,
  PriceSource,
  ScanStatus,
  WorkoutSessionSummary,
} from "@aivo/types";

/** A user record as stored in D1. */
export type UserRow = {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

/** An identity record as stored in D1. */
export type IdentityRow = {
  id: string;
  userId: string;
  provider: AuthProvider;
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
};

/** A session record as stored in D1. The raw token is never stored. */
export type SessionRow = {
  id: string;
  userId: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** An OTP challenge record as stored in D1. */
export type OtpChallengeRow = {
  id: string;
  email: string;
  codeHash: string;
  expiresAt: string;
  attempts: number;
  consumedAt: string | null;
  createdAt: string;
};

/** A one-time OAuth state record as stored in D1. */
export type OAuthStateRow = {
  id: string;
  provider: AuthProvider;
  client: string;
  redirectUri: string;
  postAuthRedirect: string;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
};

/** A one-time exchange code record as stored in D1. */
export type ExchangeCodeRow = {
  id: string;
  sessionId: string;
  userId: string;
  redirectUri: string;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
};

/** Data that must be provided when creating a user. */
export type CreateUserInput = {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  now: string;
};

/** Data that must be provided when creating an identity. */
export type CreateIdentityInput = {
  id: string;
  userId: string;
  provider: AuthProvider;
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  now: string;
};

/** Data that must be provided when creating a session. */
export type CreateSessionInput = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  now: string;
};

/** Data that must be provided when creating an OTP challenge. */
export type CreateOtpChallengeInput = {
  id: string;
  email: string;
  codeHash: string;
  expiresAt: string;
  now: string;
};

/** Data that must be provided when creating an OAuth state. */
export type CreateOAuthStateInput = {
  id: string;
  stateHash: string;
  provider: AuthProvider;
  client: string;
  redirectUri: string;
  postAuthRedirect: string;
  expiresAt: string;
  now: string;
};

/** Data that must be provided when creating an exchange code. */
export type CreateExchangeCodeInput = {
  id: string;
  codeHash: string;
  sessionId: string;
  userId: string;
  redirectUri: string;
  expiresAt: string;
  now: string;
};

/**
 * The persistence contract for the authentication domain.
 *
 * The API never talks to D1 directly; it always goes through this interface so
 * that the domain can be tested without a database.
 */
export interface AuthRepository {
  findUserById(id: string): Promise<UserRow | null>;
  findUserByEmail(email: string): Promise<UserRow | null>;
  createUser(input: CreateUserInput): Promise<UserRow>;

  findIdentity(
    provider: AuthProvider,
    providerUserId: string,
  ): Promise<IdentityRow | null>;
  findIdentityByUserAndProvider(
    userId: string,
    provider: AuthProvider,
  ): Promise<IdentityRow | null>;
  createIdentity(input: CreateIdentityInput): Promise<IdentityRow>;

  createSession(input: CreateSessionInput): Promise<SessionRow>;
  findSessionByTokenHash(tokenHash: string): Promise<SessionRow | null>;
  revokeSession(id: string, now: string): Promise<void>;

  createOtpChallenge(input: CreateOtpChallengeInput): Promise<OtpChallengeRow>;
  /**
   * Find the most recent challenge for an email that has not been consumed.
   *
   * Expired challenges are returned so that the service can distinguish an
   * expired code from an invalid one.
   */
  findLatestOtpChallenge(email: string): Promise<OtpChallengeRow | null>;
  incrementOtpAttempts(id: string): Promise<number>;
  consumeOtpChallenge(id: string, now: string): Promise<void>;

  createOAuthState(input: CreateOAuthStateInput): Promise<void>;
  findOAuthStateByHash(stateHash: string): Promise<OAuthStateRow | null>;
  consumeOAuthState(id: string, now: string): Promise<boolean>;

  createExchangeCode(input: CreateExchangeCodeInput): Promise<void>;
  findExchangeCodeByHash(codeHash: string): Promise<ExchangeCodeRow | null>;
  consumeExchangeCode(id: string, now: string): Promise<boolean>;
}

/** The persistence contract for rate limiting. */
export interface RateLimitRepository {
  /**
   * Consume one unit from a bucket.
   *
   * @returns `allowed` is false when the bucket limit has been exceeded.
   */
  consume(
    bucket: string,
    key: string,
    limit: number,
    windowMs: number,
    now: number,
  ): Promise<{ allowed: boolean; remaining: number }>;
}

/** The onboarding profile of a user as stored in D1. */
export type OnboardingProfileRow = {
  userId: string;
  status: OnboardingStatus;
  currentStep: string;
  data: OnboardingProfile;
  dismissed: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

/** The initial plan of a user as stored in D1. */
export type InitialPlanRow = {
  id: string;
  userId: string;
  data: InitialPlan;
  createdAt: string;
};

/** The data required to save an onboarding draft. */
export type SaveOnboardingProfileInput = {
  userId: string;
  status: OnboardingStatus;
  currentStep: string;
  data: OnboardingProfile;
  dismissed: boolean;
  now: string;
};

/** The data required to store the initial plan. */
export type CreateInitialPlanInput = {
  id: string;
  userId: string;
  data: InitialPlan;
  now: string;
};

/**
 * The persistence contract for the onboarding domain.
 *
 * The API never talks to D1 directly; it always goes through this interface so
 * that the domain can be tested without a database.
 */
export interface OnboardingRepository {
  findProfile(userId: string): Promise<OnboardingProfileRow | null>;
  saveProfile(input: SaveOnboardingProfileInput): Promise<OnboardingProfileRow>;
  completeProfile(userId: string, now: string): Promise<void>;
  createInitialPlan(input: CreateInitialPlanInput): Promise<InitialPlanRow>;
  findInitialPlan(userId: string): Promise<InitialPlanRow | null>;
}

/** A food scan as stored in D1. */
export type FoodScanRow = {
  id: string;
  userId: string;
  imageHash: string;
  status: ScanStatus;
  mealType: MealType;
  model: string;
  confidence: ConfidenceLevel;
  estimatedNutrition: NutritionSummary;
  createdAt: string;
};

/** A food the AI identified in a scan, as stored in D1. */
export type FoodScanCandidateRow = {
  id: string;
  scanId: string;
  /** The id of the curated food the candidate resolved to. */
  foodId: string | null;
  name: string;
  localName: string | null;
  amountValue: number;
  amountUnit: PortionUnit;
  grams: number;
  rawConfidence: number;
  confidence: ConfidenceLevel;
  nutrition: NutritionSummary;
  nutritionSource: NutritionSource;
  position: number;
};

/** A logged meal as stored in D1. */
export type MealRow = {
  id: string;
  userId: string;
  type: MealType;
  consumedAt: string;
  source: MealSource;
  scanId: string | null;
  nutrition: NutritionSummary;
  createdAt: string;
  updatedAt: string;
};

/** A food of a logged meal, as stored in D1. */
export type MealFoodRow = {
  id: string;
  mealId: string;
  name: string;
  nameEn: string | null;
  amountValue: number;
  amountUnit: PortionUnit;
  grams: number;
  nutrition: NutritionSummary;
  nutritionSource: NutritionSource;
  confidence: ConfidenceLevel | null;
  position: number;
};

/** A meal plan as stored in D1. */
export type MealPlanRow = {
  id: string;
  userId: string;
  period: "DAY" | "WEEK";
  budgetAmount: number | null;
  currency: Currency;
  requestHash: string;
  createdAt: string;
};

/** A planned meal as stored in D1. */
export type MealPlanMealRow = {
  id: string;
  planId: string;
  dayIndex: number;
  mealType: MealType;
  curatedMealId: string;
  name: string;
  nameEn: string | null;
  nutrition: NutritionSummary;
  priceAmount: number | null;
  priceSource: PriceSource | null;
  priceObservedAt: string | null;
  prepMinutes: number;
  completed: boolean;
  completedMealId: string | null;
  position: number;
};

/** An explicit food preference as stored in D1. */
export type FoodPreferenceRow = {
  id: string;
  userId: string;
  kind: "LIKE" | "DISLIKE" | "AVOID" | "NOTE";
  value: string;
  createdAt: string;
};

/** The data required to store a scan. */
export type CreateFoodScanInput = {
  id: string;
  userId: string;
  imageHash: string;
  status: ScanStatus;
  mealType: MealType;
  model: string;
  confidence: ConfidenceLevel;
  estimatedNutrition: NutritionSummary;
  candidates: Omit<FoodScanCandidateRow, "id" | "scanId">[];
  now: string;
};

/** The data required to store a meal. */
export type SaveMealInput = {
  id: string;
  userId: string;
  type: MealType;
  consumedAt: string;
  source: MealSource;
  scanId: string | null;
  nutrition: NutritionSummary;
  foods: Omit<MealFoodRow, "id" | "mealId">[];
  now: string;
};

/** The data required to store a meal plan. */
export type CreateMealPlanInput = {
  id: string;
  userId: string;
  period: "DAY" | "WEEK";
  budgetAmount: number | null;
  currency: Currency;
  requestHash: string;
  meals: Omit<MealPlanMealRow, "id" | "planId">[];
  now: string;
};

/** The data required to replace a planned meal. */
export type ReplaceMealPlanMealInput = {
  id: string;
  curatedMealId: string;
  name: string;
  nameEn: string | null;
  nutrition: NutritionSummary;
  priceAmount: number | null;
  priceSource: PriceSource | null;
  priceObservedAt: string | null;
  prepMinutes: number;
};

/** The data required to complete a planned meal. */
export type CompleteMealPlanMealInput = {
  id: string;
  completed: boolean;
  completedMealId: string | null;
};

/** The data required to store a food preference. */
export type CreateFoodPreferenceInput = {
  id: string;
  userId: string;
  kind: "LIKE" | "DISLIKE" | "AVOID" | "NOTE";
  value: string;
  now: string;
};

/**
 * The persistence contract for the nutrition domain.
 *
 * The API never talks to D1 directly; it always goes through this interface so
 * that the domain can be tested without a database.
 */
export interface NutritionRepository {
  createScan(input: CreateFoodScanInput): Promise<FoodScanRow>;
  findScanById(userId: string, scanId: string): Promise<FoodScanRow | null>;
  /** Find the scan of a user for an image hash, if there is one. */
  findScanByImageHash(
    userId: string,
    imageHash: string,
  ): Promise<FoodScanRow | null>;
  listScanCandidates(scanId: string): Promise<FoodScanCandidateRow[]>;
  /** Mark a scan of the user as confirmed by the user. */
  markScanConfirmed(userId: string, scanId: string, now: string): Promise<void>;

  saveMeal(input: SaveMealInput): Promise<MealRow>;
  findMealById(userId: string, mealId: string): Promise<MealRow | null>;
  listMealFoods(mealId: string): Promise<MealFoodRow[]>;
  listMealsByUser(userId: string): Promise<MealRow[]>;
  deleteMeal(userId: string, mealId: string): Promise<boolean>;

  createMealPlan(input: CreateMealPlanInput): Promise<MealPlanRow>;
  findMealPlanById(userId: string, planId: string): Promise<MealPlanRow | null>;
  findMealPlanByRequestHash(
    userId: string,
    requestHash: string,
  ): Promise<MealPlanRow | null>;
  listMealPlans(userId: string): Promise<MealPlanRow[]>;
  listMealPlanMeals(planId: string): Promise<MealPlanMealRow[]>;
  replaceMealPlanMeal(input: ReplaceMealPlanMealInput): Promise<void>;
  completeMealPlanMeal(input: CompleteMealPlanMealInput): Promise<void>;

  createFoodPreference(
    input: CreateFoodPreferenceInput,
  ): Promise<FoodPreferenceRow>;
  listFoodPreferences(userId: string): Promise<FoodPreferenceRow[]>;
}

/** A workout session as stored in D1. */
export type WorkoutSessionRow = {
  id: string;
  userId: string;
  /** The identifier the device generated. It makes the upload idempotent. */
  sessionId: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  perceivedExertion: number | null;
  processingMode: string;
  devicePlatform: string;
  summary: WorkoutSessionSummary;
  createdAt: string;
};

/** The metrics of one exercise of a session, as stored in D1. */
export type WorkoutExerciseRow = {
  id: string;
  sessionId: string;
  exerciseId: ExerciseId;
  sets: number;
  targetReps: number | null;
  detectedReps: number;
  validReps: number;
  averageRepDurationMs: number | null;
  minimumAngle: number | null;
  maximumAngle: number | null;
  formIssues: { ruleId: string; count: number }[];
};

/** A body state as stored in D1. */
export type BodyStateRow = {
  id: string;
  userId: string;
  sessionId: string;
  state: BodyState;
  confidence: number;
  createdAt: string;
};

/** A recommendation as stored in D1. */
export type CoachRecommendationRow = {
  id: string;
  userId: string;
  sessionId: string;
  type: CoachRecommendation["type"];
  title: string;
  reason: string;
  payload: Record<string, unknown> | null;
  createdAt: string;
};

/** The data required to store a workout session. */
export type CreateWorkoutSessionInput = {
  id: string;
  userId: string;
  sessionId: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  perceivedExertion: number | null;
  processingMode: string;
  devicePlatform: string;
  summary: WorkoutSessionSummary;
  exercises: Omit<WorkoutExerciseRow, "sessionId">[];
  now: string;
};

/** The data required to store a body state. */
export type CreateBodyStateInput = {
  id: string;
  userId: string;
  sessionId: string;
  state: BodyState;
  confidence: number;
  now: string;
};

/** The data required to store a recommendation. */
export type CreateCoachRecommendationInput = {
  id: string;
  userId: string;
  sessionId: string;
  type: CoachRecommendation["type"];
  title: string;
  reason: string;
  payload: Record<string, unknown> | null;
  now: string;
};

/**
 * The persistence contract of the coach domain.
 *
 * The API never talks to D1 directly; it always goes through this interface so
 * that the domain can be tested without a database.
 */
export interface CoachRepository {
  createSession(
    input: CreateWorkoutSessionInput,
  ): Promise<WorkoutSessionRow>;
  findSessionById(
    userId: string,
    sessionId: string,
  ): Promise<WorkoutSessionRow | null>;
  listSessions(
    userId: string,
    from: string | null,
    to: string | null,
  ): Promise<WorkoutSessionRow[]>;
  listSessionExercises(
    sessionId: string,
  ): Promise<WorkoutExerciseRow[]>;
  deleteSessionExercises(sessionId: string): Promise<void>;

  saveBodyState(input: CreateBodyStateInput): Promise<BodyStateRow>;
  findLatestBodyState(userId: string): Promise<BodyStateRow | null>;

  createRecommendation(
    input: CreateCoachRecommendationInput,
  ): Promise<CoachRecommendationRow>;
  listRecommendations(
    userId: string,
    sessionId: string,
  ): Promise<CoachRecommendationRow[]>;
  findLatestRecommendation(
    userId: string,
  ): Promise<CoachRecommendationRow | null>;
}

/** A measurement of the body of the user, as stored in D1. */
export type BodyWeightMeasurementRow = {
  id: string;
  userId: string;
  weightKg: number;
  bodyFatPercent: number | null;
  waistCm: number | null;
  /** The moment of the measurement, with its offset. */
  measuredAt: string;
  createdAt: string;
};

/** The data required to store a measurement of the body. */
export type CreateBodyWeightMeasurementInput = {
  id: string;
  userId: string;
  weightKg: number;
  bodyFatPercent: number | null;
  waistCm: number | null;
  measuredAt: string;
  now: string;
};

/**
 * The persistence contract of the body domain.
 *
 * The body domain owns the history of the weight. The analysis feature reads
 * it through this interface and never stores a second copy.
 */
export interface BodyRepository {
  createMeasurement(
    input: CreateBodyWeightMeasurementInput,
  ): Promise<BodyWeightMeasurementRow>;
  /** The measurement of a user at a moment, if there is one. */
  findMeasurementByMoment(
    userId: string,
    measuredAt: string,
  ): Promise<BodyWeightMeasurementRow | null>;
  /** The measurements of a user, most recent first. */
  listMeasurements(
    userId: string,
    from: string | null,
    to: string | null,
    limit: number | null,
  ): Promise<BodyWeightMeasurementRow[]>;
  /** The oldest measurement of a user, if there is one. */
  findOldestMeasurement(
    userId: string,
  ): Promise<BodyWeightMeasurementRow | null>;
}
