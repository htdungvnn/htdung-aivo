# AIVO Onboarding Feature

> Status: Implemented
> The endpoints the Worker serves: [`docs/features/api-reference.md`](./api-reference.md#61-the-endpoints-of-the-api)

## 1. Overview

AIVO onboarding collects the minimum information required to understand the user and create an initial personalized wellness plan.

Onboarding is available after the user's first successful authentication.

Supported clients:

```text
apps/mobile
apps/web
```

Backend:

```text
apps/api
Hono
Cloudflare Workers
```

The primary onboarding flow is designed **mobile-first**.

Web must support the same core information and account state, but the interaction may adapt to larger screens.

---

# 2. Product Goal

The onboarding flow should answer:

```text
WHO ARE YOU?
      ↓
WHAT DO YOU WANT?
      ↓
WHERE ARE YOU NOW?
      ↓
HOW DO YOU LIVE?
      ↓
HOW DO YOU WANT TO TRAIN?
      ↓
HOW DO YOU WANT TO EAT?
      ↓
WHAT CAN AIVO REALISTICALLY ASK FROM YOU?
      ↓
CREATE INITIAL PLAN
```

The result should provide enough information to initialize:

```text
User Profile
Fitness Goal
Body Profile
Activity Profile
Workout Preferences
Nutrition Preferences
Lifestyle Profile
Initial AIVO Plan
```

---

# 3. Design Principles

Onboarding must feel like:

```text
AIVO learning about you
```

not:

```text
User filling out a medical form
```

Design direction:

```text
Conversational
Personal
Progressive
Low cognitive load
One decision at a time
Mobile-first
Fast
Transparent
```

Avoid placing 20 inputs on one page.

Prefer:

```text
one question
or
one closely related group
per step
```

---

# 4. Target Completion Time

Target:

```text
3-5 minutes
```

Target number of primary screens:

```text
8-12
```

Do not optimize for minimum screen count.

Optimize for:

```text
clarity
+
low mental effort
+
useful personalization
```

---

# 5. Entry Condition

User reaches onboarding after:

```text
Authentication
      ↓
Session created
      ↓
GET current user
      ↓
onboardingCompleted = false
      ↓
Onboarding
```

Returning user:

```text
onboardingCompleted = true
      ↓
Home
```

Do not determine onboarding state purely from local client storage.

The server must remain authoritative.

---

# 6. Overall Flow

Recommended initial flow:

```text
Welcome
   ↓
Primary Goal
   ↓
Basic Profile
   ↓
Body Profile
   ↓
Activity Level
   ↓
Workout Preferences
   ↓
Nutrition Preferences
   ↓
Lifestyle / Schedule
   ↓
Review
   ↓
Generate Initial Plan
   ↓
Plan Ready
   ↓
Home
```

---

# 7. Step Progress

Display progress without making onboarding feel long.

Example:

```text
←                         Step 3 of 8

━━━━━━━━━━━━━━░░░░░░░░
```

Alternative visual:

```text
● ● ● ○ ○ ○ ○ ○
```

Prefer a subtle progress bar over many labeled steps on Mobile.

Users should understand:

```text
where they are
+
that the flow has an end
```

---

# 8. Welcome Screen

Purpose:

Explain why AIVO asks questions.

Example:

```text
┌─────────────────────────────────┐
│                                 │
│             AIVO                │
│                                 │
│       Let's build a plan        │
│       around your life.         │
│                                 │
│  AIVO will ask about your       │
│  goals, lifestyle, nutrition    │
│  and training preferences.      │
│                                 │
│  It takes about 3-5 minutes.    │
│                                 │
│  [ Let's get started ]          │
│                                 │
└─────────────────────────────────┘
```

CTA:

```text
Let's get started
```

Avoid:

```text
Start questionnaire
```

---

# 9. Primary Goal

Question:

```text
What's your main goal right now?
```

Options:

```text
Lose fat

Build muscle

Improve fitness

Maintain my health

Build healthier habits
```

UI:

```text
┌──────────────────────────────────┐
│                                  │
│ What's your main goal?           │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ ↓ Lose fat                  │ │
│ └──────────────────────────────┘ │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ ↑ Build muscle              │ │
│ └──────────────────────────────┘ │
│                                  │
│ ┌──────────────────────────────┐ │
│ │  Improve fitness            │ │
│ └──────────────────────────────┘ │
│                                  │
│ ┌──────────────────────────────┐ │
│ │  Maintain my health         │ │
│ └──────────────────────────────┘ │
│                                  │
│ ┌──────────────────────────────┐ │
│ │  Build healthier habits     │ │
│ └──────────────────────────────┘ │
│                                  │
│                     [ Continue ] │
│                                  │
└──────────────────────────────────┘
```

Initial version:

```text
single primary goal
```

Multiple goals may be supported later if the planning model requires them.

---

# 10. Basic Profile

Collect only information that has a defined personalization purpose.

Suggested fields:

```text
Date of birth or age range
Sex-based physiological input if required by the selected nutrition model
Country/region
Preferred units
```

Do not request demographic information merely because it is common in fitness applications.

Every collected field must have a documented use.

---

# 11. Age

Prefer date of birth only if an exact date is genuinely required.

Otherwise use age.

Example:

```text
How old are you?

         28

[-]             [+]

We use this to improve your
nutrition and activity estimates.
```

Validation:

```text
Define supported age range in product requirements.

Do not silently accept unsupported ages.
```

AIVO should not claim that age calculations are medical assessments.

---

# 12. Physiological Input

If the nutrition/energy calculation requires a sex-based physiological parameter, explain its purpose clearly.

Example:

```text
Which physiological profile should
AIVO use for energy calculations?

○ Female
○ Male

Why we ask
```

If the selected calculation model does not require this input, do not collect it.

Do not use this value to infer identity or personalize unrelated product content.

---

# 13. Units

Question:

```text
Which units do you prefer?
```

Options:

```text
Metric

kg
cm
km
```

and:

```text
Imperial

lb
ft/in
mi
```

For Vietnam-first onboarding:

```text
Metric
```

may be the default.

The user must be able to change units later.

---

# 14. Body Profile

Collect:

```text
Height
Current weight
```

Optional based on goal:

```text
Target weight
```

UI example:

```text
Tell us where you're starting.

Height

        172 cm

Weight

        78 kg


            [ Continue ]
```

Do not make weight visually dominant.

AIVO is broader than weight loss.

---

# 15. Target Weight

Only show this question when relevant.

For example:

```text
Lose fat
Build muscle if weight target is useful
```

Question:

```text
Do you have a target weight?
```

Options:

```text
Yes

Not sure yet
```

If yes:

```text
72 kg
```

Allow:

```text
Skip / Not sure
```

Do not force users to invent a target.

---

# 16. Activity Level

Question:

```text
What does a normal day look like?
```

Options should use concrete descriptions rather than vague labels.

Example:

```text
Mostly sitting

Desk work and little daily movement.


Lightly active

Some walking or standing during the day.


Active

Regular movement throughout most days.


Very active

Physical work or high daily activity.
```

Avoid presenting only:

```text
Sedentary
Light
Moderate
Very Active
```

without explanation.

---

# 17. Training Experience

Question:

```text
How experienced are you with training?
```

Options:

```text
I'm just starting

I've trained occasionally

I train regularly

I'm experienced
```

This information may influence:

```text
exercise complexity
volume
instructions
progression
```

---

# 18. Workout Location

Question:

```text
Where do you usually want to train?
```

Allow multiple selections if the planning engine supports them.

Options:

```text
Gym

Home

Outdoors

No preference
```

---

# 19. Available Equipment

Only ask if exercise planning uses the information.

Example options:

```text
Full gym

Dumbbells

Resistance bands

Bodyweight only

Cardio equipment

Other
```

For:

```text
Full gym
```

detailed equipment selection should generally be unnecessary during initial onboarding.

Keep onboarding short.

---

# 20. Workout Frequency

Question:

```text
How many days can you realistically train each week?
```

Control:

```text
1  2  3  [4]  5  6  7
```

Supporting copy:

```text
Choose what fits your real schedule,
not your perfect week.
```

This is an important AIVO principle.

Prefer sustainable targets over maximum effort.

---

# 21. Workout Duration

Question:

```text
How much time do you usually have?
```

Options:

```text
20 min

30 min

45 min

60 min

60+ min
```

Example:

```text
How much time do you have
for most workouts?

[ 20 ] [ 30 ] [ 45 ]

[ 60 ] [ 60+ ]

Most days, 45 minutes

            [ Continue ]
```

---

# 22. Workout Preferences

Optional initial preferences:

```text
Strength training

Cardio

Walking

Running

Mobility

Mixed
```

Do not create a long list of sports unless AIVO actually supports planning for them.

---

# 23. Nutrition Introduction

Transition screen:

```text
Training is only part
of your plan.

Let's make nutrition work
with your real life.
```

CTA:

```text
Continue
```

This creates a natural transition instead of abruptly switching questionnaire topics.

---

# 24. Nutrition Style

Question:

```text
How do you prefer to eat?
```

Options may include:

```text
No specific preference

Balanced

High protein

Vegetarian

Vegan
```

Only expose dietary modes AIVO can actually support.

Do not list unsupported nutrition strategies for the sake of variety.

---

# 25. Vietnamese Food Context

Because AIVO is Vietnam-first:

Question:

```text
What does eating normally look like for you?
```

Potential choices:

```text
Mostly Vietnamese meals

A mix of Vietnamese and international food

I cook most meals

I eat out often
```

This can later help:

```text
food suggestions
meal planning
tracking experience
```

But only collect it if the product actually uses the value.

---

# 26. Food Restrictions

Question:

```text
Anything AIVO should avoid?
```

Categories:

```text
Allergies

Dietary restrictions

Foods I avoid
```

This information requires careful handling.

Do not imply AIVO can medically validate allergies.

Example warning where appropriate:

```text
Always verify ingredients yourself when
managing a serious food allergy.
```

---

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

# 41. Save Onboarding

```http
PUT /onboarding
```

Example:

```json
{
  "primaryGoal": "LOSE_FAT",
  "units": "METRIC",
  "height": 172,
  "weight": 78,
  "activityLevel": "LIGHTLY_ACTIVE",
  "trainingExperience": "INTERMEDIATE",
  "workoutDaysPerWeek": 4,
  "workoutDurationMinutes": 45
}
```

Server must validate values.

Client-provided data must not be trusted simply because it came from an authenticated user.

---

# 42. Complete Onboarding

```http
POST /onboarding/complete
```

Conceptual server flow:

```text
Authenticate
   ↓
Load onboarding data
   ↓
Validate required data
   ↓
Create normalized profile
   ↓
Generate initial plan
   ↓
Persist plan
   ↓
Mark onboarding completed
   ↓
Return summary
```

The operation should be designed to safely handle retries.

Avoid creating duplicate initial plans if the same request is submitted twice.

---

# 43. API Architecture

Backend direction:

```text
onboarding route
     ↓
authentication middleware
     ↓
validation
     ↓
OnboardingService
     ↓
ProfileService
     ↓
PlanGenerationService
     ↓
repositories
```

Routes must remain thin.

Do not generate fitness or nutrition plans directly inside route handlers.

---

# 44. Validation

Validate on both:

```text
Client
+
Server
```

Client validation is UX.

Server validation is security and data integrity.

Examples:

```text
height within supported model range
weight within supported model range
training days 1-7
workout duration supported
known enum values only
string lengths bounded
```

Exact supported physiological ranges must be defined by product/planning requirements.

Do not invent clinical cutoffs.

---

# 45. Mobile UX

Mobile is the primary onboarding experience.

Use:

```text
one primary question per screen
large selection cards
large touch targets
persistent Continue CTA
keyboard-aware layout
visible progress
smooth forward/back navigation
```

Typical layout:

```text
┌───────────────────────────┐
│ ←           Step 4 of 8   │
│ ━━━━━━━━━░░░░░░░░░░       │
│                           │
│ Question                  │
│                           │
│ Supporting text           │
│                           │
│ [       Option       ]    │
│                           │
│ [       Option       ]    │
│                           │
│                           │
│                           │
│ [       Continue     ]    │
└───────────────────────────┘
```

Continue button can remain near the bottom while respecting safe areas and keyboards.

---

# 46. Web UX

Do not simply stretch the mobile form across desktop width.

Recommended desktop layout:

```text
┌─────────────────────────────────────────────────────────┐
│ AIVO                                       Step 4 of 8  │
│                                                         │
│ ┌─────────────────────┐   ┌──────────────────────────┐ │
│ │                     │   │                          │ │
│ │ Context / visual    │   │ Question                 │ │
│ │                     │   │                          │ │
│ │ Why AIVO asks       │   │ Options                  │ │
│ │ this                │   │                          │ │
│ │                     │   │                          │ │
│ └─────────────────────┘   │            Continue →   │ │
│                           └──────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

Keep the user's attention on one decision.

---

# 47. Visual Design

Use the same AIVO visual language as the Landing Page:

```text
Background       #F7F8F3
Surface          #FFFFFF
Primary          #173B32
Accent           #B7F34A
Text             #14201C
Muted            #66736D
Soft Green       #E7F3E6
```

Use:

```text
large typography
clear selected states
limited imagery
subtle transitions
intentional whitespace
```

Avoid:

```text
dense forms
medical-looking tables
excessive illustrations
generic AI gradients
gamified pressure
```

---

# 48. Interaction States

Every selectable control should support:

```text
default
hover - Web
focus
selected
disabled
error
```

Example:

```text
Default

┌──────────────────────────┐
│ Gym                      │
└──────────────────────────┘


Selected

┌──────────────────────────┐
│ ✓ Gym                    │
│ background: soft green   │
└──────────────────────────┘
```

Do not communicate selected state through color alone.

---

# 49. Error Handling

Network failure:

```text
We couldn't save your answer.

Your progress is still here.

[ Try again ]
```

Plan generation failure:

```text
We couldn't finish your plan yet.

Your answers have been saved.

[ Try again ]
```

Do not force users to repeat completed onboarding because one API call fails.

---

# 50. Privacy

Onboarding collects personal wellness information.

Treat as sensitive:

```text
age
height
weight
goals
diet preferences
activity
sleep
fitness information
```

Requirements:

```text
HTTPS
authenticated API
authorization
no sensitive values in unnecessary logs
data minimization
clear reason for sensitive questions
```

Do not include detailed onboarding answers in analytics events.

Analytics may use controlled categories where appropriate.

---

# 51. Health Safety

AIVO onboarding is for:

```text
fitness
nutrition
wellness
habit planning
```

It is not medical diagnosis.

Do not infer:

```text
disease
medical condition
mental health condition
eating disorder
pregnancy
medical fitness clearance
```

from onboarding answers.

Health conditions requiring dedicated handling should be designed as a separate reviewed feature rather than casually added to general onboarding.

---

# 52. Accessibility

Required:

```text
keyboard support
screen-reader labels
visible focus
large touch targets
clear selected states
sufficient contrast
errors not represented by color alone
logical heading structure
reduced-motion support
```

Selection cards on Web must be operable without a mouse.

---

# 53. Analytics

Useful high-level events:

```text
onboarding_started

onboarding_step_completed

onboarding_resumed

onboarding_completed

onboarding_failed
```

Avoid sending raw sensitive responses into analytics.

Example preferred event:

```json
{
  "event": "onboarding_step_completed",
  "step": "WORKOUT_FREQUENCY"
}
```

Avoid:

```json
{
  "weight": 78,
  "targetWeight": 70,
  "sleep": 5
}
```

unless a separately approved analytics policy explicitly requires and protects such data.

---

# 54. Exit Handling

If the user attempts to leave:

```text
Answers already saved?
      ↓
YES
→ allow exit

Unsaved answer?
      ↓
save draft
→ exit
```

Avoid manipulative confirmation dialogs.

Example:

```text
Your progress is saved.
You can continue anytime.
```

---

# 55. Editing After Onboarding

Onboarding answers should not become permanently locked.

Relevant profile values should later be editable from:

```text
Profile
Settings
Goals
Plan preferences
```

Changing important planning inputs may require plan recalculation.

That recalculation behavior should be defined by the relevant planning feature rather than hidden inside profile editing.

---

# 56. Suggested Mobile Structure

```text
apps/mobile/src/features/onboarding/
├── screens/
├── components/
├── hooks/
├── api/
├── validation/
├── onboarding.types.ts
└── onboarding.store.ts
```

If Expo Router is used, route files should follow the repository's existing route structure.

Do not introduce a second navigation architecture.

---

# 57. Suggested Web Structure

```text
apps/web/src/features/onboarding/
├── components/
├── hooks/
├── api/
├── validation/
└── onboarding.types.ts
```

Actual routes must follow the existing Next.js structure.

---

# 58. Shared Contracts

Where appropriate:

```text
packages/types
packages/validation
```

may contain:

```text
Goal
ActivityLevel
TrainingExperience
WorkoutLocation
Request/response contracts
Validation schemas
```

Do not put React components or server database models into general shared contract packages.

---

# 59. Testing

## Unit Tests

Test:

```text
step validation
conditional-step logic
progress calculation
unit conversions
profile normalization
completion validation
```

## API Tests

Test:

```text
unauthenticated request rejected

load onboarding

save onboarding

resume onboarding

invalid input rejected

complete onboarding

duplicate completion request

plan-generation failure

completed user behavior
```

## Web

Use Playwright for at least:

```text
new user
→ onboarding
→ complete required steps
→ review
→ generate plan
→ plan ready
→ Home
```

Also test:

```text
back navigation

refresh/resume

validation

network/API failure

authenticated completed user bypasses onboarding
```

## Mobile

Verify:

```text
keyboard behavior
safe areas
back navigation
state restoration
orientation policy if supported
small-screen layout
iOS
Android
```

---

# 60. Onboarding State Machine

Conceptual state:

```text
NOT_STARTED
     ↓
IN_PROGRESS
     ↓
READY_TO_COMPLETE
     ↓
GENERATING_PLAN
     ↓
COMPLETED
```

Failure does not destroy progress:

```text
GENERATING_PLAN
     ↓
FAILED
     ↓
retry
     ↓
GENERATING_PLAN
```

Use explicit state rather than trying to infer every state from missing fields.

---

# 61. Initial Plan Boundary

Onboarding gathers inputs.

Plan generation owns calculation and recommendation logic.

Keep the boundary:

```text
Onboarding
     ↓
Normalized User Profile
     ↓
Plan Generation
     ↓
Initial Plan
```

Do not scatter calorie calculations, workout generation, or AI prompting across onboarding UI components.

---

# 62. Out of Scope

Initial onboarding does NOT need:

```text
medical diagnosis
medical history questionnaire
wearable connection
Apple Health integration
Google Health Connect integration
full meal planning
AI chat conversation
progress photos
subscriptions/payment
advanced body composition
social/community features
full equipment inventory
```

These should be separate features when needed.

---

# 63. Acceptance Criteria

## Entry

- [ ] Newly authenticated user with incomplete onboarding enters onboarding.
- [ ] Completed user goes to the main application.
- [ ] Server is authoritative for completion status.

## Goals

- [ ] User can select a primary goal.
- [ ] Goal is persisted.
- [ ] Unsupported values are rejected by the server.

## Profile

- [ ] Required planning inputs can be entered.
- [ ] Units are supported correctly.
- [ ] Client and server validate values.
- [ ] Optional inputs can be skipped.

## Activity

- [ ] User can select an activity level.
- [ ] Each level has understandable language.

## Training

- [ ] User can select experience level.
- [ ] User can select available training days.
- [ ] User can select typical workout duration.
- [ ] Supported workout environment/preferences can be selected.

## Nutrition

- [ ] Supported food preferences can be selected.
- [ ] Vietnam-first food context can be represented where used by the product.
- [ ] Dietary restriction input does not imply medical validation.

## Persistence

- [ ] Progress survives normal navigation.
- [ ] Refresh/relaunch does not unnecessarily restart onboarding.
- [ ] Existing draft can be resumed.
- [ ] API failure does not erase entered information.

## Review

- [ ] User sees a summary before completion.
- [ ] Relevant answers can be edited.

## Completion

- [ ] Required data is server validated.
- [ ] Initial plan generation is invoked.
- [ ] Duplicate submission does not create duplicate plans.
- [ ] Completion is set only after successful required operations.
- [ ] User reaches Plan Ready.
- [ ] User can continue into Home.

## Security & Privacy

- [ ] Onboarding APIs require authentication.
- [ ] User can only access their own onboarding state.
- [ ] Sensitive onboarding answers are not unnecessarily logged.
- [ ] Raw sensitive answers are not sent to generic analytics events.

## UI

- [ ] Mobile flow is responsive.
- [ ] Web flow is responsive.
- [ ] Loading states exist.
- [ ] Error states exist.
- [ ] Selected states are accessible.
- [ ] Keyboard navigation works on Web.
- [ ] Relevant screen-reader labels exist.

---

# 64. Implementation Workflow

Follow:

```text
AGENTS.md
```

For UI:

```text
Read this feature
      ↓
Inspect existing design system
      ↓
frontend-design
      ↓
writing-plans
      ↓
test-driven-development
      ↓
executing-plans
      ↓
verification-before-completion
```

Use:

```text
Context7
```

for current Expo, React Native, Next.js, Hono, validation, and related library documentation when required.

Use:

```text
Playwright
```

for Web onboarding-flow verification.

Use:

```text
Chrome DevTools
```

for Web console, network, rendering, accessibility, and performance investigation.

Use Cloudflare MCP only when onboarding implementation actually requires Cloudflare infrastructure or configuration.

Do not invoke every MCP automatically.

---

# 65. Definition of Done

Onboarding is complete when:

```text
Authentication
      ↓
New User
      ↓
Onboarding
      ↓
Goal
      ↓
Profile
      ↓
Body
      ↓
Activity
      ↓
Training
      ↓
Nutrition
      ↓
Lifestyle
      ↓
Review
      ↓
Initial Plan Generation
      ↓
Plan Ready
      ↓
Home
```

and:

- [ ] server-side completion state works;
- [ ] draft/resume behavior works;
- [ ] required validation works;
- [ ] conditional steps work;
- [ ] plan completion is retry-safe;
- [ ] no duplicate plan is generated from repeated completion;
- [ ] relevant unit tests pass;
- [ ] API tests pass;
- [ ] Web flow passes relevant Playwright tests;
- [ ] Mobile flow is verified on supported targets;
- [ ] lint passes;
- [ ] typecheck passes;
- [ ] relevant builds pass;
- [ ] accessibility checks pass;
- [ ] no blocking browser errors remain;
- [ ] sensitive onboarding information is not exposed through logs;
- [ ] final implementation matches this specification.
