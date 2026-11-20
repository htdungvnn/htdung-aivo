> [AIVO Nutrition Feature](README.md) · Part 1 of 8 · [Next →](02-ai-model-strategy.md)

# 2. Product Goals

AIVO Nutrition should answer four everyday questions:

```text
1. What am I eating?

2. Roughly how much nutrition does it contain?

3. What should I eat next to stay near my goal?

4. What can I realistically eat given my budget and time?
```

The product should reduce the friction of traditional calorie tracking.

Instead of:

```text
Search food
→ find database entry
→ enter grams
→ calculate serving
→ add food
→ repeat for every item
```

AIVO should support:

```text
Take photo
→ AI estimates meal
→ confirm/edit
→ save
```

---

# 3. Design Principles

Nutrition should feel:

```text
Fast
Practical
Vietnam-first
Goal-aware
Budget-aware
Time-aware
Transparent
Editable
```

Do not present AI estimates as exact measurements.

Always distinguish:

```text
AI estimated
```

from:

```text
User confirmed
```

and where available:

```text
Verified nutrition source
```

---

# 4. Primary Navigation

Suggested navigation:

```text
Nutrition

├── Today
├── Scan
├── Recommendations
├── Meal Plan
└── History
```

Mobile bottom/navigation placement must follow the overall AIVO navigation architecture.

The most important quick action is:

```text
Scan food
```

---

# 5. Nutrition Home

Example:

```text
┌──────────────────────────────────┐
│ Nutrition                        │
│                                  │
│ TODAY                            │
│                                  │
│        1,420                     │
│     / 1,840 kcal                 │
│                                  │
│ ██████████████░░░░               │
│                                  │
│ Protein                          │
│ 92 / 120g                        │
│ ███████████████░░                │
│                                  │
│ Carbs                            │
│ 154 / 210g                       │
│ █████████████░░░░                │
│                                  │
│ Fat                              │
│ 44 / 60g                         │
│ ██████████████░░                 │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ 📷 Scan my food             │ │
│ └──────────────────────────────┘ │
│                                  │
│ Breakfast             420 kcal   │
│ Lunch                 650 kcal   │
│ Snack                 350 kcal   │
│                                  │
│ + Add manually                   │
└──────────────────────────────────┘
```

Do not reward users purely for eating fewer calories.

The interface should reflect progress toward appropriate targets rather than treating lower intake as universally better.

---

# 6. Nutrition Targets

Nutrition targets come from AIVO Plan Generation.

Conceptual targets:

```ts
type NutritionTarget = {
  calories?: number;

  proteinGrams?: number;
  carbohydrateGrams?: number;
  fatGrams?: number;

  fiberGrams?: number;

  effectiveDate: string;
};
```

Targets may depend on:

```text
Goal
Body profile
Activity
Training
Preferences
Plan phase
```

Nutrition UI should not independently calculate or override targets.

Boundary:

```text
Plan Engine
    ↓
Nutrition Target
    ↓
Nutrition Feature
```

---

# 7. Food Capture

Primary CTA:

```text
Scan my food
```

Flow:

```text
Nutrition
   ↓
Scan food
   ↓
Camera
   ↓
Capture
   ↓
Review image
   ↓
Analyze meal
```

Actions:

```text
Take photo

Choose from gallery

Retake
```

Optional future:

```text
Barcode
Receipt
Restaurant menu
```

These are not required for MVP.

---

# 8. Capture Guidance

Food recognition quality depends heavily on image quality.

Before capture, show subtle guidance:

```text
Get the whole meal in frame.
```

Optional tips:

```text
Use good lighting.

Photograph from above when possible.

Keep dishes visible.

Include the whole plate.
```

Do not make users complete a tutorial every time.

Show guidance only when useful.

---

# 9. Food Image Upload

Recommended backend flow:

```text
Mobile
   ↓
Request secure upload
   ↓
Upload compressed image
   ↓
R2
   ↓
Nutrition analysis request
```

Do not send unnecessary full-resolution camera images to AI inference.

Client should:

```text
correct orientation
resize if appropriate
compress
remove unnecessary metadata
```

Avoid retaining EXIF location metadata.

Nutrition images are user data.

Retention policy must be explicit.

---

# 10. Food Image Privacy

Food photos may accidentally contain:

```text
faces
documents
addresses
screens
other personal information
```

Therefore:

```text
do not make images public

do not expose predictable object URLs

do not log original image payload

strip unnecessary metadata

restrict object access

define retention policy
```

If permanent food-photo history is not required:

```text
temporary image
→ analyze
→ optionally delete after processing
```

should be preferred.

---

# 11. Food Analysis Architecture

Recommended design:

```text
Image
  ↓
Vision Model
  ↓
Structured Food Candidates
  ↓
Portion Estimation
  ↓
Nutrition Resolution
  ↓
Confidence Assessment
  ↓
User Confirmation
  ↓
Final Nutrition Record
```

Important separation:

```text
Vision Model
≠
Nutrition Database
```

The vision model identifies:

```text
what appears to be present
```

It should not be the sole authority for nutrition facts.

---

# 12. Cloudflare Workers AI

Use:

```text
Cloudflare Workers AI
```

for AI inference.

Do NOT hardcode a permanent model directly throughout business logic.

Use:

```text
NutritionVisionProvider
```

Example:

```ts
interface NutritionVisionProvider {
  analyzeFoodImage(image: FoodImage): Promise<FoodVisionResult>;
}
```

Cloudflare implementation:

```text
CloudflareNutritionVisionProvider
```

This allows model replacement without rewriting the Nutrition domain.

---

[AIVO Nutrition Feature](README.md) · Part 1 of 8 · [Next →](02-ai-model-strategy.md)
