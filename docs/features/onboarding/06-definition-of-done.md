> [AIVO Onboarding Feature](README.md) · Part 6 of 6 · [← Previous](05-exit-handling.md)

# 65. Definition of Done

Onboarding is complete when:

```text
Authentication
      ↓
New User
      ↓
Onboarding
      ↓
Goal
      ↓
Profile
      ↓
Body
      ↓
Activity
      ↓
Training
      ↓
Nutrition
      ↓
Lifestyle
      ↓
Review
      ↓
Initial Plan Generation
      ↓
Plan Ready
      ↓
Home
```

and:

- [ ] server-side completion state works;
- [ ] draft/resume behavior works;
- [ ] required validation works;
- [ ] conditional steps work;
- [ ] plan completion is retry-safe;
- [ ] no duplicate plan is generated from repeated completion;
- [ ] relevant unit tests pass;
- [ ] API tests pass;
- [ ] Web flow passes relevant Playwright tests;
- [ ] Mobile flow is verified on supported targets;
- [ ] lint passes;
- [ ] typecheck passes;
- [ ] relevant builds pass;
- [ ] accessibility checks pass;
- [ ] no blocking browser errors remain;
- [ ] sensitive onboarding information is not exposed through logs;
- [ ] final implementation matches this specification.

---

[AIVO Onboarding Feature](README.md) · Part 6 of 6 · [← Previous](05-exit-handling.md)
