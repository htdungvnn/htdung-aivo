import type {
  CoachChatContext,
  CoachChatTurn,
} from "./chat.ai.provider";
import type {
  BodyRepository,
  CoachRepository,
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
  private readonly now: () => Date;

  constructor(dependencies: CoachChatContextDependencies) {
    this.bodyRepository = dependencies.bodyRepository;
    this.coachRepository = dependencies.coachRepository;
    this.nutritionRepository = dependencies.nutritionRepository;
    this.onboardingRepository = dependencies.onboardingRepository;
    this.now = dependencies.now;
  }

  /**
   * The facts the coach knows about the user.
   */
  async build(userId: string, locale: "vi" | "en"): Promise<CoachChatContext> {
    const [profile, plan, bodyState, measurements, meals] = await Promise.all([
      this.onboardingRepository.findProfile(userId),
      this.onboardingRepository.findInitialPlan(userId),
      this.coachRepository.findLatestBodyState(userId),
      this.bodyRepository.listMeasurements(userId, null, null, 1),
      this.nutritionRepository.listMealsByUser(userId),
    ]);

    const sessions = await this.coachRepository.listSessions(
      userId,
      this.windowStart(),
      this.now().toISOString(),
    );

    const consumed = this.consumedToday(meals);
    const target = plan?.data.nutrition ?? null;

    return {
      goal: profile?.data.primaryGoal ?? null,
      weightKg: measurements[0]?.weightKg ?? profile?.data.weightKg ?? null,
      heightCm: profile?.data.heightCm ?? null,
      readiness: bodyState?.state.readiness ?? null,
      readinessScore: bodyState?.state.readinessScore ?? null,
      sessionsLastWeek: sessions.length,
      minutesLastWeek: Math.round(
        sessions.reduce(
          (total, session) => total + (session.durationSeconds / 60),
          0,
        ),
      ),
      consumedCalories: consumed.calories,
      calorieTarget: target?.dailyCalories ?? null,
      consumedProteinGrams: consumed.protein,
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
    meals: Awaited<
      ReturnType<NutritionRepository["listMealsByUser"]>
    >,
  ): { calories: number | null; protein: number | null } {
    const today = this.now().toISOString().slice(0, 10);

    const todays = meals.filter((meal) => meal.consumedAt.slice(0, 10) === today);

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
