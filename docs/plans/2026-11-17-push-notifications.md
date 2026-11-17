# Push notifications — implementation plan

> Spec: `docs/features/push-notifications.md`
> Starts once the decisions of §9 of the spec are made.

| # | Step | Files | Verification |
| - | ---- | ----- | ------------ |
| 1 | Shared contracts and validation: categories, preferences, device registration | `packages/types/src/notifications.ts`, `packages/validation/src/notifications.ts` | unit tests |
| 2 | Deterministic rules: due slots per timezone, daily cap, quiet hours, conditions | `packages/analytics/src/notifications.ts` | unit tests (no clock, no DB) |
| 3 | Copy of every category, `vi` and `en` | `packages/i18n/src/dictionaries/notifications.ts` | dictionary test |
| 4 | Migration `0012_aivo_notifications.sql` and repository | `apps/api/migrations`, `apps/api/src/db/repositories/notification.repository.ts` | `db:migrate:local` |
| 5 | Routes `/notifications/devices`, `/notifications/preferences` | `apps/api/src/features/notifications/*` | route tests, OpenAPI |
| 6 | Sender and receipts, Expo Push client, Cron Trigger | `apps/api/src/features/notifications/sender.ts`, `wrangler` `triggers.crons`, `scheduled` handler in `index.ts` | tests with a fake push client; idempotency test |
| 7 | Mobile: `npx expo install expo-notifications expo-device`, config plugin, EAS `projectId` | `apps/mobile/app.json`, `package.json` | `expo-doctor` |
| 8 | Mobile: permission pre-prompt, registration on launch, removal on sign-out, deep link on tap | `apps/mobile/src/features/notifications/*`, `_layout.tsx`, `use-auth` | unit tests; simulator (iOS 16+ simulators receive pushes) |
| 9 | Mobile: Cài đặt → Thông báo reads and writes the server preferences | `features/profile/screens/notifications-screen.tsx`, `packages/settings-content` | tests; simulator |
| 10 | Docs: implementation note, `api-reference.md`, `AGENTS.md` table | `docs/features/push-notifications-implementation.md` | review |

Rebuild needed after step 7 (native module). Steps 1–6 need no credentials
and can be built and tested first; steps 7–9 need the EAS project and the
APNs / FCM credentials of §9.
