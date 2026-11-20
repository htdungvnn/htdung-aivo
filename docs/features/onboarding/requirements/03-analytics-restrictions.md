# AIVO Onboarding & Goal Setup Requirements — 18. Analytics restrictions

> [AIVO Onboarding & Goal Setup Requirements](README.md) · Part 3 of 3 · [← Previous](02-emergency-and-red-flag-behavior.md)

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

---

[AIVO Onboarding & Goal Setup Requirements](README.md) · Part 3 of 3 · [← Previous](02-emergency-and-red-flag-behavior.md)
