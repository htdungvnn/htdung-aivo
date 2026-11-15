import type { SubscriptionPlan } from "@aivo/types";

/**
 * The view model of the subscription screen.
 *
 * The screen formats what the API decided. It never calculates a price and
 * never decides which plan the user has: those are the job of the server.
 */

/**
 * The price of a plan, in the currency of Vietnam.
 *
 * The price is written the way a Vietnamese price is read: a dot separates
 * the thousands.
 */
export function formatPrice(amountVnd: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amountVnd)}đ`;
}

/**
 * The name of a plan.
 *
 * The name is a product name, so it is the same in both languages.
 */
export function planLabel(plan: SubscriptionPlan): string {
  switch (plan) {
    case "FREE":
      return "AIVO Free";
    case "PLUS":
      return "AIVO Plus";
    case "PRO":
      return "AIVO Pro";
  }
}
