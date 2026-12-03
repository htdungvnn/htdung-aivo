import type {
  AuthProvider,
  BodyState,
  CoachChatRole,
  CoachRecommendation,
  ConfidenceLevel,
  Currency,
  ExerciseId,
  HealthSnapshotLoad,
  HealthSnapshotNutritionTarget,
  HealthSnapshotRecovery,
  InitialPlan,
  MealSource,
  MealType,
  MissionDifficulty,
  MissionKind,
  MissionSource,
  MissionStatus,
  MissionType,
  MissionUnit,
  NutritionSource,
  NutritionSummary,
  OnboardingProfile,
  OnboardingStatus,
  PortionUnit,
  PriceSource,
  ProgramDay,
  ProgramFocus,
  ScanStatus,
  ScheduleItemSource,
  ScheduleItemStatus,
  ScheduleItemType,
  SchedulePreferences,
  SchedulePriority,
  ScheduleReason,
  SubscriptionBillingInterval,
  SubscriptionPlan,
  SubscriptionStatus,
  WeeklyActivitySummary,
  WeeklyBodySummary,
  WeeklyGoalSummary,
  WeeklyMetric,
  WeeklyMissionSummary,
  WeeklyNutritionSummary,
  WeeklyRecoverySummary,
  WeeklyReportContent,
  WeeklyReportDepth,
  WeeklyReportDetailLevel,
  WeeklyReportEmailStatus,
  WeeklyReportStatus,
  WeeklyScore,
  WeeklyWorkoutSummary,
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
  /** Every identity of the user, one row per linked sign-in method. */
  listIdentitiesByUser(userId: string): Promise<IdentityRow[]>;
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
  /**
   * Count one failed verification of the challenge.
   *
   * The increment is conditional on the counter being below the maximum, so
   * concurrent verifications can never push the attempts past the cap.
   *
   * @returns the new attempt count, or `0` when the challenge is unknown or
   * already at the cap.
   */
  incrementOtpAttempts(id: string, maxAttempts: number): Promise<number>;
  /**
   * Consume a challenge exactly once.
   *
   * @returns whether this call was the one that consumed the challenge: a
   * challenge that is already consumed reports `false`.
   */
  consumeOtpChallenge(id: string, now: string): Promise<boolean>;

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

/**
 * The data required to update the answers of a user who finished the
 * onboarding.
 *
 * Unlike a draft, an update never touches the status, the step or the
 * dismissal: the onboarding of a user who finished it stays finished.
 */
export type UpdateOnboardingProfileInput = {
  userId: string;
  data: OnboardingProfile;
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
  updateProfile(input: UpdateOnboardingProfileInput): Promise<OnboardingProfileRow>;
  completeProfile(userId: string, now: string): Promise<void>;
  createInitialPlan(input: CreateInitialPlanInput): Promise<InitialPlanRow>;
  findInitialPlan(userId: string): Promise<InitialPlanRow | null>;
  /**
   * Replace the content of the plan of a user.
   *
   * The plan keeps its identifier and its creation date. Nothing is written
   * when the user has no plan: a plan is only ever created by the
   * completion of the onboarding.
   *
   * @returns The stored plan, or `null` when the user has none.
   */
  updateInitialPlan(input: {
    userId: string;
    data: InitialPlan;
  }): Promise<InitialPlanRow | null>;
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
  /**
   * The key of the photo of the scan in R2, or `null` when the photo was
   * never stored.
   *
   * The photo is uploaded when the scan is analysed, so the meal the user
   * confirms takes the key of the photo of its scan.
   */
  imageKey: string | null;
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
  /**
   * The key of the photo of the meal in R2, or `null` when the meal has no
   * photo.
   *
   * The key stays after the object was deleted, so the clients know the meal
   * had a photo and show a placeholder instead of a broken image.
   */
  photoKey: string | null;
  /** The media type of the photo, or `null` when the meal has no photo. */
  mediaType: string | null;
  /**
   * The nutrition the AI recalculated from the photo, or `null` when the
   * recalculation did not run or when its answer was dropped.
   */
  aiNutrition: NutritionSummary | null;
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
  /**
   * The key of the photo of the scan in R2, or `null` when the photo was
   * never stored.
   */
  imageKey?: string | null;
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
  /**
   * The key of the photo of the meal, or `null` for a meal without a photo.
   */
  photoKey?: string | null;
  /** The media type of the photo, or `null` for a meal without a photo. */
  mediaType?: string | null;
  /**
   * The nutrition the AI recalculated from the photo, or `null` when the
   * recalculation did not run.
   */
  aiNutrition?: NutritionSummary | null;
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
  /**
   * The first food of every meal of a list.
   *
   * A report shows the name of a meal next to its photo, and it reads the
   * names of many meals in one query instead of one query per meal.
   */
  listFirstMealFoodNames(mealIds: string[]): Promise<Map<string, string>>;
  /**
   * The meals of a user consumed inside a range of moments, most recent
   * first.
   *
   * The AI contexts and the weekly report read a window, never the whole
   * history of a user.
   */
  listMealsBetween(userId: string, from: string, to: string): Promise<MealRow[]>;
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

  /**
   * The stored estimates of the foods the curated library does not know,
   * by normalized name. The estimates are shared by every user.
   */
  findFoodEstimates(nameKeys: string[]): Promise<FoodEstimateRow[]>;
  /**
   * Store estimates. A name that already has one keeps it: the first
   * estimate of a food is the one every user reads.
   */
  saveFoodEstimates(input: SaveFoodEstimateInput[]): Promise<void>;

  /** The dishes a model wrote for a meal slot, shared by every user. */
  listAiMeals(mealType: string, limit: number): Promise<AiMealRow[]>;
  /**
   * Store a dish a model wrote. A dish of the same name and slot keeps the
   * one already stored, which is returned.
   */
  saveAiMeal(input: SaveAiMealInput): Promise<AiMealRow>;
}

/** A dish a model wrote, as stored in D1. It holds no user. */
export type AiMealRow = {
  id: string;
  /** The normalized name, without diacritics, in lower case. */
  nameKey: string;
  mealType: string;
  name: string;
  /** The nutrition of one portion. */
  nutrition: NutritionSummary;
  promptVersion: string;
  createdAt: string;
};

/** The data required to store a dish a model wrote. */
export type SaveAiMealInput = Omit<AiMealRow, "createdAt"> & { now: string };

/**
 * The estimate of a food the curated library does not know, as stored in D1.
 *
 * The row holds no user: it is shared, and it carries only the name and the
 * nutrition of 100 grams.
 */
export type FoodEstimateRow = {
  /** The normalized name, without diacritics, in lower case. */
  nameKey: string;
  /** The name as the model named it. */
  name: string;
  per100g: NutritionSummary;
  typicalServingGrams: number;
  source: "AI_ESTIMATED";
  promptVersion: string;
  createdAt: string;
};

/** The data required to store an estimate. */
export type SaveFoodEstimateInput = Omit<FoodEstimateRow, "createdAt"> & {
  now: string;
};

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
  /**
   * The copy descriptors of the recommendation, as JSON.
   *
   * The row of an older release carries no copy: it is normalised on the
   * read, exactly like a weekly report of an older release.
   */
  copy: string | null;
  payload: Record<string, unknown> | null;
  createdAt: string;
};

/** A conversation with the coach, as stored in D1. */
export type CoachConversationRow = {
  id: string;
  userId: string;
  title: string | null;
  locale: "vi" | "en";
  /** The number of the messages of the conversation. */
  messageCount: number;
  createdAt: string;
  updatedAt: string;
};

/** A message of a conversation, as stored in D1. */
export type CoachChatMessageRow = {
  id: string;
  conversationId: string;
  userId: string;
  role: CoachChatRole;
  content: string;
  createdAt: string;
};

/** The data required to create a conversation. */
export type CreateCoachConversationInput = {
  id: string;
  userId: string;
  title: string | null;
  locale: "vi" | "en";
  now: string;
};

/** The data required to store a message of a conversation. */
export type CreateCoachChatMessageInput = {
  id: string;
  conversationId: string;
  userId: string;
  role: CoachChatRole;
  content: string;
  now: string;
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
  /**
   * The copy descriptors of the recommendation, as JSON.
   *
   * The API never returns a sentence: it returns the key of the sentence and
   * the numbers it is based on, so the client writes the words itself.
   */
  copy: string | null;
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
  /**
   * The latest session of the user.
   *
   * It is the one read that a screen needs when it only shows the last
   * session: reading every session of the user and sorting it in the
   * memory of the Worker costs more than the row it returns.
   */
  findLatestSession(userId: string): Promise<WorkoutSessionRow | null>;
  /**
   * The oldest session of the user.
   *
   * The week of the program of the user starts at the first session they
   * ever did, so reading every session of a user who trained for years only
   * to take the oldest one is a waste.
   */
  findOldestSession(userId: string): Promise<WorkoutSessionRow | null>;
  listSessionExercises(
    sessionId: string,
  ): Promise<WorkoutExerciseRow[]>;
  /**
   * The exercises of several sessions, in one read.
   *
   * The weekly report used to read the exercises of every session one by
   * one.
   */
  listExercisesForSessions(
    sessionIds: string[],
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

/**
 * The persistence contract of the chat of the coach.
 *
 * The chat owns the conversations of the user. A conversation of another user
 * is never found, so a client that guesses an identifier reads nothing.
 */
export interface CoachChatRepository {
  createConversation(
    input: CreateCoachConversationInput,
  ): Promise<CoachConversationRow>;
  /** The conversation of a user, if it is theirs. */
  findConversation(
    userId: string,
    conversationId: string,
  ): Promise<CoachConversationRow | null>;
  /** The conversations of a user, most recent first. */
  listConversations(
    userId: string,
    limit: number | null,
  ): Promise<CoachConversationRow[]>;
  /** Mark a conversation as updated, so it moves to the top of the list. */
  touchConversation(
    userId: string,
    conversationId: string,
    now: string,
  ): Promise<void>;
  createMessage(
    input: CreateCoachChatMessageInput,
  ): Promise<CoachChatMessageRow>;
  /** The messages of a conversation, oldest first. */
  listMessages(
    userId: string,
    conversationId: string,
    limit: number | null,
  ): Promise<CoachChatMessageRow[]>;
  /** The number of the messages of a conversation. */
  countMessages(
    userId: string,
    conversationId: string,
  ): Promise<number>;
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
  /** The measurements of a user, oldest first. */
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
  /** The most recent measurement of a user, if there is one. */
  findLatestMeasurement(
    userId: string,
  ): Promise<BodyWeightMeasurementRow | null>;
}

/** A mission of a day, as stored in D1. */
export type DailyMissionRow = {
  id: string;
  userId: string;
  /** The local day of the mission, as `YYYY-MM-DD`. */
  date: string;
  kind: MissionKind;
  type: MissionType;
  target: number;
  currentValue: number;
  unit: MissionUnit;
  difficulty: MissionDifficulty;
  xpReward: number;
  status: MissionStatus;
  source: MissionSource;
  manual: boolean;
  createdAt: string;
  completedAt: string | null;
};

/** The progress of a day, as stored in D1. */
export type DailyProgressRow = {
  userId: string;
  /** The local day, as `YYYY-MM-DD`. */
  date: string;
  earnedXp: number;
  requiredXp: number;
  totalAvailableXp: number;
  goalCompleted: boolean;
  perfectDay: boolean;
  /** True when a streak freeze protected the day. */
  protected: boolean;
  completedMissionCount: number;
  totalMissionCount: number;
  createdAt: string;
  updatedAt: string;
};

/** The streak of a user, as stored in D1. */
export type UserStreakRow = {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastSuccessfulDate: string | null;
  streakFreezeCount: number;
  totalSuccessfulDays: number;
  totalPerfectDays: number;
  lifetimeXp: number;
  /** The last day the settlement evaluated, as `YYYY-MM-DD`. */
  lastEvaluatedDate: string | null;
  createdAt: string;
  updatedAt: string;
};

/** The data required to store a mission. */
export type SaveMissionInput = {
  id: string;
  userId: string;
  date: string;
  kind: MissionKind;
  type: MissionType;
  target: number;
  currentValue: number;
  unit: MissionUnit;
  difficulty: MissionDifficulty;
  xpReward: number;
  status: MissionStatus;
  source: MissionSource;
  manual: boolean;
  completedAt: string | null;
  now: string;
};

/** The data required to store the progress of a day. */
export type SaveDailyProgressInput = {
  userId: string;
  date: string;
  earnedXp: number;
  requiredXp: number;
  totalAvailableXp: number;
  goalCompleted: boolean;
  perfectDay: boolean;
  protected: boolean;
  completedMissionCount: number;
  totalMissionCount: number;
  now: string;
};

/** The data required to store the streak of a user. */
export type SaveUserStreakInput = {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastSuccessfulDate: string | null;
  streakFreezeCount: number;
  totalSuccessfulDays: number;
  totalPerfectDays: number;
  lifetimeXp: number;
  lastEvaluatedDate: string | null;
  now: string;
};

/** A weekly report of a user, as stored in D1. */
export type WeeklyReportRow = {
  id: string;
  userId: string;
  /** The first day of the week, as `YYYY-MM-DD`. */
  periodStart: string;
  /** The last day of the week, as `YYYY-MM-DD`. */
  periodEnd: string;
  timezone: string;
  /** How deep the report is. */
  depth: WeeklyReportDepth;
  status: WeeklyReportStatus;
  emailStatus: WeeklyReportEmailStatus;
  isFirstReport: boolean;
  overview: WeeklyMetric[];
  goal: WeeklyGoalSummary;
  workout: WeeklyWorkoutSummary;
  nutrition: WeeklyNutritionSummary;
  activity: WeeklyActivitySummary;
  recovery: WeeklyRecoverySummary;
  missions: WeeklyMissionSummary;
  body: WeeklyBodySummary;
  trends: WeeklyMetric[];
  content: WeeklyReportContent;
  score: WeeklyScore;
  generatedAt: string | null;
  aiGeneratedAt: string | null;
  emailedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** The preferences of the weekly report of a user, as stored in D1. */
export type WeeklyReportPreferenceRow = {
  userId: string;
  enabled: boolean;
  /** The day of the week the report is delivered on, from 0 to 6. */
  deliveryDay: number;
  /** The hour of the day the report is delivered at, from 0 to 23. */
  deliveryHour: number;
  timezone: string;
  detailLevel: WeeklyReportDetailLevel;
  emailEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

/** The data required to store a weekly report. */
export type SaveWeeklyReportInput = {
  id: string;
  userId: string;
  periodStart: string;
  periodEnd: string;
  timezone: string;
  /** How deep the report is. */
  depth: WeeklyReportDepth;
  status: WeeklyReportStatus;
  emailStatus: WeeklyReportEmailStatus;
  isFirstReport: boolean;
  overview: WeeklyMetric[];
  goal: WeeklyGoalSummary;
  workout: WeeklyWorkoutSummary;
  nutrition: WeeklyNutritionSummary;
  activity: WeeklyActivitySummary;
  recovery: WeeklyRecoverySummary;
  missions: WeeklyMissionSummary;
  body: WeeklyBodySummary;
  trends: WeeklyMetric[];
  content: WeeklyReportContent;
  score: WeeklyScore;
  generatedAt: string | null;
  aiGeneratedAt: string | null;
  emailedAt: string | null;
  now: string;
};

/** The data required to store the preferences of the weekly report. */
export type SaveWeeklyReportPreferenceInput = {
  userId: string;
  enabled: boolean;
  deliveryDay: number;
  deliveryHour: number;
  timezone: string;
  detailLevel: WeeklyReportDetailLevel;
  emailEnabled: boolean;
  now: string;
};

/**
 * The persistence contract of the weekly reports.
 *
 * The repository owns the idempotency of the generation: one report per user
 * and per period.
 */
export interface WeeklyReportRepository {
  /** The reports of a user, the most recent period first. */
  listReports(userId: string, limit: number): Promise<WeeklyReportRow[]>;
  /** The report of a user of a period, if it exists. */
  findReportByPeriod(
    userId: string,
    periodStart: string,
    periodEnd: string,
  ): Promise<WeeklyReportRow | null>;
  /** The report of a user of the most recent period, if it exists. */
  findLatestReport(userId: string): Promise<WeeklyReportRow | null>;
  /** One report of a user, if it exists and belongs to the user. */
  findReport(userId: string, reportId: string): Promise<WeeklyReportRow | null>;
  /** Store a weekly report, replacing the one of the same period. */
  saveReport(input: SaveWeeklyReportInput): Promise<WeeklyReportRow>;
  /** Update the delivery state of a report. */
  updateEmailStatus(input: {
    userId: string;
    reportId: string;
    emailStatus: WeeklyReportEmailStatus;
    emailedAt: string | null;
    now: string;
  }): Promise<WeeklyReportRow>;

  /** The preferences of the weekly report of a user, if they exist. */
  findPreferences(userId: string): Promise<WeeklyReportPreferenceRow | null>;
  /** Store the preferences of the weekly report of a user. */
  savePreferences(
    input: SaveWeeklyReportPreferenceInput,
  ): Promise<WeeklyReportPreferenceRow>;
}

/**
 * The persistence contract of the daily missions and the streak.
 *
 * The API never talks to D1 directly; it always goes through this interface
 * so that the domain can be tested without a database.
 */export interface MissionRepository {
  /** The missions of a day, in the order the engine produced them. */
  listMissions(userId: string, date: string): Promise<DailyMissionRow[]>;
  /** The missions of a range of days. */
  listMissionsBetween(
    userId: string,
    from: string,
    to: string,
  ): Promise<DailyMissionRow[]>;
  /** One mission of a user, if it exists. */
  findMission(
    userId: string,
    missionId: string,
  ): Promise<DailyMissionRow | null>;
  /** Store the missions of a day, replacing the ones that already exist. */
  saveMissions(input: SaveMissionInput[]): Promise<void>;
  /** Update one mission. */
  updateMission(input: SaveMissionInput): Promise<DailyMissionRow>;

  /** The progress of a day, if it exists. */
  findProgress(
    userId: string,
    date: string,
  ): Promise<DailyProgressRow | null>;
  /** The progress of every day of a range. */
  listProgressBetween(
    userId: string,
    from: string,
    to: string,
  ): Promise<DailyProgressRow[]>;
  /** Store the progress of a day. */
  saveProgress(input: SaveDailyProgressInput): Promise<DailyProgressRow>;

  /** The streak of a user, if it exists. */
  findStreak(userId: string): Promise<UserStreakRow | null>;
  /** Store the streak of a user. */
  saveStreak(input: SaveUserStreakInput): Promise<UserStreakRow>;
}

/** The explanation of an activity of the schedule. */
export type ScheduleItemRow = {
  id: string;
  userId: string;
  /** The local day of the activity, as `YYYY-MM-DD`. */
  date: string;
  type: ScheduleItemType;
  titleKey: string | null;
  title: string;
  description: string | null;
  /** The start of the activity, as `HH:mm`. */
  startTime: string;
  /** The end of the activity, as `HH:mm`. */
  endTime: string;
  durationMinutes: number;
  priority: SchedulePriority;
  status: ScheduleItemStatus;
  source: ScheduleItemSource;
  relatedEntityId: string | null;
  isLocked: boolean;
  reason: ScheduleReason | null;
  /**
   * The wording the model produced for the place of the activity.
   *
   * The wording is optional and it never replaces the deterministic reason:
   * it is an explanation of the reason, not the reason itself.
   */
  explanation: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

/** The preferences of the schedule of a user, as stored in D1. */
export type SchedulePreferenceRow = {
  userId: string;
  availability: SchedulePreferences["availability"];
  preferredWorkoutTime: SchedulePreferences["preferredWorkoutTime"];
  workoutDurationMinutes: number;
  workoutsPerWeek: number;
  preferredRestDay: number | null;
  wakeUpTime: string;
  sleepTime: string;
  mealTimes: SchedulePreferences["mealTimes"];
  timezone: string;
  createdAt: string;
  updatedAt: string;
};

/** The data required to store an activity of the schedule. */
export type SaveScheduleItemInput = {
  id: string;
  userId: string;
  date: string;
  type: ScheduleItemType;
  titleKey: string | null;
  title: string;
  description: string | null;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  priority: SchedulePriority;
  status: ScheduleItemStatus;
  source: ScheduleItemSource;
  relatedEntityId: string | null;
  isLocked: boolean;
  reason: ScheduleReason | null;
  /**
   * The wording the model produced for the place of the activity.
   *
   * The wording is optional and it never replaces the deterministic reason.
   */
  explanation: string | null;
  metadata: Record<string, unknown> | null;
  now: string;
};

/** The data required to store the preferences of the schedule. */
export type SaveSchedulePreferenceInput = {
  userId: string;
  availability: SchedulePreferences["availability"];
  preferredWorkoutTime: SchedulePreferences["preferredWorkoutTime"];
  workoutDurationMinutes: number;
  workoutsPerWeek: number;
  preferredRestDay: number | null;
  wakeUpTime: string;
  sleepTime: string;
  mealTimes: SchedulePreferences["mealTimes"];
  timezone: string;
  now: string;
};

/**
 * The persistence contract of the schedule.
 *
 * The API never talks to D1 directly; it always goes through this interface
 * so that the domain can be tested without a database.
 */
export interface ScheduleRepository {
  /** The activities of a day, in the order of the clock. */
  listItems(userId: string, date: string): Promise<ScheduleItemRow[]>;
  /** The activities of a range of days. */
  listItemsBetween(
    userId: string,
    from: string,
    to: string,
  ): Promise<ScheduleItemRow[]>;
  /** One activity of a user, if it exists. */
  findItem(userId: string, itemId: string): Promise<ScheduleItemRow | null>;
  /** Store the activities of a day, replacing the ones that already exist. */
  saveItems(input: SaveScheduleItemInput[]): Promise<void>;
  /** Update one activity. */
  updateItem(input: SaveScheduleItemInput): Promise<ScheduleItemRow>;

  /** The preferences of the schedule of a user, if they exist. */
  findPreferences(userId: string): Promise<SchedulePreferenceRow | null>;
  /** Store the preferences of the schedule of a user. */
  savePreferences(
    input: SaveSchedulePreferenceInput,
  ): Promise<SchedulePreferenceRow>;
}

/** The subscription of a user, as stored in D1. */
export type SubscriptionRow = {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  billingInterval: SubscriptionBillingInterval | null;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  currentPeriodStartedAt: string | null;
  currentPeriodEndsAt: string | null;
  cancelAtPeriodEnd: boolean;
  /** The version of the price the subscriber agreed on. */
  priceVersion: string | null;
  provider: string | null;
  providerCustomerId: string | null;
  providerSubscriptionId: string | null;
  createdAt: string;
  updatedAt: string;
};

/** An event of the subscription of a user, as stored in D1. */
export type SubscriptionEventRow = {
  id: string;
  userId: string;
  type: string;
  /** The identifier of the event at the provider, when it has one. */
  providerEventId: string | null;
  plan: SubscriptionPlan | null;
  status: SubscriptionStatus | null;
  payload: Record<string, unknown> | null;
  createdAt: string;
};

/** The usage counter of a feature of a user, as stored in D1. */
export type FeatureUsageRow = {
  id: string;
  userId: string;
  feature: string;
  window: string;
  /** The moment the window starts, as an ISO timestamp. */
  windowStart: string;
  /** The moment the window ends, as an ISO timestamp. */
  windowEnd: string;
  used: number;
  /** The number of operations that were reserved but not committed yet. */
  reserved: number;
  createdAt: string;
  updatedAt: string;
};

/** The data required to store the subscription of a user. */
export type SaveSubscriptionInput = {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  billingInterval: SubscriptionBillingInterval | null;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  currentPeriodStartedAt: string | null;
  currentPeriodEndsAt: string | null;
  cancelAtPeriodEnd: boolean;
  priceVersion: string | null;
  provider: string | null;
  providerCustomerId: string | null;
  providerSubscriptionId: string | null;
  now: string;
};

/** The data required to store an event of the subscription. */
export type SaveSubscriptionEventInput = {
  id: string;
  userId: string;
  type: string;
  providerEventId: string | null;
  /** The provider that emitted the event, when there is one. */
  provider?: string | null;
  plan: SubscriptionPlan | null;
  status: SubscriptionStatus | null;
  payload: Record<string, unknown> | null;
  now: string;
};

/**
 * The result of a reservation of the quota.
 *
 * `granted` is false when the quota of the user is exhausted: the caller
 * answers with an upgrade error and never runs the operation.
 */
export type UsageReservationResult = {
  granted: boolean;
  /** The number of operations the user consumed in the window. */
  used: number;
  /** The number of operations the user may still run. */
  remaining: number | null;
};

/**
 * The persistence contract of the subscription.
 *
 * The repository owns the atomicity of the usage counters: a reservation is
 * a single statement, so two concurrent requests never exceed the limit of
 * the plan.
 */
export interface SubscriptionRepository {  /** The subscription of a user, if it exists. */
  findSubscription(userId: string): Promise<SubscriptionRow | null>;
  /** Store the subscription of a user, replacing the one that exists. */
  saveSubscription(input: SaveSubscriptionInput): Promise<SubscriptionRow>;

  /** The events of the subscription of a user, most recent first. */
  listEvents(userId: string, limit: number): Promise<SubscriptionEventRow[]>;
  /**
   * Store an event of the subscription.
   *
   * The repository ignores an event whose provider identifier is already
   * recorded, so a repeated webhook never applies twice.
   */
  saveEvent(input: SaveSubscriptionEventInput): Promise<SubscriptionEventRow>;

  /** The counter of a feature of a user in a window, if it exists. */
  findUsage(
    userId: string,
    feature: string,
    windowStart: string,
  ): Promise<FeatureUsageRow | null>;
  /** The counters of a user, most recent window first. */
  listUsage(userId: string): Promise<FeatureUsageRow[]>;
  /**
   * Reserve one unit of the quota of a feature.
   *
   * The reservation is atomic: the counter is only incremented when the user
   * is still below the limit.
   */
  reserveUsage(input: {
    id: string;
    userId: string;
    feature: string;
    window: string;
    windowStart: string;
    windowEnd: string;
    limit: number | null;
    now: string;
  }): Promise<UsageReservationResult>;
  /** Commit a reservation: the reserved unit becomes a used unit. */
  commitUsage(input: {
    userId: string;
    feature: string;
    windowStart: string;
    now: string;
  }): Promise<void>;
  /** Release a reservation: the reserved unit is given back. */
  releaseUsage(input: {
    userId: string;
    feature: string;
    windowStart: string;
    now: string;
  }): Promise<void>;

  /**
   * Start the trial of a user, once.
   *
   * The statement is conditional: it writes nothing when the user already
   * started a trial or already pays for a plan, so two concurrent calls never
   * grant two trials.
   *
   * @returns True when the trial was granted by this call.
   */
  startTrialOnce(input: SaveSubscriptionInput): Promise<boolean>;

  /**
   * Claim the keys of a trial for a user.
   *
   * A key that is not claimed yet is claimed for the user. A key that is
   * claimed by another user is a conflict: the user is not eligible.
   */
  claimTrialKeys(
    userId: string,
    claims: TrialClaim[],
    now: string,
  ): Promise<{ conflict: boolean }>;

  /** Store a new order of the payment gateway. */
  createOrder(input: BillingOrderRow): Promise<void>;
  /** The order of an invoice number, if it exists. */
  findOrderByInvoice(invoiceNumber: string): Promise<BillingOrderRow | null>;
  /**
   * Mark a pending order as paid.
   *
   * @returns True when this call moved the order from `PENDING` to `PAID`.
   */
  markOrderPaid(input: {
    invoiceNumber: string;
    providerTransactionId: string | null;
    now: string;
  }): Promise<boolean>;
  /** Mark a pending order as failed. */
  markOrderFailed(invoiceNumber: string, now: string): Promise<void>;
}

/** The kind of a claim of the trial. */
export type TrialClaimKind = "ACCOUNT" | "IDENTITY" | "EMAIL" | "PHONE";

/** One claim of the trial: a hashed key and its kind. */
export type TrialClaim = { key: string; kind: TrialClaimKind };

/** An order of the payment gateway, as stored in D1. */
export type BillingOrderRow = {
  id: string;
  userId: string;
  invoiceNumber: string;
  provider: string;
  plan: SubscriptionPlan;
  billingInterval: SubscriptionBillingInterval;
  amountVnd: number;
  priceVersion: string;
  channel: string;
  status: "PENDING" | "PAID" | "FAILED";
  providerTransactionId: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** One inference of the Worker, as stored in D1. */
export type AiUsageRow = {
  id: string;
  /** The owner of the request, when the request belongs to a user. */
  userId: string | null;
  feature: string;
  task: string;
  /** The logical tier the request was routed to. */
  modelTier: string;
  /** The model that produced the answer. */
  model: string;
  /** The number of the attempts of the request. */
  attempts: number;
  /** True when one of the attempts used a fallback model. */
  fallbackUsed: boolean;
  inputTokens: number;
  outputTokens: number;
  /** The estimated cost of the request, in US dollars. */
  estimatedCost: number;
  /** The cost the provider reported, in US dollars. */
  actualCost: number | null;
  /** The duration of the request, in milliseconds. */
  latencyMs: number;
  success: boolean;
  /** The reason of the failure, when the request failed. */
  failureReason: string | null;
  /** The version of the prompt of the request. */
  promptVersion: string | null;
  createdAt: string;
};

/** The data required to store the usage of one inference. */
export type CreateAiUsageInput = {
  id: string;
  userId: string | null;
  feature: string;
  task: string;
  modelTier: string;
  model: string;
  attempts: number;
  fallbackUsed: boolean;
  inputTokens: number;
  outputTokens: number;
  estimatedCost: number;
  actualCost: number | null;
  latencyMs: number;
  success: boolean;
  failureReason: string | null;
  promptVersion: string | null;
  now: string;
};

/**
 * The persistence contract of the AI usage.
 *
 * The repository holds the measurements of the cost of AIVO. It never holds
 * a prompt and never holds an answer.
 */
export interface AiUsageRepository {
  /** Store the usage of one inference. */
  createUsage(input: CreateAiUsageInput): Promise<AiUsageRow>;
  /** The usage of a user, the most recent first. */
  listUsage(userId: string, limit: number): Promise<AiUsageRow[]>;
  /** The usage of a feature over a range of time. */
  listUsageByFeature(
    feature: string,
    from: string,
    to: string,
    limit: number,
  ): Promise<AiUsageRow[]>;
  /**
   * The cost of every inference over a range of time, in US dollars.
   *
   * The reported cost is used when there is one, the estimated cost
   * otherwise.
   */
  sumCostBetween(from: string, to: string): Promise<number>;
}

/** The state of the switch of the AI, as stored in D1. */
export type AiControlRow = {
  /** False when every call to a model is refused. */
  enabled: boolean;
  /** Why the switch was last changed. */
  reason: string | null;
  updatedAt: string;
};

/**
 * The persistence contract of the switch of the AI.
 *
 * The switch is one row: it is read before a model is called and written by
 * the internal endpoint of the operators.
 */
export interface AiControlRepository {
  /** The state of the switch, or `null` when it was never written. */
  findControl(): Promise<AiControlRow | null>;
  /** Write the state of the switch. */
  saveControl(input: {
    enabled: boolean;
    reason: string | null;
    now: string;
  }): Promise<AiControlRow>;
}

/**
 * A materialized health state of a user, as stored in D1.
 *
 * The row is the conclusion of the engine at a moment. The meals, the
 * sessions and the measurements stay the truth of what the user did.
 */
export type HealthSnapshotRow = {
  id: string;
  userId: string;
  /** The local day of the snapshot, as `YYYY-MM-DD`. */
  date: string;
  timezone: string;
  nutritionTarget: HealthSnapshotNutritionTarget | null;
  bodyState: BodyState | null;
  recovery: HealthSnapshotRecovery | null;
  load: HealthSnapshotLoad | null;
  dailySteps: number | null;
  missingInputs: string[];
  computedAt: string;
};

/**
 * The persistence contract of the materialized health state.
 *
 * The repository owns the history: every event writes one row, and the
 * latest row is the state that is in force.
 */
export interface HealthRepository {
  /** The latest snapshot of a user, if there is one. */
  findLatestSnapshot(userId: string): Promise<HealthSnapshotRow | null>;
  /**
   * The last snapshot of a range of local days.
   *
   * A report reads the conclusion of the period, not its history, so the
   * last row is enough and the rows before it are never read.
   */
  findLastSnapshotBetween(
    userId: string,
    from: string,
    to: string,
  ): Promise<HealthSnapshotRow | null>;
  /** Store a snapshot. */
  saveSnapshot(input: {
    id: string;
    userId: string;
    date: string;
    timezone: string;
    nutritionTarget: HealthSnapshotNutritionTarget | null;
    bodyState: BodyState | null;
    recovery: HealthSnapshotRecovery | null;
    load: HealthSnapshotLoad | null;
    dailySteps: number | null;
    missingInputs: string[];
    computedAt: string;
  }): Promise<HealthSnapshotRow>;
}

/**
 * An observed price of a food, as stored in D1.
 */
export type PriceObservationRow = {
  id: string;
  foodId: string;
  priceVnd: number;
  /** The day the price was observed, as `YYYY-MM-DD`. */
  observedAt: string;
  source: PriceSource;
  createdAt: string;
};

/**
 * The image of a curated meal, as stored in D1.
 *
 * The bytes live in R2: the row holds the address of the object and nothing
 * else, so the catalog of the dishes never holds a byte.
 */
export type MealImageRow = {
  /** The id of the curated meal the picture belongs to. */
  mealId: string;
  /** The key of the object in the bucket. */
  objectKey: string;
  /** The public address of the picture. */
  publicUrl: string;
  /** The media type of the picture, such as `image/webp`. */
  mediaType: string;
  /** The width of the picture, when it is known. */
  width: number | null;
  /** The height of the picture, when it is known. */
  height: number | null;
  createdAt: string;
};

/**
 * The guide of an exercise, as stored in D1.
 *
 * The picture of the anatomy lives in R2: the row holds the address of the
 * object and nothing else, so the catalogue never holds a byte. The text of
 * the guide is copy, so it is stored as the keys of the sentences of the
 * dictionary.
 */
export type ExerciseGuideRow = {
  /** The exercise the guide belongs to. */
  exerciseId: ExerciseId;
  /** The key of the object of the picture in the bucket. */
  anatomyKey: string | null;
  /** The public address of the picture of the anatomy. */
  anatomyUrl: string | null;
  /** The media type of the picture, such as `image/webp`. */
  anatomyMediaType: string | null;
  /** The width of the picture, when it is known. */
  anatomyWidth: number | null;
  /** The height of the picture, when it is known. */
  anatomyHeight: number | null;
  /** The phases of the movement, as the JSON of the phases. */
  phases: string;
  /** The setup of the camera, as the JSON of the summary. */
  camera: string | null;
  createdAt: string;
};

/**
 * A program template, as stored in D1.
 */
export type ProgramTemplateRow = {
  id: string;
  focus: ProgramFocus;
  daysPerWeek: number;
  /** The days of the week, as the JSON of the days. */
  days: ProgramDay[];
  version: string;
  createdAt: string;
};

/**
 * The persistence contract of the common data of the product.
 *
 * The repository owns the observations of the prices and the templates of
 * the programs. The curated library of the foods stays in the package, and
 * the price of a food is the observation when there is one and the price of
 * the package otherwise.
 */
export interface CatalogRepository {
  /**
   * The observations of the price of a food.
   *
   * The observations are the newest first, so the caller can take the first
   * one it finds.
   */
  listPriceObservations(
    foodId: string,
  ): Promise<PriceObservationRow[]>;
  /**
   * The observations of the prices of several foods.
   *
   * The read is bounded by the size of the list, so a caller never loads the
   * whole table.
   */
  listPriceObservationsFor(
    foodIds: string[],
  ): Promise<PriceObservationRow[]>;
  /**
   * The images of several curated meals.
   *
   * The read is bounded by the size of the list, so a caller never loads the
   * whole table. A meal without a row is simply absent from the result.
   */
  listMealImages(mealIds: string[]): Promise<MealImageRow[]>;
  /**
   * The guide of one exercise, if it has one.
   *
   * An exercise without a row has no guide: the clients draw the exercise
   * picker instead of a broken guide.
   */
  findExerciseGuide(exerciseId: ExerciseId): Promise<ExerciseGuideRow | null>;
  /**
   * The guides of several exercises, in one read.
   *
   * The read is bounded by the size of the list, so a caller never loads the
   * whole table. An exercise without a row is simply absent from the result.
   */
  listExerciseGuides(
    exerciseIds: ExerciseId[],
  ): Promise<ExerciseGuideRow[]>;
  /** The templates of the programs, the newest first. */
  listProgramTemplates(): Promise<ProgramTemplateRow[]>;
}
