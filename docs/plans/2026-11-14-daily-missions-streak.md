# Daily Missions & Streak Implementation Plan

**Goal:** Implement Phase 1 of `docs/features/daily-missions-streak.md`: **daily missions**, **mission progress**, **XP**, the **daily goal**, the **current and longest streak**, the **streak calendar**, the **streak freeze**, a **dashboard widget** and **basic notifications**.

**Architecture:** Every rule of the feature lives in one deterministic engine, `packages/analytics/src/missions.ts`: mission generation, XP, the daily goal, the streak evaluation, the freeze, the calendar and the levels. The engine is pure: no clock, no database, no network, no model. The API owns the persistence (`daily_mission`, `daily_progress`, `user_streak`), settles the days that ended and maps the engine onto the shared contracts. The Web and the Mobile apps only render what the API returns; they never compute XP, never decide whether a day was successful and never change a streak.

**Tech Stack:** Hono 4 + Cloudflare Workers + D1 + Zod 4 + Vitest (API); plain TypeScript + Vitest (`packages/analytics`); Next.js (Web); Expo 58 + expo-router (Mobile).

**Spec:** `docs/features/daily-missions-streak.md`

---

## Global Constraints

- Every XP value, every daily goal and every streak MUST be calculated by deterministic code. A model MUST NOT produce a number. §19, §24, §28.
- A day of the diary is a day of the user. Every boundary uses the timezone of the request, never the timezone of the server. §24.
- A rest day MUST NOT break a streak. A failed day may only be protected by a streak freeze. §9, §10.
- The users MUST NOT be shamed and MUST NOT be punished for a rest day. The copy never says "you lost your streak" without offering the recovery. §28.
- Missing data MUST stay missing: a step mission is only generated when a source of steps exists. §20, §46 of the analysis spec.
- Every endpoint MUST authenticate the caller and derive the user from the server-side session. §72 of the analysis spec.
- The public error shape is always `{ "error": { "code": "...", "message": "..." } }`.
- The thresholds live in configuration, never inside a component. §45 of the analysis spec.
- The copy lives in `@aivo/i18n`, in Vietnamese and English. The server sends a kind and its parameters, never a sentence. §19 of the analysis spec.

---

## Review Focus

1. A user who trains and logs meals on a day they never opened the app MUST still get credit for that day: the settlement generates the missions of the day from the plan and evaluates them against the recorded data. §28.
2. A planned rest day MUST keep the streak, and a rest day MUST NOT require a workout. §10.
3. A day with a failed goal MUST break the streak, unless a streak freeze is available. §24.
4. A streak freeze MUST be granted once every seven successful days and MUST NOT exceed two stored freezes. §9.
5. Two users MUST never see each other's missions: every query is scoped by the user of the session.

---

## Task 1: Shared Contracts (`packages/types`)

**Files:**
- Create: `packages/types/src/missions.ts`
- Modify: `packages/types/src/index.ts`

**Interfaces:**
- Produces: `MissionType`, `MissionDifficulty`, `MissionStatus`, `MissionSource`, `MissionKind`, `DailyMission`, `DailyProgress`, `UserStreak`, `StreakSummary`, `StreakDay`, `StreakDayState`, `StreakMilestone`, `LevelInfo`, `DailyMissionsResponse`, `StreakCalendarResponse`, `StreakDetailResponse`, `MissionsErrorCode`.

---

## Task 2: Shared Validation (`packages/validation`)

**Files:**
- Create: `packages/validation/src/missions.ts`
- Modify: `packages/validation/src/index.ts`

**Interfaces:**
- Produces: `missionsQuerySchema`, `missionsCalendarQuerySchema`, `missionsTimeZoneSchema`.

---

## Task 3: The Mission Engine (`packages/analytics`)

**Files:**
- Create: `packages/analytics/src/missions.ts`
- Create: `packages/analytics/src/missions.test.ts`
- Modify: `packages/analytics/src/index.ts`

**Interfaces:**
- Produces: `MISSION_XP`, `DAILY_GOAL_BONUS_XP`, `PERFECT_DAY_BONUS_XP`, `MISSION_TEMPLATES`, `generateMissions`, `evaluateMission`, `evaluateDay`, `summarizeProgress`, `evaluateStreakDay`, `applyStreakOutcomes`, `buildStreakCalendar`, `STREAK_MILESTONES`, `levelForXp`, `nextStreakMilestone`.

---

## Task 4: The Persistence (`apps/api`)

**Files:**
- Create: `apps/api/migrations/0006_aivo_missions.sql`
- Modify: `apps/api/src/db/types.ts`
- Create: `apps/api/src/db/repositories/mission.repository.ts`
- Modify: `apps/api/test/fakes/memory.ts`

**Interfaces:**
- Produces: `MissionRepository`, `DailyMissionRow`, `DailyProgressRow`, `UserStreakRow`.

---

## Task 5: The API Feature (`apps/api`)

**Files:**
- Create: `apps/api/src/features/missions/missions.config.ts`
- Create: `apps/api/src/features/missions/missions.errors.ts`
- Create: `apps/api/src/features/missions/missions.schemas.ts`
- Create: `apps/api/src/features/missions/missions.service.ts`
- Create: `apps/api/src/features/missions/missions.routes.ts`
- Create: `apps/api/src/features/missions/missions.routes.test.ts`
- Modify: `apps/api/src/index.ts`
- Modify: `apps/api/src/openapi/document.ts`
- Modify: `apps/api/src/middleware/error.middleware.ts`

**Interfaces:**
- Produces: `GET /missions/today`, `GET /missions/calendar`, `GET /missions/streak`, `POST /missions/:id/complete`.

---

## Task 6: The Web Widget (`apps/web`)

**Files:**
- Create: `apps/web/src/features/missions/api.ts`
- Create: `apps/web/src/features/missions/missions-widget.tsx`
- Modify: `apps/web/src/features/dashboard/dashboard-screen.tsx`
- Create: `apps/web/src/features/missions/missions-widget.test.tsx`

---

## Task 7: The Mobile Widget (`apps/mobile`)

**Files:**
- Create: `apps/mobile/src/features/missions/api.ts`
- Create: `apps/mobile/src/features/missions/hooks/use-missions.ts`
- Create: `apps/mobile/src/features/missions/components/missions-widget.tsx`
- Modify: `apps/mobile/src/features/dashboard/screens/dashboard-screen.tsx`

---

## Task 8: Localization And Documentation

**Files:**
- Create: `packages/i18n/src/dictionaries/missions.ts`
- Modify: `packages/i18n/src/dictionaries/index.ts`
- Create: `docs/features/daily-missions-streak-implementation.md`

---

## Deviations From The Spec To Record

1. The base path of the API is `/missions`, because every route of the API is mounted at the root.
2. The timezone is a query parameter (`?tz=Asia/Ho_Chi_Minh`), because AIVO does not store a timezone yet. The server never uses its own timezone. §24.
3. The weekly quests, the achievements, the challenges, the adaptive difficulty and the AI generated missions are Phase 2 and are not part of this implementation. §31.
4. The automatic completion of a mission from HealthKit or Health Connect is Phase 3; a mission whose source is a health platform is only generated when the platform is connected, and the manual completion exists for the missions that cannot be verified yet. §20, §31.
5. The push notifications are not part of this implementation: AIVO has no push infrastructure yet. The API exposes the state a notification needs, and the copy of the reminder lives in the dictionary. §27, §31.
6. A day is settled when the user comes back, not by a scheduled job: the settlement evaluates every day that ended and was not evaluated yet, using the recorded data of that day. §28.
