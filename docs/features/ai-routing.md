# AIVO AI Model Routing & Cost Optimization Feature

> Status: Phase 1 implemented
> The routing package and the registry exist (`packages/ai` and
> `apps/api/src/features/ai/`), the model identifiers live in one file, and
> every feature that needs an inference goes through the router. The usage
> of the inferences is recorded in D1.
> Implementation notes: [`docs/features/ai-routing-implementation.md`](./ai-routing-implementation.md)
> Implementation plan: [`docs/plans/2026-11-15-ai-routing.md`](../plans/2026-11-15-ai-routing.md)

## 1. Overview

AIVO should NOT use one AI model for every feature.

Different features have different requirements:

- Text generation
- Reasoning
- Structured JSON generation
- Nutrition analysis
- Schedule planning
- Image understanding
- Embeddings
- Classification
- Safety
- AI Coach conversations

The goal is:

> Use the cheapest model that can reliably complete each task.

AIVO should dynamically route AI requests based on:

```text
Feature
+
Task Type
+
Required Capability
+
Complexity
+
Input Modality
+
Quality Requirement
+
Latency Requirement
+
Estimated Cost
      ↓
Model Router
      ↓
Cheapest Suitable Model
```

Primary inference platform:

```text
Cloudflare Workers AI
```

Cloudflare currently provides a free allocation of:

```text
10,000 Neurons / day
```

Usage above the free allocation on Workers Paid is:

```text
$0.011 / 1,000 Neurons
```

Model prices change over time, so prices MUST NOT be hardcoded into business logic.

---

# 2. Core Principle

The system should follow:

```text
Cheapest
   ↓
Capable
   ↓
Reliable
   ↓
Fast
```

NOT:

```text
Most Powerful Model
        ↓
Use Everywhere
```

For example:

```text
Simple classification
→ Small model

Simple structured extraction
→ Small model

Schedule adjustment
→ Small / medium model

Complex weekly planning
→ Medium model

Vision nutrition analysis
→ Vision model

Embedding
→ Embedding model

Complex AI Coach reasoning
→ Strong reasoning model
```

---

# 3. Architecture

```text
                    AIVO Feature
                         │
                         ▼
                    AI Request
                         │
                         ▼
                  AI Gateway Layer
                         │
                         ▼
                    Model Router
                         │
         ┌───────────────┼───────────────┐
         │               │               │
         ▼               ▼               ▼
   Task Detection   Complexity     Capability
                                         │
                                         ▼
                                  Candidate Models
                                         │
                                         ▼
                                   Cost Ranking
                                         │
                                         ▼
                              Cheapest Suitable Model
                                         │
                                         ▼
                                     Execute
                                         │
                        ┌────────────────┴───────────────┐
                        │                                │
                      Success                          Failure
                        │                                │
                        ▼                                ▼
                     Result                       Fallback Model
```

---

# 4. AI Model Router

Create a centralized component:

```text
AIModelRouter
```

Responsibilities:

- Select model
- Validate model capability
- Estimate cost
- Apply feature policy
- Execute fallback
- Track usage
- Track model quality
- Track latency
- Prevent expensive models from being used unnecessarily

Every AIVO feature SHOULD access AI through the router.

Do NOT:

```text
Nutrition
→ Direct model call

Schedule
→ Direct model call

Coach
→ Direct model call
```

Use:

```text
Nutrition ─┐
Schedule  ─┤
Coach     ─┤
Analysis  ─┤
Workout   ─┼──→ AI Model Router
Mission   ─┤
Search    ─┤
           │
           └──→ Cloudflare Workers AI
```

---

# 5. Model Registry

Maintain a central registry.

Example:

```ts
type AIModelConfig = {
  id: string;

  provider: "CLOUDFLARE";

  capabilities: string[];

  inputModality: string[];
  outputModality: string[];

  inputCostPerMillion?: number;
  outputCostPerMillion?: number;

  maxContext?: number;

  supportsJson: boolean;
  supportsVision: boolean;
  supportsReasoning: boolean;

  enabled: boolean;

  priority: number;
};
```

Example conceptual registry:

```ts
const AI_MODELS = {
  FAST_TEXT: {
    id: "@cf/meta/llama-3.2-1b-instruct",

    capabilities: ["TEXT", "CLASSIFICATION", "EXTRACTION", "SIMPLE_JSON"],
  },

  BALANCED_TEXT: {
    id: "@cf/meta/llama-3.2-3b-instruct",

    capabilities: ["TEXT", "JSON", "PLANNING", "GENERAL_REASONING"],
  },

  VISION: {
    id: "@cf/meta/llama-3.2-11b-vision-instruct",

    capabilities: ["TEXT", "VISION", "IMAGE_ANALYSIS"],
  },
};
```

Model IDs MUST be isolated inside configuration.

Feature code SHOULD NOT know the actual provider model ID.

---

# 6. Cost-First Routing

Routing algorithm:

```text
Receive Request
      ↓
Identify Required Capabilities
      ↓
Remove Unsupported Models
      ↓
Remove Disabled Models
      ↓
Check Context Requirement
      ↓
Check Modality
      ↓
Check Quality Threshold
      ↓
Rank Remaining Models By Cost
      ↓
Select Cheapest
      ↓
Execute
```

Conceptually:

```ts
candidates
  .filter(supportsCapabilities)
  .filter(supportsModality)
  .filter(supportsContext)
  .filter(meetsQualityRequirement)
  .filter((model) => model.enabled)
  .sort(byEstimatedCost);
```

---

# 7. Current Low-Cost Cloudflare Baseline

Current Cloudflare pricing makes small models particularly attractive for frequent AIVO tasks.

Example:

```text
Llama 3.2 1B Instruct

Input
~$0.027 / 1M tokens

Output
~$0.201 / 1M tokens
```

This makes it appropriate for high-volume simple tasks such as:

```text
Classification

Intent detection

Simple extraction

Basic JSON transformation

Simple recommendation ranking
```

AIVO SHOULD periodically refresh model pricing because Cloudflare may introduce newer models that are cheaper or better.

---

# 8. Feature-Level Model Strategy

Recommended routing:

```text
Feature
                    ↓
Task
                    ↓
Default Tier
```

---

## 8.1 Authentication

AI requirement:

```text
NONE
```

Do NOT use AI for:

```text
Login

OTP

Session

Token validation

Email verification

Authorization
```

Cost:

```text
$0 AI cost
```

---

# 9. Onboarding

Tasks:

```text
Understand user goals

Normalize user preferences

Generate initial summary

Extract structured information
```

Default:

```text
CHEAP_TEXT
```

Recommended starting model:

```text
@cf/meta/llama-3.2-1b-instruct
```

Escalation:

```text
CHEAP_TEXT
      ↓
Parsing / quality failure
      ↓
BALANCED_TEXT
```

Do NOT use a strong reasoning model by default.

---

# 10. Nutrition

Nutrition contains multiple AI tasks.

Do NOT assign one model to the entire feature.

Use routing per task.

---

## 10.1 Nutrition Text Input

Example:

```text
"I ate two eggs, bread and coffee"
```

Task:

```text
Food Extraction
```

Route:

```text
CHEAP_TEXT
```

Output:

```json
{
  "foods": [
    {
      "name": "egg",
      "quantity": 2
    },
    {
      "name": "bread"
    },
    {
      "name": "coffee"
    }
  ]
}
```

Nutrition calculation itself SHOULD use deterministic nutrition data where possible.

```text
AI
→ Understand food

Nutrition DB
→ Calories
→ Protein
→ Carbs
→ Fat
```

Do NOT ask the LLM to invent nutritional values when trusted structured data exists.

---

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

# 21. Coach Complex Reasoning

Examples:

```text
I have been tired recently and keep missing workouts.
Should I change my weekly plan?
```

This requires:

```text
Workout History

Sleep

Schedule

Goals

Nutrition

Recent Behavior
```

Route:

```text
STRONG_REASONING
```

Only complex Coach messages should reach this tier.

---

# 22. Analytics

Most analytics SHOULD NOT use generative AI.

Use code/database for:

```text
Average calories

Weight trend

Workout completion

Sleep average

Daily streak

Weekly comparison

Chart data

Goal progress
```

Cost:

```text
$0 AI cost
```

AI is optional for:

```text
Explain trend

Generate insight

Summarize progress
```

Use:

```text
CHEAP_TEXT
```

---

# 23. Weekly Reports

Pipeline:

```text
Database
      ↓
Analytics Engine
      ↓
Structured Weekly Metrics
      ↓
CHEAP_TEXT
      ↓
Human-Friendly Summary
```

Example input:

```json
{
  "weightChange": -0.4,
  "workouts": {
    "planned": 4,
    "completed": 3
  },
  "nutritionAdherence": 0.87,
  "averageSleep": 7.1
}
```

AI only generates the narrative.

---

# 24. Daily Missions

AI SHOULD NOT be required every day.

Mission templates:

```text
Hydration

Workout

Nutrition

Walking

Sleep

Recovery
```

Rule engine creates tasks.

Example:

```text
Weight Loss Goal
+
Workout Day
+
2300 kcal target
      ↓
Mission Engine
```

Produces:

```text
Complete workout

Stay within calorie target

Reach hydration target

Reach step target
```

AI cost:

```text
$0
```

Use AI only for special personalized missions.

---

# 25. Embeddings

For semantic search or memory:

```text
User Notes

Coach Memory

Nutrition Knowledge

Workout Knowledge
```

Use an embedding-specific model.

Do NOT use generative LLMs for embeddings.

Possible Cloudflare family:

```text
BGE
```

Routing type:

```text
EMBEDDING
```

Choose the smallest embedding model that meets retrieval quality requirements.

---

# 26. Safety Classification

Safety can use:

```text
Safety Model
```

or deterministic safety filters depending on the situation.

Do NOT send every request through the strongest general-purpose model only for moderation.

---

# 27. Recommended Model Tiers

Do NOT tightly couple AIVO features to specific model IDs.

Create logical tiers.

```text
TIER_0
NO_AI

TIER_1
CHEAP_TEXT

TIER_2
BALANCED_TEXT

TIER_3
STRONG_REASONING

VISION

EMBEDDING

SAFETY
```

---

# 28. Example Tier Configuration

```ts
const MODEL_TIERS = {
  CHEAP_TEXT: [
    "@cf/meta/llama-3.2-1b-instruct",
    "@cf/meta/llama-3.2-3b-instruct",
  ],

  BALANCED_TEXT: ["@cf/meta/llama-3.2-3b-instruct"],

  VISION: ["@cf/meta/llama-3.2-11b-vision-instruct"],
};
```

The actual list SHOULD be configurable.

---

# 29. Feature Model Mapping

```text
Authentication
→ NO_AI

Onboarding Extraction
→ CHEAP_TEXT

Nutrition Text Recognition
→ CHEAP_TEXT

Nutrition Image Recognition
→ VISION

Nutrition Calculation
→ NO_AI

Meal Recommendation
→ CHEAP_TEXT

Weekly Meal Planning
→ BALANCED_TEXT

Workout Generation
→ CHEAP_TEXT / BALANCED_TEXT

Realtime Workout Detection
→ NO_AI / ON_DEVICE

Realtime Workout Correction
→ NO_AI / RULE_ENGINE

Schedule Simple Reschedule
→ NO_AI

Schedule Conflict Detection
→ NO_AI

Weekly AI Schedule
→ BALANCED_TEXT

Daily Schedule Adjustment
→ NO_AI first
→ CHEAP_TEXT if needed

Coach Intent Detection
→ CHEAP_TEXT

Coach Simple Question
→ CHEAP_TEXT

Coach Complex Reasoning
→ STRONG_REASONING

Analytics Calculation
→ NO_AI

Analytics Explanation
→ CHEAP_TEXT

Weekly Report
→ CHEAP_TEXT

Mission Generation
→ NO_AI

Personalized Mission
→ CHEAP_TEXT

Semantic Search
→ EMBEDDING

Safety Classification
→ SAFETY
```

---

# 30. Routing Request

All AI requests should use a common structure.

```ts
type AIRequest = {
  feature:
    | "ONBOARDING"
    | "NUTRITION"
    | "WORKOUT"
    | "SCHEDULE"
    | "COACH"
    | "ANALYTICS"
    | "MISSION"
    | "REPORT";

  task: string;

  complexity: "LOW" | "MEDIUM" | "HIGH";

  capabilities: ("TEXT" | "VISION" | "JSON" | "REASONING" | "EMBEDDING")[];

  latency: "REALTIME" | "NORMAL" | "BACKGROUND";

  quality: "LOW" | "NORMAL" | "HIGH";

  maxCost?: number;
};
```

---

# 31. Routing Example

Nutrition image:

```json
{
  "feature": "NUTRITION",
  "task": "FOOD_IMAGE_RECOGNITION",
  "complexity": "MEDIUM",
  "capabilities": ["VISION", "JSON"],
  "latency": "NORMAL",
  "quality": "NORMAL"
}
```

Router:

```text
Requires Vision
      ↓
Filter Vision Models
      ↓
Rank by Cost
      ↓
Select Cheapest Qualified Model
```

---

# 32. Schedule Example

Request:

```json
{
  "feature": "SCHEDULE",
  "task": "WEEKLY_PLAN",
  "complexity": "MEDIUM",
  "capabilities": ["TEXT", "JSON", "REASONING"],
  "latency": "NORMAL",
  "quality": "NORMAL"
}
```

Router:

```text
Candidate Models
      ↓
Capability Filter
      ↓
Quality Filter
      ↓
Cost Comparison
      ↓
BALANCED_TEXT
```

---

# 33. AI Coach Example

Simple message:

```text
"What should I eat tonight?"
```

Router:

```text
COACH
+
NUTRITION_QUERY
+
LOW_COMPLEXITY
      ↓
CHEAP_TEXT
```

Complex message:

```text
"I'm trying to lose weight but I'm constantly tired,
missing workouts and sleeping poorly.
Should I change my plan?"
```

Router:

```text
COACH
+
MULTI_DOMAIN_REASONING
+
HIGH_COMPLEXITY
      ↓
STRONG_REASONING
```

---

# 34. Escalation

Default strategy:

```text
CHEAPEST MODEL
      ↓
Execute
      ↓
Validate
      │
      ├── Valid
      │     ↓
      │   Return
      │
      └── Invalid
            ↓
        Next Model
            ↓
         Execute
```

Example:

```text
CHEAP_TEXT
      ↓
Invalid JSON
      ↓
Retry Format Once
      ↓
Still Invalid
      ↓
BALANCED_TEXT
```

Do NOT immediately escalate because the response wording is imperfect.

---

# 35. Fallback Strategy

Model failure:

```text
Primary Model
      ↓
Timeout / Error
      ↓
Fallback Model
```

Example:

```text
CHEAP_TEXT_PRIMARY

↓

CHEAP_TEXT_FALLBACK

↓

BALANCED_TEXT
```

Fallback rules should consider:

```text
Availability

Latency

Cost

Capability

Error Type
```

---

# 36. Quality Validation

Every structured AI task SHOULD have validation.

Example:

```text
AI Output
      ↓
JSON Schema Validation
      ↓
Business Rule Validation
      ↓
Domain Validation
```

Nutrition:

```text
Food exists?

Quantity valid?

Calories reasonable?
```

Schedule:

```text
Time valid?

Conflict?

Availability?

Recovery?
```

Workout:

```text
Exercise exists?

Equipment available?

Duration valid?

Injury restriction?
```

---

# 37. Cost Estimation

Before execution:

```text
Estimated Input Tokens
+
Expected Output Tokens
+
Model Price
      ↓
Estimated Cost
```

Conceptually:

```text
cost =

(inputTokens / 1,000,000 × inputPrice)

+

(outputTokens / 1,000,000 × outputPrice)
```

Router selects:

```text
minimum(
  models meeting capability + quality requirements
)
```

---

# 38. Cost Budget Per Feature

AIVO can define relative budgets:

```text
Intent Classification
VERY_LOW

Structured Extraction
VERY_LOW

Nutrition Recognition
LOW

Meal Recommendation
LOW

Schedule Planning
MEDIUM

Weekly Planning
MEDIUM

AI Coach Simple
LOW

AI Coach Complex
HIGH

Weekly Report
LOW
```

This prevents accidental expensive inference.

---

# 39. User-Level AI Budget

Optional:

```text
User AI Budget
```

Example:

```text
FREE

STANDARD

PRO
```

FREE:

```text
Prefer cheapest models

Limit complex reasoning

Use deterministic systems aggressively
```

PRO:

```text
Allow stronger AI

More Coach reasoning

More automatic replanning

Advanced insights
```

Do NOT intentionally produce unsafe or incorrect output for lower tiers.

Feature differences should involve:

```text
Frequency

Depth

Automation

Model capability
```

not safety.

---

# 40. Prompt Optimization

Cost depends heavily on tokens.

Avoid:

```text
Send entire user history
```

Prefer:

```text
Raw History
      ↓
Backend Aggregation
      ↓
Relevant Context Selection
      ↓
Compact JSON
      ↓
AI
```

Bad:

```text
30 days of raw workout events
+
30 days of meals
+
all previous conversations
```

Good:

```json
{
  "goal": "LOSE_WEIGHT",
  "workoutCompletion7d": 0.75,
  "averageSleep7d": 6.4,
  "nutritionAdherence7d": 0.86,
  "recovery": "LOW"
}
```

---

# 41. Cache Strategy

AI results SHOULD be cached when safe.

Good cache candidates:

```text
Exercise descriptions

Food descriptions

Static recommendations

Weekly planning explanation

Common Coach responses

Reference content
```

Do NOT cache personalized dynamic answers globally.

Cache key example:

```text
feature
+
task
+
model
+
inputHash
+
promptVersion
```

---

# 42. AI Gateway

Recommended:

```text
AIVO
      ↓
Cloudflare AI Gateway
      ↓
Workers AI
```

Gateway responsibilities:

```text
Logging

Observability

Caching

Rate limiting

Usage tracking

Provider routing

Error monitoring
```

Centralizing calls also makes future provider changes easier.

---

# 43. Model Configuration

Model configuration SHOULD live outside feature implementation.

Example:

```text
ai-models.config.ts
```

Conceptual configuration:

```ts
export const aiModels = {
  cheapText: {
    primary: "@cf/meta/llama-3.2-1b-instruct",

    fallback: "@cf/meta/llama-3.2-3b-instruct",
  },

  balancedText: {
    primary: "@cf/meta/llama-3.2-3b-instruct",
  },

  vision: {
    primary: "@cf/meta/llama-3.2-11b-vision-instruct",
  },
};
```

Changing a model should NOT require changes to:

```text
Nutrition

Workout

Schedule

Coach
```

---

# 44. Feature Policy Configuration

Example:

```ts
const AI_FEATURE_POLICY = {
  NUTRITION_TEXT: {
    tier: "CHEAP_TEXT",
    maxRetries: 1,
  },

  NUTRITION_IMAGE: {
    tier: "VISION",
    maxRetries: 1,
  },

  WEEKLY_SCHEDULE: {
    tier: "BALANCED_TEXT",
    maxRetries: 1,
  },

  COACH_SIMPLE: {
    tier: "CHEAP_TEXT",
    maxRetries: 1,
  },

  COACH_COMPLEX: {
    tier: "STRONG_REASONING",
    maxRetries: 1,
  },
};
```

---

# 45. Observability

Track every AI request.

```text
requestId

userId

feature

task

model

modelTier

inputTokens

outputTokens

estimatedCost

actualCost

latency

success

fallbackUsed

validationResult

promptVersion

createdAt
```

---

# 46. AI Cost Dashboard

Admin dashboard:

```text
AI USAGE

Today
$0.84

This Month
$19.42

Requests
12,840

Average Cost
$0.0015

Cache Hit
34%

Fallback Rate
2.1%
```

By feature:

```text
Nutrition
$6.20

AI Coach
$5.90

Schedule
$3.40

Workout
$2.10

Reports
$1.82
```

By model:

```text
CHEAP_TEXT
74%

BALANCED_TEXT
18%

VISION
6%

STRONG_REASONING
2%
```

---

# 47. Cost Alerts

Create alerts:

```text
Daily AI budget exceeded

Model cost increased

Feature cost spike

Unexpected fallback rate

Strong model usage spike

Average tokens increased
```

Example:

```text
ALERT

AI Coach STRONG_REASONING usage increased 240%

Expected
2%

Current
6.8%
```

---

# 48. Model Benchmarking

Do NOT choose models using price alone.

Maintain AIVO-specific benchmark datasets.

Example:

```text
Nutrition Extraction
100 samples

Schedule Planning
100 samples

Coach Intent
200 samples

Workout Generation
100 samples

Meal Recognition
100 images
```

For each model measure:

```text
Accuracy

JSON Validity

Constraint Compliance

Latency

Cost

Fallback Rate
```

Calculate:

```text
Cost / Successful Request
```

This metric is more useful than raw token price.

---

# 49. Model Selection Rule

Example:

```text
Model A

Cost
$0.0001

Success
70%
```

vs:

```text
Model B

Cost
$0.0002

Success
98%
```

Model A may not actually be cheaper because failures cause retries.

Optimize:

```text
Effective Cost

=

Total AI Cost
─────────────
Successful Requests
```

---

# 50. Automatic Model Evaluation

Future system:

```text
Model Registry
      ↓
Benchmark Runner
      ↓
Quality Score
      ↓
Cost Score
      ↓
Latency Score
      ↓
Routing Score
```

Example:

```text
routingScore =

qualityWeight × quality

-

costWeight × normalizedCost

-

latencyWeight × normalizedLatency
```

Only models exceeding minimum quality are candidates.

---

# 51. Dynamic Model Replacement

Models change quickly.

Therefore:

```text
Feature
→ Logical Tier
```

Never:

```text
Feature
→ Permanent Model ID
```

Example:

```text
Nutrition Extraction
      ↓
CHEAP_TEXT
```

Today:

```text
CHEAP_TEXT
→ Llama 3.2 1B
```

Future:

```text
CHEAP_TEXT
→ New cheaper model
```

No feature code changes required.

---

# 52. Model Pricing Refresh

Model prices MUST NOT be permanently hardcoded.

Recommended process:

```text
Cloudflare Model Catalog
      ↓
Pricing Sync
      ↓
Model Registry
      ↓
Benchmark / Capability Rules
      ↓
Router
```

Run periodically:

```text
Daily
```

or:

```text
Weekly
```

Manual override MUST exist.

---

# 53. Free Allocation Optimization

Cloudflare Workers AI currently includes:

```text
10,000 Neurons / day
```

AIVO SHOULD track:

```text
Free Allocation Used

Free Allocation Remaining
```

Do NOT reduce required quality simply to stay within the free allocation.

Instead optimize:

```text
Caching

Deterministic logic

Prompt size

Duplicate calls

Retry frequency

Unnecessary AI calls
```

---

# 54. Failure Handling

```text
AI Request
      ↓
Primary Model
      ↓
Failure?
      │
      ├── NO
      │     ↓
      │ Validate
      │
      └── YES
            ↓
      Retry Allowed?
            │
        ┌───┴───┐
        │       │
       YES      NO
        │       │
        ▼       ▼
    Retry /   Fallback
    Fallback
```

Never create infinite fallback chains.

Recommended:

```text
Maximum AI attempts / request

2-3
```

---

# 55. Graceful Degradation

AI failure SHOULD NOT break core AIVO functionality.

Examples:

Nutrition AI unavailable:

```text
Allow manual food search
```

Schedule AI unavailable:

```text
Use existing schedule
+
Rule-based scheduling
```

Coach unavailable:

```text
Core workout / nutrition / schedule features continue
```

Workout AI unavailable:

```text
Use existing workout plan
```

---

# 56. Privacy

Only send necessary information.

Do NOT send:

```text
Entire user database object

Authentication tokens

Passwords

OTP

Unrelated personal data
```

Use:

```text
Task-Specific Context
```

Example:

```text
Schedule Planning

Send:

Goals
Availability
Relevant workout summary
Relevant sleep summary

Do NOT send:

Email
Authentication information
Raw unrelated history
```

---

# 57. Recommended AIVO Routing Summary

```text
                    AIVO
                      │
                      ▼
                 AI Router
                      │
       ┌──────────────┼──────────────┐
       │              │              │
    NO_AI        CHEAP_TEXT      SPECIALIZED
       │              │              │
       │              │        ┌─────┴─────┐
       │              │        │           │
       │              │      VISION    EMBEDDING
       │              │
       │         BALANCED_TEXT
       │              │
       │       STRONG_REASONING
       │
       ▼
Rule / DB / Calculation
```

---

# 58. Recommended Feature Matrix

| Feature    | Task                        | Default          |
| ---------- | --------------------------- | ---------------- |
| Auth       | Login / OTP                 | NO_AI            |
| Onboarding | Goal extraction             | CHEAP_TEXT       |
| Nutrition  | Text food extraction        | CHEAP_TEXT       |
| Nutrition  | Image food recognition      | VISION           |
| Nutrition  | Calorie calculation         | NO_AI            |
| Nutrition  | Meal recommendation         | CHEAP_TEXT       |
| Nutrition  | Weekly meal planning        | BALANCED_TEXT    |
| Workout    | Simple plan                 | CHEAP_TEXT       |
| Workout    | Weekly planning             | BALANCED_TEXT    |
| Workout    | Realtime tracking           | NO_AI            |
| Workout    | Realtime correction         | NO_AI            |
| Schedule   | Conflict detection          | NO_AI            |
| Schedule   | Simple reschedule           | NO_AI            |
| Schedule   | Weekly planning             | BALANCED_TEXT    |
| Schedule   | Complex replanning          | BALANCED_TEXT    |
| Coach      | Intent detection            | CHEAP_TEXT       |
| Coach      | Simple answer               | CHEAP_TEXT       |
| Coach      | Multi-domain reasoning      | STRONG_REASONING |
| Analytics  | Calculations                | NO_AI            |
| Analytics  | Insight explanation         | CHEAP_TEXT       |
| Reports    | Weekly summary              | CHEAP_TEXT       |
| Mission    | Standard mission generation | NO_AI            |
| Mission    | Personalized mission        | CHEAP_TEXT       |
| Search     | Semantic retrieval          | EMBEDDING        |

---

# 59. MVP

Implement:

```text
AI Model Registry

AI Model Router

Feature Policies

CHEAP_TEXT tier

BALANCED_TEXT tier

VISION tier

EMBEDDING tier

Fallback routing

JSON validation

Usage logging

Token tracking

Cost tracking

AI Gateway integration
```

Do NOT initially build:

```text
Automatic model benchmarking

Dynamic pricing-based routing

Multi-provider routing

Complex AI budget optimization
```

Keep MVP simple.

---

# 60. Phase 2

Add:

```text
Automatic price refresh

Feature benchmarks

Cost / success measurement

Automatic cheap-model replacement

User AI budgets

AI cost dashboard

Advanced caching

Adaptive routing
```

---

# 61. Phase 3

Add:

```text
Multi-provider routing

Automatic provider comparison

Quality-aware model selection

Latency-aware routing

Dynamic traffic splitting

A/B model testing

Automatic benchmark execution
```

Possible architecture:

```text
Cloudflare Workers AI
        +
External Providers
        ↓
AI Gateway
        ↓
AIVO Model Router
        ↓
Cost + Quality + Latency Optimization
```

---

# 62. Final Principle

The model router should optimize:

```text
MINIMIZE

AI Cost
+
Latency
+
Failed Calls
```

while maintaining:

```text
MINIMUM REQUIRED QUALITY
+
Safety
+
Reliability
```

Final strategy:

```text
Can Code / Rules Solve It?
        │
        ├── YES
        │     ↓
        │   NO AI
        │
        └── NO
              ↓
       CHEAP_TEXT enough?
              │
        ┌─────┴─────┐
        │           │
       YES          NO
        │           │
        ▼           ▼
   CHEAP_TEXT   Specialized?
                    │
             ┌──────┼──────┐
             │      │      │
           Vision Embedding Reasoning
             │      │      │
             ▼      ▼      ▼
         VISION  EMBEDDING Determine Complexity
                               │
                        ┌──────┴──────┐
                        │             │
                      Medium         High
                        │             │
                        ▼             ▼
                 BALANCED_TEXT  STRONG_REASONING
```

AIVO should therefore follow one rule:

> **Do not use AI if deterministic code can solve the task. When AI is required, use the cheapest model that passes the required capability and quality threshold.**
