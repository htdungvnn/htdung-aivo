> [AIVO Onboarding Feature](README.md) · Part 3 of 6 · [← Previous](02-body-profile.md) · [Next →](04-save-onboarding.md)

# 27. Lifestyle

The goal is to understand realistic planning constraints.

Possible inputs:

```text
Typical sleep
Daily schedule
Training availability
Daily movement
```

Do not turn onboarding into a lifestyle survey.

Prioritize parameters that directly affect the initial plan.

---

# 28. Typical Sleep

Question:

```text
How much do you usually sleep?
```

Options:

```text
Less than 5 hours

5-6 hours

6-7 hours

7-8 hours

8+ hours
```

AIVO may use this as context for recovery-related suggestions.

Do not interpret sleep responses as medical diagnosis.

---

# 29. Schedule

Question:

```text
When does training usually fit best?
```

Options:

```text
Morning

Midday

Evening

It changes
```

If AIVO does not use workout timing in the first planning engine, defer this question.

---

# 30. Review Screen

Before generating the plan:

```text
Here's what we've learned.
```

Example:

```text
┌─────────────────────────────────┐
│ YOUR GOAL                       │
│ Lose fat                    Edit│
│                                 │
│ YOUR START                      │
│ 172 cm · 78 kg              Edit│
│                                 │
│ TRAINING                        │
│ Gym · 4 days · 45 min       Edit│
│                                 │
│ EXPERIENCE                      │
│ Intermediate                Edit│
│                                 │
│ NUTRITION                       │
│ Balanced · Vietnamese meals Edit│
│                                 │
│      [ Build my plan ]          │
└─────────────────────────────────┘
```

Users must be able to correct incorrect answers before plan generation.

---

# 31. Generate Plan

Primary CTA:

```text
Build my plan
```

Flow:

```text
Review
   ↓
Submit onboarding
   ↓
API validates input
   ↓
Persist profile
   ↓
Generate initial plan
   ↓
Mark onboarding completed
   ↓
Return plan
```

Do not set:

```text
onboardingCompleted = true
```

before all required server operations succeed.

---

# 32. Plan Generation Loading

Do not use only a spinner.

Use meaningful status copy.

Example:

```text
Building your plan...

✓ Understanding your goals

✓ Setting your daily targets

● Preparing your training plan

○ Personalizing nutrition
```

Avoid fake progress percentages unless progress can actually be measured.

Example layout:

```text
┌────────────────────────────────┐
│                                │
│       Building your plan       │
│                                │
│                ●               │
│                                │
│ ✓ Goals                        │
│ ✓ Daily targets                │
│ ● Training                     │
│ ○ Nutrition                    │
│                                │
│ This should only take a moment │
│                                │
└────────────────────────────────┘
```

---

# 33. Plan Ready

Success screen:

```text
YOUR PLAN IS READY.
```

Example:

```text
┌─────────────────────────────────┐
│                                 │
│       Your plan is ready.       │
│                                 │
│          THIS WEEK              │
│                                 │
│      4 workouts                 │
│      45 min average             │
│                                 │
│       DAILY TARGET              │
│                                 │
│      Nutrition target           │
│      Movement goal              │
│                                 │
│     [ See today's plan ]        │
│                                 │
└─────────────────────────────────┘
```

Do not display fabricated targets before the real planning engine produces them.

---

# 34. Completion

After successful onboarding:

```text
onboardingCompleted = true
```

Then:

```text
Plan Ready
   ↓
Today's Plan / Home
```

Subsequent application launches:

```text
authenticated
+
onboardingCompleted
   ↓
Home
```

---

# 35. Save Progress

Users should not lose all onboarding work because of:

```text
app background
browser refresh
temporary network failure
accidental navigation
```

Recommended architecture:

```text
Local draft
+
Server-side onboarding draft
```

for longer-lived progress where appropriate.

At minimum, preserve completed values locally during the active onboarding session.

For multi-device continuation, prefer server-side draft state.

---

# 36. Resume Onboarding

If an authenticated user has:

```text
onboardingCompleted = false
```

and an existing draft:

```text
Login
  ↓
Load onboarding state
  ↓
Resume from first incomplete required step
```

Do not automatically restart from the beginning.

---

# 37. Skip Behavior

Not every question should be required.

Classify inputs:

```text
Required
Optional
Conditional
```

Example:

```text
Primary goal       Required
Height             Required if planning model requires it
Weight             Required if planning model requires it
Activity           Required
Training days      Required for workout plan

Target weight      Optional / conditional
Workout time       Optional depending on engine
Food preferences   Optional
```

Do not force optional data purely to make the profile appear complete.

---

# 38. Data Model

Conceptual onboarding profile:

```ts
type OnboardingProfile = {
  primaryGoal: Goal;

  age?: number;

  physiologicalProfile?: string;

  units: "metric" | "imperial";

  height?: number;
  weight?: number;
  targetWeight?: number;

  activityLevel?: ActivityLevel;

  trainingExperience?: TrainingExperience;

  workoutLocations?: WorkoutLocation[];

  availableEquipment?: Equipment[];

  workoutDaysPerWeek?: number;

  workoutDurationMinutes?: number;

  workoutPreferences?: WorkoutPreference[];

  nutritionStyle?: NutritionStyle;

  foodContext?: FoodContext;

  dietaryRestrictions?: string[];

  typicalSleepHours?: SleepRange;

  preferredTrainingTime?: TrainingTime;

  onboardingCompleted: boolean;
};
```

This is conceptual.

Use shared domain types and database conventions already established in the repository.

Do not copy this type blindly if the repository's data model differs.

---

# 39. API

Suggested endpoints:

```text
GET  /onboarding
PUT  /onboarding
POST /onboarding/complete
```

Alternative step-based persistence may be used if it better matches the existing architecture.

---

# 40. Get Onboarding State

```http
GET /onboarding
```

Conceptual response:

```json
{
  "status": "IN_PROGRESS",
  "currentStep": "WORKOUT_FREQUENCY",
  "profile": {
    "primaryGoal": "LOSE_FAT",
    "units": "METRIC"
  }
}
```

Possible status:

```text
NOT_STARTED
IN_PROGRESS
GENERATING_PLAN
COMPLETED
```

---

[AIVO Onboarding Feature](README.md) · Part 3 of 6 · [← Previous](02-body-profile.md) · [Next →](04-save-onboarding.md)
