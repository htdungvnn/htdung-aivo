> [AIVO AI Model Routing & Cost Optimization Feature](README.md) · Part 2 of 6 · [← Previous](01-core-principle.md) · [Next →](03-coach-complex-reasoning.md)

# 11. Nutrition Image Analysis

Example:

```text
User captures meal photo
```

Required capability:

```text
VISION
```

Route:

```text
VISION_MODEL
```

Possible baseline:

```text
@cf/meta/llama-3.2-11b-vision-instruct
```

Flow:

```text
Meal Image
      ↓
Vision Model
      ↓
Food Identification
      ↓
Quantity Estimate
      ↓
Nutrition Database
      ↓
Nutrition Calculation
      ↓
User Confirmation
```

Important:

Vision AI estimates food identity and portion size.

Nutrition calculation SHOULD be deterministic after food identification.

---

# 12. Nutrition Recommendation

Example:

```text
Recommend dinner
```

Inputs:

```text
Remaining calories

Protein target

Carb target

Fat target

User preferences

Budget

Cooking time

Available ingredients

Workout schedule
```

Most filtering SHOULD happen before AI.

```text
Nutrition Database
      ↓
Constraint Filtering
      ↓
Candidate Meals
      ↓
Cheap AI Ranking
```

This reduces:

```text
Tokens

Hallucination

Cost
```

Default:

```text
CHEAP_TEXT
```

Escalate only when recommendation requirements become complex.

---

# 13. Meal Planning

Weekly meal planning is more complex.

Use:

```text
BALANCED_TEXT
```

Input SHOULD already be compact and structured:

```json
{
  "dailyCalories": 2100,
  "protein": 150,
  "budgetPerDay": 200000,
  "mealsPerDay": 3,
  "excludedFoods": ["peanut"],
  "preferences": ["Vietnamese", "Asian"]
}
```

AI SHOULD return structured output.

---

# 14. Workout Planning

Workout generation requires:

```text
Goal

Fitness Level

Equipment

Available Time

Recovery

Injuries

Workout History
```

Simple workout:

```text
CHEAP_TEXT
```

Complex multi-day planning:

```text
BALANCED_TEXT
```

Do NOT use AI for:

```text
Set counting

Rest timers

Rep tracking

Exercise state

Realtime pose calculations
```

These should run deterministically/on-device.

---

# 15. Realtime Workout Coach

Realtime exercise correction MUST NOT depend on remote LLM calls.

Use:

```text
On-Device Detection
      ↓
Exercise Formula / Rules
      ↓
Realtime Correction
      ↓
Text-To-Speech
```

Example:

```text
Knee angle invalid
      ↓
Rule Engine
      ↓
"Keep your knees aligned"
      ↓
TTS
```

AI cost:

```text
$0
```

After the workout:

```text
Raw Workout Data
      ↓
Server
      ↓
Summary
      ↓
AI Analysis if needed
```

---

# 16. Schedule Planning

Schedule should combine deterministic scheduling with AI.

Simple schedule operations:

```text
Move workout

Find free slot

Detect conflict

Create recurring reminder
```

Use:

```text
NO AI
```

Complex schedule planning:

```text
Workout
+
Nutrition
+
Sleep
+
Recovery
+
User availability
+
Goals
```

Use:

```text
BALANCED_TEXT
```

---

# 17. Schedule Replanning

Example:

```text
User skipped workout
```

Do NOT automatically call AI.

First:

```text
Rule Engine
      ↓
Find Next Available Slot
      ↓
Check Recovery
      ↓
Reschedule
```

If constraints are complicated:

```text
Rule Engine Failed
      ↓
AI Model Router
      ↓
BALANCED_TEXT
```

This dramatically reduces AI usage.

---

# 18. AI Coach

AI Coach has several task types.

Do NOT send every Coach message directly to an expensive model.

Pipeline:

```text
User Message
      ↓
Intent Classification
      ↓
Context Retrieval
      ↓
Complexity Analysis
      ↓
Model Router
```

---

# 19. Coach Intent Detection

Example:

```text
"Move my workout to tomorrow"
```

Use:

```text
CHEAP_TEXT
```

Output:

```json
{
  "intent": "RESCHEDULE_WORKOUT",
  "confidence": 0.97
}
```

Then:

```text
Schedule Engine
```

No strong LLM is required after intent detection.

---

# 20. Coach Simple Conversation

Examples:

```text
What is my workout today?

How many calories do I have left?

What should I eat tonight?
```

Use:

```text
CHEAP_TEXT
```

Most required information should already be retrieved by backend services.

AI primarily converts structured data into natural language.

---

[AIVO AI Model Routing & Cost Optimization Feature](README.md) · Part 2 of 6 · [← Previous](01-core-principle.md) · [Next →](03-coach-complex-reasoning.md)
