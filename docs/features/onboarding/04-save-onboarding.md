> [AIVO Onboarding Feature](README.md) · Part 4 of 6 · [← Previous](03-lifestyle.md) · [Next →](05-exit-handling.md)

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

[AIVO Onboarding Feature](README.md) · Part 4 of 6 · [← Previous](03-lifestyle.md) · [Next →](05-exit-handling.md)
