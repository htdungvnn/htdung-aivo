# Fix the stuck chat and limit the features of the account

**Date:** 2026-11-26
**Branch:** `feature/mobile-stitch-screens`
**Stitch project:** `15267765262943648802` (htdung-aivo)

## 1. The goal

Three things are asked of this branch:

1. The two new Stitch designs are implemented: the plan of the day
   (`5b0cd8890e8545c1a0a4e39ff7bdf954`) and the referral
   (`cb7625a473e54b82aa279eca04dbb939`).
2. The chat with the AI is not stuck any more when the user presses an
   action of the chat.
3. The features of the account are limited, so a free account cannot use
   the paid features.

## 2. Why the chat is stuck

The chat screen of the Mobile app is the `CoachChatScreen`. It presses the
sample questions of the coach, and every press calls `askCoach`.

The request never comes back when the plan of the user does not carry the
feature, and it never comes back when the quota of the day is used up.

The reason is in the error handling of the routes of the coach:

```ts
app.onError((error) => {
  if (error instanceof CoachError) {
    return errorResponse(error.code, error.message, error.status);
  }

  return errorResponse("COACH_INTERNAL_ERROR", "...", 500);
});
```

The `FeatureGuard` of the chat refuses a question with a
`SubscriptionError`, and a `SubscriptionError` is not a `CoachError`. The
handler therefore answers `COACH_INTERNAL_ERROR` with the status 500.

The client reads the status: the request failed, so the screen shows the
sentence of the internal error. The user sees an error instead of the
prompt that would explain what happened and what to do.

Worse: the routes of the coach are mounted on their own Hono app, and the
`onError` of that app wins over the `onError` of the root app. The
`toErrorResponse` of the root, which knows the `SubscriptionError`, never
sees the error.

The same trap waits for the features that reserve a quota of the plan:
the schedule, the meal plan and the weekly report.

## 3. The fix of the chat

### 3.1 The error of the plan keeps its code

The `onError` of the routes of the coach learns the `SubscriptionError`, so
a refused question answers `BILLING_FEATURE_LOCKED` or
`BILLING_QUOTA_EXCEEDED` with its own status.

The client already knows these two codes: `usePaywall` turns them into
the reason of the paywall, and the screen shows the prompt of the
upgrade. The user then reads what happened and what to do.

### 3.2 The client never waits forever

A request of the chat can be slow. The model of the platform is bounded
(8 seconds per call, 20 seconds per request), and the routes are bounded
too, but a network that never answers would leave the screen waiting for
ever.

The client of the coach therefore bounds every call with a timeout and an
`AbortController`, so the screen always returns to a state the user can
act on. The timeout is a client concern, so it lives in the client.

### 3.3 The screen shows what happens

The screen of the chat shows the prompt of the upgrade when the plan
refused the question, and a sentence the user can act on when the request
failed for another reason. It never shows the message of the server.

## 4. The limits of the account

The limits already exist in the catalogue of the plans
(`apps/api/src/features/billing/billing.config.ts`):

| Feature | Free | Plus | Pro |
| --- | --- | --- | --- |
| `AI_COACH` | 3 a day | 20 a day | 50 a day |
| `NUTRITION_SCAN` | 3 a week | 50 a month | 200 a month |
| `NUTRITION_REPORT` | closed | 3 a day | 5 a day |
| `MEAL_RECOMMENDATION` | 3 a week | 100 a month | 500 a month |
| `MEAL_PLAN` | closed | 4 a month | 20 a month |
| `MEAL_REPLACEMENT` | closed | 20 a month | 100 a month |
| `AI_SCHEDULE` | 1 a week | 20 a month | 100 a month |
| `ADAPTIVE_SCHEDULE` | closed | 20 a month | 100 a month |
| `ADVANCED_ANALYTICS` | closed | no limit | no limit |
| `AI_WEEKLY_REPORT` | closed | no limit | no limit |

What is missing is the **use** of the limits:

- The `ADAPTIVE_SCHEDULE` is never reserved. The resolution of the
  conflicts of a day is free for every account, so it must not be: the
  free plan carries one resolution a week.
- The `AI_EXPLANATION` is never reserved either.
- The screens of the Mobile app that use a metered feature do not always
  show the prompt of the upgrade when the quota is exhausted.

## 5. The two designs

### 5.1 The plan of the day

The design refines the screen that was rebuilt for the Stitch project of
the 26th of November. What it adds:

- the progress of the day opens with a bar and a share;
- the eaten calories sit next to the calories that are left;
- the estimate of the calories of the day;
- the conflict of the day is a card of its own, with the action that lets
  the engine move the activity;
- every activity of the timeline shows why it is there, and the actions
  that belong to it.

Every number of the design is a number the engine already calculates:
the progress of the day is `scheduleDayProgress` of the analytics, the
calories come from the summary of the day, and the conflicts come from the
engine. The screen invents nothing.

### 5.2 The referral

The design shows the plans, the state of the trial and the program of the
invitation together, so the referral screen of the Mobile app grows the
panels it is missing: the days that are left of the trial, the number of
the uses of the period, the code of the user and the form of the code of
a friend.

The rules of the program are the ones of the server: the days of the
trial, the days of the reward and the number of the rewards come from
`GET /billing/referral`.

## 6. The plan of the work

1. The error of the plan keeps its code in the routes of the coach and in
   the routes of the schedule.
2. The client of the coach bounds every call with a timeout.
3. The screens of the chat show the prompt of the upgrade.
4. The `ADAPTIVE_SCHEDULE` and the `AI_EXPLANATION` are reserved.
5. The plan of the day follows the design.
6. The referral follows the design.
7. The tests, the lint and the types pass.
