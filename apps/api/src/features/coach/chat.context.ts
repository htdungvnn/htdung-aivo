import type {
  CoachChatContext,
  CoachChatTurn,
} from "./chat.ai.provider";
import type {
  BodyRepository,
  CoachRepository,
  HealthRepository,
  NutritionRepository,
  OnboardingRepository,
} from "../../db/types";

/**
 * The builder of the context of the chat.
 *
 * The context is the set of facts the coach may talk about. It is built from
 * the owning domains and never from what the user typed: the user cannot
 * inject a number into the answer of the coach.
 *
 * Every value that the engine could not calculate stays `null`, because a
 * missing value must never be reported as a zero.
 */

/** The dependencies of the context builder. */
export type CoachChatContextDependencies = {
  bodyRepository: BodyRepository;
  coachRepository: CoachRepository;
  nutritionRepository: NutritionRepository;
  onboardingRepository: OnboardingRepository;
  /**
   * The repository of the materialized health state.
   *
   * The readiness the coach talks about is the one of the latest snapshot.
   * It is optional so that the builder stays usable without the health
   * feature.
   */
  healthRepository?: HealthRepository | null;
  /** The moment the builder considers to be now. */
  now: () => Date;
};

/**
 * The number of the days of the window the context looks at.
 *
 * Seven days is the window the weekly report and the streak use, so the
 * coach and the report talk about the same week.
 */
const CONTEXT_WINDOW_DAYS = 7;

export class CoachChatContextBuilder {
  private readonly bodyRepository: BodyRepository;
  private readonly coachRepository: CoachRepository;
  private readonly nutritionRepository: NutritionRepository;
  private readonly onboardingRepository: OnboardingRepository;
  private readonly healthRepository: HealthRepository | null;
  private readonly now: () => Date;

  constructor(dependencies: CoachChatContextDependencies) {
    this.bodyRepository = dependencies.bodyRepository;
    this.coachRepository = dependencies.coachRepository;
    this.nutritionRepository = dependencies.nutritionRepository;
    this.onboardingRepository = dependencies.onboardingRepository;
    this.healthRepository = dependencies.healthRepository ?? null;
    this.now = dependencies.now;
  }

  /**
   * The facts the coach knows about the user.
   */
  /**
   * @param question The question of the user. When it is given, only the
   * data of its topics is read, so a question about food never pays for the
   * sessions of the week, and the prompt carries only the facts that answer
   * it. Without a question every topic is read.
   */
  async build(
    userId: string,
    locale: "vi" | "en",
    question?: string,
  ): Promise<CoachChatContext> {
    const topics = new Set<ChatTopic>(
      question === undefined ? ALL_TOPICS : chatTopics(question),
    );
    const today = this.now().toISOString().slice(0, 10);

    // Every read is bounded: one row, or the window the context talks about,
    // and a topic the question does not touch is not read at all. The goal
    // and the targets are one row each, and every answer needs the goal.
    const [profile, plan, snapshot, latestWeight, meals, sessions] =
      await Promise.all([
        this.onboardingRepository.findProfile(userId),
        this.onboardingRepository.findInitialPlan(userId),
        topics.has("TRAINING")
          ? this.healthRepository?.findLatestSnapshot(userId)
          : null,
        topics.has("BODY")
          ? this.bodyRepository.findLatestMeasurement(userId)
          : null,
        topics.has("FOOD")
          ? this.nutritionRepository.listMealsBetween(
              userId,
              `${today}T00:00:00.000Z`,
              `${today}T23:59:59.999Z`,
            )
          : null,
        topics.has("TRAINING")
          ? this.coachRepository.listSessions(
              userId,
              this.windowStart(),
              this.now().toISOString(),
            )
          : null,
      ]);

    const consumed = meals ? this.consumedToday(meals) : null;
    const target = topics.has("FOOD") ? (plan?.data.nutrition ?? null) : null;
    const body = topics.has("BODY");
    const bodyState = snapshot?.bodyState ?? null;

    return {
      goal: profile?.data.primaryGoal ?? null,
      weightKg: body
        ? (latestWeight?.weightKg ?? profile?.data.weightKg ?? null)
        : null,
      heightCm: body ? (profile?.data.heightCm ?? null) : null,
      readiness: bodyState?.readiness ?? null,
      readinessScore: bodyState?.readinessScore ?? null,
      sessionsLastWeek: sessions ? sessions.length : null,
      minutesLastWeek: sessions
        ? Math.round(
            sessions.reduce(
              (total, session) => total + session.durationSeconds / 60,
              0,
            ),
          )
        : null,
      consumedCalories: consumed?.calories ?? null,
      calorieTarget: target?.dailyCalories ?? null,
      consumedProteinGrams: consumed?.protein ?? null,
      proteinTargetGrams: target?.proteinGrams ?? null,
      locale,
    };
  }

  /**
   * The start of the window the context looks at.
   */
  private windowStart(): string {
    const start = new Date(this.now().getTime());
    start.setUTCDate(start.getUTCDate() - CONTEXT_WINDOW_DAYS);

    return start.toISOString();
  }

  /**
   * The nutrition the user consumed today.
   */
  private consumedToday(
    todays: Awaited<
      ReturnType<NutritionRepository["listMealsBetween"]>
    >,
  ): { calories: number | null; protein: number | null } {
    if (todays.length === 0) {
      return { calories: null, protein: null };
    }

    return {
      calories: Math.round(
        todays.reduce((total, meal) => total + meal.nutrition.calories, 0),
      ),
      protein: Math.round(
        todays.reduce((total, meal) => total + meal.nutrition.protein, 0),
      ),
    };
  }
}

/** A domain a question of the chat may be about. */
export type ChatTopic = "FOOD" | "TRAINING" | "BODY";

const ALL_TOPICS: ChatTopic[] = ["FOOD", "TRAINING", "BODY"];

/**
 * The words that place a question in a topic, in Vietnamese and in English.
 *
 * The match is a whole word, so "ăn" never matches inside "an toàn".
 */
const TOPIC_WORDS: Record<ChatTopic, string[]> = {
  FOOD: [
    "ăn", "bữa", "món", "calo", "kcal", "calorie", "calories", "protein",
    "đạm", "tinh bột", "carb", "chất béo", "thực đơn", "uống", "nước",
    "food", "eat", "meal", "diet", "drink",
  ],
  TRAINING: [
    "tập", "bài tập", "gym", "chạy", "đi bộ", "mệt", "nghỉ", "đau", "mỏi",
    "hồi phục", "workout", "exercise", "train", "training", "run", "tired",
    "sore", "rest", "recovery",
  ],
  BODY: [
    "cân", "cân nặng", "kg", "mỡ", "béo", "vòng eo", "eo", "bmi",
    "weight", "fat", "waist", "body",
  ],
};

function containsWord(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}])${escaped}($|[^\\p{L}])`, "u").test(text);
}

/**
 * The topics of a question.
 *
 * A question that names none of the topics reads all of them: the context
 * then covers whatever the user meant.
 */
export function chatTopics(question: string): ChatTopic[] {
  const text = question.toLowerCase();
  const topics = ALL_TOPICS.filter((topic) =>
    TOPIC_WORDS[topic].some((word) => containsWord(text, word)),
  );

  return topics.length > 0 ? topics : ALL_TOPICS;
}

/**
 * The turns of the conversation that the model may read.
 *
 * The turns are the most recent ones, and the history never contains the
 * question that is being answered: the question is sent separately.
 */
export function chatHistory(
  turns: readonly { role: "user" | "coach"; content: string }[],
  limit: number,
): CoachChatTurn[] {
  return turns.slice(-limit);
}
