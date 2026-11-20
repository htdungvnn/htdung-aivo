# AIVO Onboarding & Goal Setup Requirements — 10. Emergency and red-flag behavior

> [AIVO Onboarding & Goal Setup Requirements](README.md) · Part 2 of 3 · [← Previous](01-purpose.md) · [Next →](03-analytics-restrictions.md)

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

[AIVO Onboarding & Goal Setup Requirements](README.md) · Part 2 of 3 · [← Previous](01-purpose.md) · [Next →](03-analytics-restrictions.md)
