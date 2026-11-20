> [AIVO AI Model Routing & Cost Optimization Feature](README.md) · Part 1 of 6 · [Next →](02-nutrition-image-analysis.md)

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

[AIVO AI Model Routing & Cost Optimization Feature](README.md) · Part 1 of 6 · [Next →](02-nutrition-image-analysis.md)
