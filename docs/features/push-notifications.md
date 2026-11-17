# AIVO Push Notifications

> Status: Draft — waiting for the decisions of section 9
> Owner: Mobile + API
> Related: `daily-missions-streak.md`, `schedule.md`, `weekly-report.md`,
> `navigation.md` §15 (notification deep links), `subscription.md`

## 1. Objective

Bring the user back at the moments that keep the habit: a mission left
today, a streak at risk, a meal not logged, a workout about to start, the
weekly report ready. A notification is a short, useful nudge that opens the
exact screen it is about. It never sells, never shames and never shows a
health number on the lock screen.

## 2. Scope

In scope (v1):

- iOS and Android push through the Expo Push Service (`expo-notifications`).
- The registration of the device and the permission flow.
- Server-side preferences per category, with quiet hours.
- A scheduled sender on the Worker (Cloudflare Cron Trigger).
- The deep link of every notification.

Out of scope (v1): Web push, email changes (the weekly email stays as is),
marketing campaigns, rich media, in-app inbox, notifications decided by an AI.

## 3. Categories

| Id | When (local time of the user) | Condition (deterministic, `packages/analytics`) | Opens |
| --- | --- | --- | --- |
| `MISSIONS` | 19:00 | At least one mission of today is open | `/home` |
| `STREAK` | 20:30 | Current streak ≥ 1 and today does not count yet | `/home/missions` |
| `MEAL_LOG` | 12:30, 19:30 | No meal logged for the slot that just passed | `/plan/nutrition` |
| `WORKOUT` | 30 min before a scheduled workout | A schedule item of type workout starts | `/plan?view=workout` |
| `WEEKLY_REPORT` | Delivery day and hour of the report preferences | The report of the last week is generated | `/coach/reports/weekly/:id` |

The copy is localized on the server from `packages/i18n` in the locale of
the user. The body never carries a weight, a calorie count or a body metric.

## 4. Rules

- At most **2** notifications per user per local day; `WEEKLY_REPORT` and
  `WORKOUT` win over the others.
- No notification during quiet hours (default 22:00–07:00 local).
- The same category is never sent twice for the same day (deduplication).
- A notification is sent only when the condition still holds at send time.
- Notifications are not a paid feature: they are never behind the billing
  guard.
- A user who has not completed the onboarding receives only `MISSIONS`
  (to finish the setup), never `STREAK` or `MEAL_LOG`.

## 5. Permission flow (Mobile)

- The app never asks at launch. It asks after a positive moment: the first
  completed mission, the first logged meal, or from Cài đặt → Thông báo.
- A pre-prompt explains the categories before the system dialog.
- A denied permission is shown in Thông báo with a button to open the system
  settings; the app never asks again on its own.
- The device token is registered after every launch with a granted
  permission, and removed on sign-out.

## 6. API

```text
POST   /notifications/devices          register { token, platform, locale, timezone }
DELETE /notifications/devices/:id      remove a device (sign-out)
GET    /notifications/preferences      the categories and the quiet hours
PUT    /notifications/preferences      update them
```

All routes require a session. The token is stored once per user and device;
a token is never returned to a client and never logged.

Error codes: `INVALID_REQUEST`, `NOTIFICATION_DEVICE_NOT_FOUND`,
`NOTIFICATION_INTERNAL_ERROR`.

## 7. Data (migration `0012_aivo_notifications.sql`)

- `push_device` — `id`, `user_id`, `token` (the sender needs the raw Expo
  token; it is never returned by the API and never logged), `token_hash`
  (for the unique key and the lookups), `platform`, `locale`, `timezone`,
  `created_at`, `last_seen_at`; unique on `(user_id, token_hash)`.
- `notification_preference` — `user_id`, `category`, `enabled`,
  `quiet_start`, `quiet_end`.
- `notification_log` — `user_id`, `category`, `local_date`, `sent_at`,
  `status`, `ticket_id`; unique on `(user_id, category, local_date)`. It
  holds no message body.

## 8. Sender

- A Cron Trigger runs every 15 minutes. It selects the users whose local
  time crosses a slot, evaluates the condition, applies the rules of §4,
  writes the log row first (the unique key makes a retry safe), then sends
  in batches of 100 to `https://exp.host/--/api/v2/push/send`.
- Receipts are read on the next run; `DeviceNotRegistered` deletes the
  device.
- The sender never throws: a failed batch is logged and retried once.
- Secrets: `EXPO_ACCESS_TOKEN` (Worker secret). APNs and FCM credentials
  live in EAS, not in the repository.

## 9. Decisions needed before implementation

1. **Categories of v1.** All five, or start with `STREAK`, `WORKOUT` and
   `WEEKLY_REPORT`?
2. **Default state.** On for every category once the permission is granted,
   or only `STREAK` and `WEEKLY_REPORT`?
3. **Daily cap** of 2 and **quiet hours** 22:00–07:00 — keep?
4. **EAS project.** The app has no `extra.eas.projectId`; an Expo push token
   needs one. Create the EAS project under which account?
5. **Credentials.** An APNs key (Apple Developer account) and an FCM v1
   service account (Firebase project) have to be uploaded to EAS by the
   account owner.
6. **Build.** `expo-notifications` is a native module: the installed debug
   build has to be rebuilt (`expo run:ios` / an EAS development build).

## 10. Acceptance criteria

- A user who grants the permission and has an open mission at 19:00 local
  receives one `MISSIONS` notification, and tapping it opens `/home`.
- A user who disabled `MEAL_LOG` never receives it.
- No user receives more than 2 notifications in one local day, and none
  during quiet hours.
- Running the sender twice for the same slot sends nothing the second time.
- Signing out removes the device; no notification arrives afterwards.
- No log line and no database row holds a message body or a raw token in a
  log.
