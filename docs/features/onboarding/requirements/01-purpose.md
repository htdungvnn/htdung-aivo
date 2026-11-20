# AIVO Onboarding & Goal Setup Requirements — 1. Purpose

> [AIVO Onboarding & Goal Setup Requirements](README.md) · Part 1 of 3 · [Next →](02-emergency-and-red-flag-behavior.md)

## 1. Purpose

AIVO onboarding must collect only the information needed to:

1. Establish a safe and realistic wellness goal.
2. Personalize nutrition, workout, schedule, missions, and AI Coach features.
3. Detect cases where automated suggestions should be limited or blocked.
4. Obtain explicit consent before processing health-related data or sending reports.
5. Clearly communicate that AIVO provides general wellness information, not medical diagnosis or treatment.
6. Allow users to receive weekly or monthly progress reports by email.

AIVO must **not** claim that disclaimers eliminate all legal responsibility. Legal risk is reduced through product boundaries, data minimization, explicit consent, safety rules, professional review, audit logs, and timely escalation to qualified healthcare professionals.

---

## 2. Product boundaries

### 2.1 Allowed positioning

AIVO may be described as:

- An AI-powered wellness, nutrition, fitness, and habit-support application.
- A tool for planning meals, workouts, schedules, hydration, sleep, and daily missions.
- A tracking and educational tool that offers general recommendations based on user-provided information.

### 2.2 Prohibited positioning

AIVO must not present itself as:

- A doctor, dietitian, pharmacist, therapist, hospital, clinic, or emergency service.
- A medical device unless the relevant legal and regulatory pathway has been completed.
- A service that diagnoses, treats, cures, or prevents disease.
- A replacement for professional medical advice.

Avoid claims such as:

- “AIVO diagnoses your condition.”
- “This meal plan treats diabetes.”
- “Guaranteed to lose 10 kg in 30 days.”
- “Clinically proven” unless substantiated and legally reviewed.
- “Safe for everyone.”

---

## 3. Eligibility and age gate

### ONB-00 — Country and language

**Question:**

- “Where are you currently living?”
- “Which language would you like to use?”

**Fields:**

- `country_code`: required
- `locale`: required; initial values `vi-VN`, `en-US`
- `timezone`: automatically suggested; user can edit

**Purpose:** Localize units, food database, emergency guidance, privacy notices, and email delivery time.

### ONB-01 — Age confirmation

**Question:** “What is your date of birth?”

**Fields:**

- `date_of_birth`: required
- `age`: derived, never entered independently
- `is_minor`: derived

**Rules:**

- Default launch policy: only users aged **18 or older** may create a self-managed AIVO account.
- If under 18, stop onboarding and show an age-restriction screen.
- Do not bypass the age gate by asking only “Are you 18?”; date of birth gives better validation.
- If AIVO later supports minors, create a separate parental/guardian consent flow, child-safe recommendation policy, and legal review before launch.

**Blocked-state copy:**

> AIVO currently supports users aged 18 and older. We cannot create a personalized wellness profile for this account.

---

## 4. Identity and profile basics

### ONB-02 — Basic profile

**Questions:**

1. “What should AIVO call you?”
2. “What is your sex assigned at birth?”
3. “How do you describe your gender?” — optional

**Fields:**

- `display_name`: required; nickname accepted
- `sex_at_birth`: required for physiological calculations; values `female`, `male`, `intersex`, `prefer_not_to_say`
- `gender_identity`: optional

**UX note:** Explain why sex assigned at birth is requested and allow “prefer not to say.” If unavailable, AIVO must use conservative, range-based estimates and disclose reduced accuracy.

### ONB-03 — Measurement system

**Question:** “Which units do you prefer?”

- Metric: kg, cm, ml, kcal
- Imperial: lb, ft/in, fl oz, kcal

**Field:** `measurement_system`: required

---

## 5. Body measurements and baseline

### ONB-04 — Height and current weight

**Questions:**

- “What is your height?”
- “What is your current weight?”

**Fields:**

- `height_cm`: required
- `weight_kg`: required
- `measurement_date`: automatic
- `weight_source`: `manual`, `device`, `imported`

**Validation:**

- Reject impossible values.
- Flag extreme values for confirmation rather than making a diagnosis.
- Show: “Please confirm this value. An incorrect measurement may make recommendations unsafe or inaccurate.”

### ONB-05 — Optional body data

**Questions:**

- Body-fat percentage
- Waist circumference
- Resting heart rate
- Average daily steps

**Fields:** optional and independently skippable.

**Rule:** Do not require optional biometrics to complete onboarding.

---

## 6. Goal setup

### ONB-06 — Primary goal

**Question:** “What is your main goal?”

Options:

- Lose body weight gradually
- Gain body weight gradually
- Maintain current weight
- Build strength or muscle
- Improve fitness and endurance
- Improve eating habits
- Improve sleep and recovery
- Reduce sedentary time
- Manage a routine recommended by a professional
- Track wellness only

**Field:** `primary_goal`: required

### ONB-07 — Secondary goals

Allow up to three secondary goals. Store as `secondary_goals[]`.

### ONB-08 — Target and timeline

**Questions:**

- “Do you have a target weight?”
- “Is there a date you are working toward?”
- “How important is this target date?”

**Fields:**

- `target_weight_kg`: optional
- `target_date`: optional
- `target_date_flexibility`: `flexible`, `preferred`, `fixed_event`

**Safety rules:**

- Never promise a result by a date.
- Calculate a suggested range, not a guaranteed timeline.
- If the requested pace appears aggressive, AIVO must propose a safer range and require acknowledgement.
- Do not generate calorie targets below configured clinical safety floors. Thresholds must be approved by a qualified dietitian/doctor and stored as remotely configurable policy, not hard-coded into AI prompts.

### ONB-09 — Motivation

**Question:** “Why does this goal matter to you?”

Options plus optional free text:

- Health and energy
- Confidence
- Sports performance
- Daily mobility
- Professional recommendation
- Upcoming event
- Other

**Field:** `goal_motivation`: optional

**Safety:** Do not infer mental-health status from free text. Run only explicit crisis/self-harm safety classifiers where applicable and follow a reviewed escalation policy.

---

## 7. Activity, workout, and lifestyle

### ONB-10 — Daily activity level

Choose the best description, with concrete examples:

- Mostly seated
- Lightly active
- Moderately active
- Very active
- Physically demanding work or intensive training

**Field:** `activity_level`: required

### ONB-11 — Workout experience

- Beginner
- Returning after a break
- Intermediate
- Advanced

**Field:** `training_experience`: required for workout generation

### ONB-12 — Preferred activities

Multi-select:

- Walking
- Running
- Cycling
- Gym/strength
- Home workout
- Yoga/mobility
- Swimming
- Team sports
- Other

**Field:** `preferred_activities[]`

### ONB-13 — Schedule and equipment

**Questions:**

- Available days per week
- Minutes available per session
- Preferred workout time
- Available equipment
- Training location

**Fields:**

- `available_days[]`
- `session_duration_minutes`
- `preferred_time_windows[]`
- `equipment[]`
- `training_location[]`

### ONB-14 — Sleep, work, and routine

**Questions:**

- Typical bedtime and wake time
- Average sleep duration
- Work schedule: fixed, rotating, night shift, irregular
- Typical meal times

**Purpose:** Schedule recommendations only. AIVO must not diagnose sleep disorders.

---

## 8. Food preferences, budget, and constraints

### ONB-15 — Eating style

Options:

- No specific pattern
- Vegetarian
- Vegan
- Pescatarian
- Halal preference
- Low-lactose/lactose-free preference
- Other user-defined preference

**Field:** `dietary_preferences[]`

**Rule:** A preference is not the same as an allergy. Present separate screens.

### ONB-16 — Allergies

**Question:** “Do you have any diagnosed or suspected food allergies?”

Options:

- None known
- Peanuts
- Tree nuts
- Milk
- Eggs
- Fish
- Shellfish
- Soy
- Wheat
- Sesame
- Other
- Unsure

For each selected allergy:

- Ingredient/allergen
- Diagnosed or suspected
- Severity: unknown, mild, moderate, severe
- History of anaphylaxis: yes/no/prefer not to say
- Carries emergency medication: optional

**Fields:** `food_allergies[]`

**Critical safety rule:**

- Allergy data is a hard exclusion, not a preference or scoring signal.
- Recipes and restaurant suggestions must be blocked if allergen matching is uncertain.
- Never claim a meal is “allergen-free” based only on AI inference.
- Always warn about labels, preparation surfaces, cross-contact, recipe changes, and restaurant confirmation.
- If the user reports severe allergy or prior anaphylaxis, require acknowledgement before using meal suggestions.

### ONB-17 — Intolerances and foods to avoid

Collect separately:

- Lactose intolerance
- Gluten sensitivity or avoidance
- Digestive triggers
- Religious or ethical exclusions
- Disliked foods
- Other

**Fields:**

- `food_intolerances[]`
- `food_exclusions[]`
- `disliked_foods[]`

### ONB-18 — Budget and preparation

**Questions:**

- Daily or weekly food budget
- Number of people
- Cooking skill
- Maximum preparation time
- Available kitchen tools
- Preferred shops or food-delivery options

**Fields:**

- `food_budget_amount`
- `food_budget_period`
- `household_servings`
- `cooking_skill`
- `max_prep_minutes`
- `kitchen_equipment[]`

---

## 9. Health and safety screening

> Health information is sensitive personal data. Each question must be justified, skippable where possible, access-controlled, encrypted, and covered by explicit consent.

### ONB-19 — Medical conditions

**Question:** “Has a qualified healthcare professional told you that you have any of the following?”

Options:

- Diabetes or blood-sugar condition
- Heart or cardiovascular condition
- High or low blood pressure
- Kidney condition
- Liver condition
- Gastrointestinal condition
- Eating disorder, current or historical
- Pregnancy or breastfeeding
- Bone, joint, mobility, or neurological condition
- Recent surgery or injury
- Other
- None
- Prefer not to say

**Field:** `declared_conditions[]`

**Rules:**

- Do not ask users to self-diagnose.
- Do not generate condition-specific treatment plans.
- For high-risk conditions, limit personalization and recommend review by a qualified professional.

### ONB-20 — Medication and supplements

**Question:** “Are you taking medication or supplements that may affect diet, exercise, hydration, blood pressure, blood sugar, or body weight?”

Default collection:

- `medication_relevance`: `none`, `yes`, `unsure`, `prefer_not_to_say`

Only request exact names if the feature genuinely needs them and legal/privacy review approves the collection.

**Rule:** AIVO must not advise starting, stopping, or changing medication or dosage.

### ONB-21 — Pregnancy and breastfeeding

Ask only when relevant and allow “prefer not to say.”

**Rules:**

- Do not create weight-loss or restrictive meal plans during pregnancy.
- Do not provide pregnancy-specific caloric, supplement, or clinical recommendations without an approved professional protocol.
- Route to general wellness guidance and professional consultation.

### ONB-22 — Eating-disorder risk boundary

Ask a neutral safety question:

> “Do you currently have, or have you previously received professional support for, an eating disorder or disordered eating?”

Options: yes, no, unsure, prefer not to say.

**Rules:**

- If yes or concerning signals appear, disable aggressive weight-loss, fasting, punitive streaks, and calorie-deficit gamification.
- Do not provide compensatory exercise suggestions.
- Offer neutral tracking or professional-support mode.

### ONB-23 — Physical readiness

Before workout generation, ask whether the user has:

- Chest discomfort during activity
- Fainting or severe dizziness
- Unexplained shortness of breath
- A condition for which a professional advised activity restrictions
- An acute injury or recent surgery

**Rules:**

- A positive answer does not create a diagnosis.
- Block intensive plans and advise professional clearance.
- Emergency-like symptoms must show emergency guidance rather than an AI chat response.

---

[AIVO Onboarding & Goal Setup Requirements](README.md) · Part 1 of 3 · [Next →](02-emergency-and-red-flag-behavior.md)
