> [AIVO Onboarding Feature](README.md) · Part 1 of 6 · [Next →](02-body-profile.md)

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

[AIVO Onboarding Feature](README.md) · Part 1 of 6 · [Next →](02-body-profile.md)
