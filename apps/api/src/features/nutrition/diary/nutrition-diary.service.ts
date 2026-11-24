import type {
  Meal,
  MealPlan,
  NutritionDiary,
  RecentFood,
} from "@aivo/types";
import {
  currentMealSlot,
  hourInTimeZone,
  mealPlanDayState,
  recentFoods,
  remainingMealSlots,
} from "@aivo/analytics";

import type { MealPlanService } from "../planning/meal-plan.service";
import { MealService } from "./meal.service";

/**
 * The diary of the day, assembled in one read.
 *
 * The nutrition home is the screen a user opens every day. It needs the
 * nutrition of the day, the meals of the day, the slot the day expects right
 * now, the state of the meal plan and the foods the user ate recently.
 *
 * The client used to read two endpoints to build that screen and it decided
 * the slot of the day on its own. The decision belongs to the engine, so the
 * endpoint answers with it and both clients show the same thing.
 */
export type NutritionDiaryContext = {
  mealService: MealService;
  planService: MealPlanService;
  now: () => Date;
  /**
   * The time zone of the user.
   *
   * The day belongs to the user and not to the server, so the slot of the
   * day is the hour of the user. The endpoint passes the time zone of the
   * request, so this value is only the fallback of the routes.
   */
  timeZone: string;
};

/**
 * The diary of the nutrition feature.
 */
export class NutritionDiaryService {
  constructor(private readonly ctx: NutritionDiaryContext) {}

  /**
   * The state of the nutrition of the day.
   *
   * @param userId The owner of the diary.
   * @param date The day, as `YYYY-MM-DD`.
   * @param timeZone The time zone of the user, as an IANA name.
   */
  async getDiary(
    userId: string,
    date: string,
    timeZone: string = this.ctx.timeZone,
  ): Promise<NutritionDiary> {
    const [daily, meals, plan, recent] = await Promise.all([
      this.ctx.mealService.getToday(userId, date, timeZone),
      this.ctx.mealService.listMealsOfDay(userId, date, timeZone),
      this.readPlan(userId),
      this.ctx.mealService.listRecentMeals(userId),
    ]);

    const hour = hourInTimeZone(this.ctx.now(), timeZone) ?? 0;
    const loggedSlots = meals.map((meal) => meal.type);

    return {
      date,
      consumed: daily.consumed,
      target: daily.target,
      remaining: daily.remaining,
      meals,
      expectedSlot: currentMealSlot({ hour, loggedSlots }),
      remainingSlots: remainingMealSlots({ hour, loggedSlots }),
      plan: plan ? mealPlanDayState(plan, date, meals) : null,
      recentFoods: this.readRecentFoods(recent),
    };
  }

  /**
   * The plan of the user, newest first.
   *
   * The newest plan is the one the user acted on last, so it is the plan of
   * the day.
   */
  private async readPlan(userId: string): Promise<MealPlan | null> {
    const plans = await this.ctx.planService.list(userId);

    const newest = plans.at(0);

    return newest ?? null;
  }

  /**
   * The foods the user ate recently.
   */
  private readRecentFoods(meals: readonly Meal[]): RecentFood[] {
    return recentFoods(meals);
  }
}
