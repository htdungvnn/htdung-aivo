# AIVO Onboarding & Goal Setup Requirements

> **Document type:** Product + UX + Data + Safety requirements  
> **Scope:** First-time onboarding, goal setup, health/nutrition safety, consent, personalized reports, and email delivery  
> **Version:** 1.0  
> **Last updated:** 2026-11-15  
> **Target market:** Vietnam-first  

---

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

## 10. Emergency and red-flag behavior

AIVO is not an emergency service. If the user reports signs such as severe chest pain, inability to breathe, loss of consciousness, signs of stroke, severe allergic reaction, or risk of immediate self-harm:

1. Stop normal recommendation generation.
2. Display prominent emergency guidance appropriate to the user’s country.
3. In Vietnam, direct the user to local emergency services such as **115** where appropriate.
4. Encourage contacting a nearby trusted person.
5. Do not continue with meal, fitness, or diagnostic questioning.
6. Log only the minimum information needed for safety and audit purposes.

Emergency content must be reviewed by qualified local professionals before production release.

---

## 11. Consent architecture

Consent must not be bundled into one checkbox. Use separate, clear choices.

### CONSENT-01 — Terms of Service

Required:

- Terms version
- Accepted timestamp
- Locale
- User/account ID
- Evidence of UI copy shown

### CONSENT-02 — Privacy Notice

Required acknowledgement that the user has received the Privacy Notice.

### CONSENT-03 — Sensitive health-data processing

Required before processing allergies, conditions, medication relevance, injuries, pregnancy status, biometrics, or other health-related information.

**Suggested checkbox copy:**

> I explicitly agree that AIVO may process the health and wellness information I provide to personalize features, apply safety restrictions, and generate my reports. I understand that I may withdraw this consent in Settings, although some personalized features will then stop working.

### CONSENT-04 — AI personalization

Required if AI models process profile data.

Disclose:

- Purpose of AI processing
- Categories of data sent
- Whether third-party model providers are involved
- Whether data may be processed outside Vietnam
- Retention policy
- Whether user data is used for model training; default must be **off** unless separately opted in

### CONSENT-05 — Transactional reports by email

Optional and separate from marketing.

> Send my requested progress reports and account-related wellness summaries to my verified email address.

### CONSENT-06 — Marketing email

Optional, unchecked by default, revocable, and separate from reports.

### Consent rules

- No pre-checked boxes.
- Store consent version, scope, timestamp, and withdrawal event.
- A user can withdraw optional consent without deleting the whole account.
- Withdrawal must stop future processing for that purpose.
- AIVO must provide data access, correction, deletion, restriction/objection, and export/request channels as required by applicable law.

---

## 12. Mandatory disclaimer screens

### 12.1 Onboarding safety notice

Show before collecting health information:

> **Important health and safety notice**  
> AIVO provides general wellness, nutrition, fitness, and habit-support information. It does not provide medical diagnosis, treatment, prescriptions, or emergency services, and it is not a substitute for a doctor, registered dietitian, pharmacist, or other qualified healthcare professional. Recommendations are generated from the information you provide and may be incomplete, inaccurate, or unsuitable for you.  
>  
> If you have a medical condition, take medication, are pregnant or breastfeeding, have a history of an eating disorder, have a severe allergy, or have symptoms that concern you, consult a qualified professional before acting on AIVO suggestions. In an emergency, contact local emergency services immediately.

Required action:

- Checkbox: “I understand the scope and limitations of AIVO.”
- Link: Terms of Service
- Link: Privacy Notice
- Link: Health & AI Safety Notice

### 12.2 Meal suggestion notice

Display near every generated meal plan or recipe, not only during onboarding:

> Meal suggestions are general information generated from your profile and may contain errors. Always check ingredient labels, portion suitability, preparation method, and allergens. Manufacturers and restaurants may change ingredients, and cross-contact may occur. If you have a severe allergy, medical condition, or prescribed diet, confirm suitability with a qualified professional before use.

### 12.3 Workout notice

> Stop exercising and seek appropriate help if you experience chest pain, fainting, severe dizziness, unusual shortness of breath, or other concerning symptoms. Camera- or sensor-based form feedback may be inaccurate and does not replace in-person supervision.

### 12.4 AI chat notice

> AI responses may be incomplete or incorrect. AIVO cannot diagnose symptoms, prescribe treatment, change medication, or handle emergencies.

### 12.5 Report notice

Every emailed or downloadable report must include:

> This report summarizes user-provided and device-derived wellness data. It is not a medical record, diagnosis, or treatment recommendation. Data may be incomplete or inaccurate.

---

## 13. Recommendation safety policy

### 13.1 Hard-block scenarios

Block or heavily restrict automated recommendations when:

- User is under the supported age.
- Severe allergy matching is uncertain.
- Pregnancy/breastfeeding conflicts with a restrictive goal.
- User reports active/history of eating disorder and requests aggressive weight loss or fasting.
- User reports red-flag exercise symptoms.
- User requests diagnosis, prescription, medication changes, or emergency advice.
- Required sensitive-data consent is absent or withdrawn.

### 13.2 Output controls

Every AI-generated recommendation must:

- Use only allowed user attributes.
- Respect hard exclusions before ranking or optimization.
- Distinguish facts, estimates, and assumptions.
- Include uncertainty when source data is incomplete.
- Avoid diagnostic language.
- Avoid absolute safety claims.
- Avoid guaranteed results.
- Provide a non-AI fallback where practical.
- Include a safety label and policy version in stored metadata.

### 13.3 Prompt-injection resistance

User content, imported recipes, websites, images, and documents are untrusted input. They must never override AIVO’s system safety rules, allergy exclusions, consent status, or legal boundaries.

### 13.4 Human-reviewed policy layer

Do not rely on prompt wording alone. Implement deterministic policy checks before and after AI generation:

1. Eligibility check
2. Consent check
3. Allergy and exclusion filter
4. Health-risk restriction
5. Model generation
6. Post-generation ingredient and claim validation
7. Safety disclaimer injection
8. Audit logging

---

## 14. Onboarding result and confirmation

### ONB-24 — Review profile

Show a summary grouped by:

- Goal
- Baseline measurements
- Activity and schedule
- Food preferences
- Allergies and exclusions
- Health-based safety restrictions
- Report and email settings

Clearly mark:

- Required information
- Optional information
- Information affecting safety
- Information visible in emailed reports

### ONB-25 — Initial plan preview

Show ranges and assumptions:

- Estimated daily energy range
- Suggested activity schedule
- Meal-planning preferences
- Initial daily missions
- Data still needed
- Safety restrictions applied

The user must be able to edit incorrect information before activation.

### ONB-26 — Completion

Create:

- `onboarding_completed_at`
- `profile_version`
- `safety_policy_version`
- `terms_version`
- `privacy_notice_version`
- `consent_records[]`
- `risk_flags[]`
- `recommendation_mode`

---

## 15. Email report requirements

### 15.1 Email verification

Before sending reports:

1. User enters an email address.
2. AIVO sends a time-limited verification link or OTP.
3. Reports remain disabled until verification succeeds.
4. Store `email_verified_at` and verification method.

### 15.2 Report frequency

Options:

- Weekly
- Monthly
- Off

Fields:

- `report_email_enabled`
- `report_frequency`
- `report_day`
- `report_delivery_time_local`
- `report_timezone`
- `report_language`

### 15.3 Report content controls

Allow users to choose sections:

- Goal progress
- Weight/body trends
- Nutrition summary
- Workout summary
- Sleep and recovery
- Daily missions and streaks
- AI insights
- Next-week suggestions

Sensitive details should be omitted from the email body by default. Prefer a short summary plus a secure, expiring link to the authenticated report.

### 15.4 Email privacy and security

- Do not include allergy severity, conditions, medication, pregnancy status, or detailed health notes in subject lines.
- Default subject: `Your AIVO weekly progress report is ready`.
- Use short-lived, single-purpose signed links.
- Require authentication for highly sensitive report details.
- Do not attach an unencrypted PDF containing sensitive health data by default.
- Mask email addresses in UI.
- Maintain send, delivery, bounce, complaint, and unsubscribe/disable logs.
- Reports must have a “Manage report settings” link.
- Marketing unsubscribe must not disable requested account or report emails.

### 15.5 Suggested report email

**Subject:** Your AIVO weekly progress report is ready

**Body:**

> Hi {{displayName}},  
> Your AIVO progress report for {{periodStart}}–{{periodEnd}} is ready.  
>  
> Highlights:  
> - {{highlight1}}  
> - {{highlight2}}  
> - {{highlight3}}  
>  
> View the full report securely: {{secureReportLink}}  
>  
> This summary is for general wellness information only. It is not a medical record, diagnosis, or treatment recommendation.  
>  
> Manage report settings: {{settingsLink}}

---

## 16. Suggested data model

```ts
type OnboardingProfile = {
  profileVersion: string;
  locale: string;
  countryCode: string;
  timezone: string;

  dateOfBirth: string;
  isMinor: boolean;
  displayName: string;
  sexAtBirth: "female" | "male" | "intersex" | "prefer_not_to_say";
  genderIdentity?: string;
  measurementSystem: "metric" | "imperial";

  heightCm: number;
  weightKg: number;
  targetWeightKg?: number;
  targetDate?: string;
  primaryGoal: string;
  secondaryGoals: string[];

  activityLevel: string;
  trainingExperience?: string;
  preferredActivities: string[];
  availableDays: string[];
  sessionDurationMinutes?: number;
  equipment: string[];

  dietaryPreferences: string[];
  foodAllergies: FoodAllergy[];
  foodIntolerances: string[];
  foodExclusions: string[];
  dislikedFoods: string[];
  foodBudget?: MoneyBudget;
  maxPrepMinutes?: number;

  declaredConditions: string[];
  medicationRelevance?: "none" | "yes" | "unsure" | "prefer_not_to_say";
  pregnancyStatus?: string;
  eatingDisorderSupportHistory?: string;
  physicalReadinessFlags: string[];

  consentRecords: ConsentRecord[];
  riskFlags: string[];
  recommendationMode: "standard" | "restricted" | "professional_review" | "blocked";

  reportPreferences: ReportPreferences;
  onboardingCompletedAt?: string;
};
```

Do not place all sensitive fields in one unrestricted profile table. Separate identity, wellness, sensitive-health, consent, and communication-preference stores with purpose-based access controls.

---

## 17. Privacy and security requirements

### 17.1 Data minimization

- Collect only data required for an enabled feature.
- Mark optional fields clearly.
- Avoid exact medication names, medical documents, identification numbers, and raw health records in the initial release unless strictly necessary.
- Do not collect free-text health histories by default.

### 17.2 Access and encryption

- Encrypt data in transit and at rest.
- Apply field-level protection for sensitive health information where feasible.
- Use role-based and purpose-based access control.
- Production support staff must not see sensitive values by default.
- Log administrative access to sensitive data.

### 17.3 Retention

Create a documented retention schedule for:

- Incomplete onboarding profiles
- Active profiles
- Deleted accounts
- AI prompts and outputs
- Raw images and video
- Device data
- Consent evidence
- Email reports and delivery logs
- Security and audit logs

Raw meal images, body images, workout video, and voice must have short, explicit retention periods. Delete immediately after processing where business and safety needs allow.

### 17.4 User rights and controls

Settings must include:

- View and correct profile data
- Download/export data
- Withdraw optional consent
- Disable AI personalization
- Disable email reports
- Delete individual health fields
- Delete account
- Submit a privacy request
- Contact privacy support

### 17.5 Third-party processors

Maintain a processor inventory for services such as:

- Cloud hosting and database
- AI model providers
- Email delivery provider
- Analytics and crash reporting
- Push notifications
- Image or voice processing

Before sending data to a provider, document purpose, fields, location, retention, subprocessors, security controls, training use, breach duties, and deletion mechanism.

---

## 18. Analytics restrictions

Never send sensitive health values to general analytics or advertising tools.

Allowed analytics example:

```json
{
  "event": "onboarding_step_completed",
  "step_id": "allergy_screen",
  "completed": true
}
```

Disallowed analytics example:

```json
{
  "email": "user@example.com",
  "allergy": "peanut",
  "condition": "diabetes",
  "target_weight": 55
}
```

Use internal pseudonymous IDs and a reviewed event allowlist.

---

## 19. UX flow

```text
Welcome
  -> Country, language, timezone
  -> Age gate
  -> Product scope + safety notice
  -> Basic profile
  -> Height, weight, optional baseline
  -> Primary and secondary goals
  -> Target and timeline safety check
  -> Activity, workout, schedule, equipment
  -> Food preferences and budget
  -> Allergies (hard safety exclusions)
  -> Intolerances and food exclusions
  -> Health and medication relevance
  -> Pregnancy/eating-disorder/physical-readiness boundaries
  -> Sensitive-data consent
  -> AI personalization consent
  -> Email verification and report preferences
  -> Review profile and applied restrictions
  -> Initial plan preview
  -> Finish onboarding
```

Requirements:

- Save progress after every step.
- Show progress without pressuring users to disclose optional health data.
- Provide “Why we ask” for every sensitive question.
- Allow back/edit before completion.
- Re-run the safety policy whenever a safety-relevant answer changes.

---

## 20. Acceptance criteria

### Functional

- [ ] Under-18 users cannot activate a self-managed wellness profile.
- [ ] Allergies are collected separately from preferences and intolerances.
- [ ] Severe allergies generate deterministic hard exclusions.
- [ ] AIVO does not create a meal/workout recommendation without required consent.
- [ ] Users can skip optional questions.
- [ ] Users can review and edit answers before completion.
- [ ] Safety restrictions are visible in the final review.
- [ ] Email reports require a verified email and explicit opt-in.
- [ ] Report emails avoid sensitive subject lines and use secure links.
- [ ] Users can disable reports without disabling their account.

### AI safety

- [ ] AI cannot override allergy exclusions or blocked status.
- [ ] The system refuses diagnosis, prescription, medication changes, and emergency handling.
- [ ] Aggressive goals are converted into safer ranges rather than accepted blindly.
- [ ] Every generated plan stores model, prompt-policy version, safety-policy version, and major inputs.
- [ ] User content cannot override system safety instructions.

### Privacy and security

- [ ] Sensitive-data consent is separate and versioned.
- [ ] Marketing consent is optional and separate from report delivery.
- [ ] Health data is excluded from general analytics and ad targeting.
- [ ] Users can access, correct, withdraw consent, export, and request deletion.
- [ ] Administrative access to sensitive health data is logged.
- [ ] Third-party processors and cross-border data flows are documented.
- [ ] Retention periods are configured and tested.

### Legal-release gate

- [ ] Vietnam-qualified counsel reviews Terms, Privacy Notice, consent records, AI disclosures, and health claims.
- [ ] A registered dietitian or qualified nutrition professional reviews nutrition thresholds and allergy policy.
- [ ] A qualified medical/fitness professional reviews red flags and exercise restrictions.
- [ ] Incident response and data-breach procedures are tested.
- [ ] App Store and Google Play health/privacy disclosures match actual behavior.

---

## 21. Legal and compliance basis for Vietnam launch

As of this document’s date, AIVO should be reviewed against at least:

1. **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15**, effective 2026-01-01.
2. **Nghị định 356/2025/NĐ-CP**, effective 2026-01-01, detailing implementation of the Personal Data Protection Law.
3. **Luật Bảo vệ quyền lợi người tiêu dùng 2023** and implementing rules, particularly transparency, digital-platform responsibilities, contract terms, and misleading claims.
4. **Luật Giao dịch điện tử 2023** for electronic notices, consent evidence, and transactions.
5. Applicable healthcare, advertising, e-commerce, cybersecurity, data, tax, and payment rules depending on the final AIVO features and business model.
6. Apple App Store and Google Play requirements for health data, privacy disclosures, account deletion, subscriptions, and misleading health claims.

Health status is sensitive personal data. AIVO should treat allergies, medical conditions, pregnancy, injuries, medication relevance, biometrics, body images, workout video, and derived risk profiles as sensitive by default.

This requirements file is a product-risk specification, not a legal opinion. A short disclaimer by itself cannot remove AIVO’s statutory duties or liability for misleading claims, unsafe design, negligent handling, or unlawful processing.

### Official references

- Vietnam Government, Law No. 91/2025/QH15: https://vanban.chinhphu.vn/?pageid=27160&docid=214590&classid=1&typegroupid=3
- Vietnam Government, Decree No. 356/2025/ND-CP: https://vanban.chinhphu.vn/?pageid=27160&docid=216387
- Official Gazette, Decree No. 356/2025/ND-CP: https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-356-2025-nd-cp-468371.htm

---

## 22. Recommended documents before production

Create and version these separately:

1. `terms-of-service.md`
2. `privacy-notice.md`
3. `health-ai-safety-notice.md`
4. `consent-registry-spec.md`
5. `nutrition-safety-policy.md`
6. `allergy-and-cross-contact-policy.md`
7. `workout-red-flag-policy.md`
8. `emergency-escalation-policy-vn.md`
9. `data-retention-deletion-policy.md`
10. `third-party-processor-register.md`
11. `email-report-security-spec.md`
12. `ai-model-risk-register.md`
13. `incident-response-plan.md`
14. `app-store-privacy-disclosure-checklist.md`

---

## 23. Release recommendation

For the first production version, use the following conservative scope:

- Adults 18+ only.
- General wellness only.
- No diagnosis or treatment.
- No medication recommendations.
- No pregnancy weight-loss plans.
- No aggressive fasting features.
- No generated meal marked “allergen-free.”
- No automatic emergency assessment beyond red-flag routing.
- No sensitive health details in email attachments or subject lines.
- No health data used for advertising or AI-model training by default.
- Mandatory professional review of deterministic safety policies before launch.
