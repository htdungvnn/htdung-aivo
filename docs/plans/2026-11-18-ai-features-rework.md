# AI Features Rework Plan

**Goal:** the engine (`packages/analytics`) produces every plan and every
number. The AI runs only when the data it would replace does not exist yet,
and its output is stored so the same question is never paid for twice.

## Principles (agreed with the product owner, 2026-11-18)

1. **Data first, AI last.** A lookup in D1 or in a curated library always
   runs before a model. A model runs only when no sample data exists, and its
   answer is stored (marked `AI_ESTIMATED`) so the next request reads D1.
2. **The AI never produces a number.** Times, durations, calories, sets and
   reps come from the engine. The AI only picks among candidates the engine
   built and writes a short reason. An answer naming an unknown id is dropped.
3. **The AI runs only on use.** No cron. A user who does not open the screen
   costs nothing.
4. **A failure never blocks the user.** The engine result is always returned
   first; the AI refines it after the response, at most once a day.

## Steps

| # | Feature | Change |
| - | ------- | ------ |
| 1 | Session explanation | Remove `CloudflareCoachAiProvider`, `explain()` of the recommendation service and the `COACH.SIMPLE_ANSWER` policy. No route calls it. |
| 2 | Coach chat | `AI_COACH` becomes 3 questions a day for every plan during the beta (new `DAILY` window, UTC day). Short, complete answers. The context is read per topic of the question (food, training, weight), bounded. |
| 3 | Food scan | Vision names the foods and the portions only. Each name is looked up in the curated library, then in the shared `AI_ESTIMATED` foods. Only a food found nowhere goes to a text model (`NUTRITION.FOOD_TEXT_RECOGNITION`) for its nutrition per 100 g; the result is stored, shared by every user, and shown as an estimate to confirm. |
| 4 | Report (web only) | Remove the AI wording and the `AI_WEEKLY_REPORT` usage. One page `/reports` with a 7 days / 30 days switch: charts (sessions, calories vs target, protein, weight, missions) and a summary table, computed by the engine for the last 7 / 30 days. |
| 5 | Engine additions | Calories burned = MET × kg × hours, with a MET table per exercise and intensity. Exercise selection for a session from the catalog by focus, recovery and duration (sets, reps). |
| 6 | Today's schedule | The engine plans the day: workout with its exercises and its calories burned, the meals of the remaining slots from the curated library within the remaining calories and protein, the energy balance of the day. The AI runs only when the **Schedule screen** asks for it (not Home), once a day, after the response: it picks among the engine candidates and writes one reason. |
| 6a | Skip / tired / sore | `skip` with `TIRED` / `SORE` replaces the workout with a light recovery session, recalculates the calories, and makes tomorrow lighter (`SORE` avoids the muscle group). `BUSY` proposes the next free slot. No AI call. |
| 6b | Swap an exercise | `POST /schedule/items/:id/swap`: another exercise of the catalog, same muscle group, same or lower intensity. No AI call. |
| 6c | Swap a meal | Same meal slot, similar calories and protein: the curated library first, then the stored `AI_ESTIMATED` meals; the AI is called only when both are exhausted, and its meal is stored. |

Each step: test first, the checks of the affected workspaces, the
implementation note of the feature updated. No deploy and no commit without
an explicit request.

## Open points

- The `DAILY` window is UTC, like the other billing windows (`AGENTS.md`).
- The report keeps the weekly report endpoints for the history; the new page
  reads a 7 / 30 day summary endpoint.
