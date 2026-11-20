> [AIVO Landing Page Design](README.md) · Part 3 of 4 · [← Previous](02-connected-value-strip.md) · [Next →](04-implementation-workflow.md)

# 19. Final CTA

End with a strong, simple section.

Background:

```text
#B7F34A
```

or:

```text
#173B32
```

depending on final page balance.

Headline:

```text
YOUR PLAN STARTS
WITH YOU.
```

Supporting copy:

```text
Tell AIVO where you are today.
We'll help you figure out what comes next.
```

Primary CTA:

```text
Start free
```

Secondary:

```text
Sign in
```

Visual should remain minimal.

Do not put another large product dashboard here.

---

# 20. Footer

Structure:

```text
AIVO

Your AI wellness companion.


PRODUCT

Features
AI Coach
Progress


COMPANY

About
Contact


LEGAL

Terms
Privacy


© AIVO
```

Only include links/routes that actually exist or are intentionally part of the implementation scope.

---

# 21. Responsive Behavior

Desktop:

```text
Hero:
50% copy
50% product visual

Feature sections:
2-column where appropriate

Max width:
~1280px
```

Tablet:

```text
Reduce headline size
Maintain 2-column sections where readable
Stack complex compositions
```

Mobile:

```text
Single column
Full-width CTA
Product visuals stacked
Cards horizontally scrollable only when justified
Minimum comfortable touch targets
Reduced decorative motion
```

Hero mobile order:

```text
Eyebrow
↓
Headline
↓
Description
↓
Primary CTA
↓
Secondary CTA
↓
Product visual
```

---

# 22. Motion

Motion should communicate behavior, not decoration.

Good examples:

```text
progress line draws in
AI adjustment card enters
daily goal updates
cards subtly respond to hover
section content reveals on scroll
```

Avoid:

```text
constant floating objects
excessive parallax
large glowing blobs
random particles
continuous distracting animation
```

Respect:

```text
prefers-reduced-motion
```

---

# 23. Accessibility

Requirements:

- semantic HTML
- keyboard-accessible navigation
- visible focus states
- sufficient contrast
- descriptive button labels
- appropriate heading hierarchy
- accessible navigation menu
- minimum practical touch targets
- content does not depend solely on color
- reduced-motion support
- product mockups do not hide critical information inside inaccessible images

---

# 24. SEO Structure

Page title direction:

```text
AIVO - AI Coach for Nutrition, Fitness & Progress
```

Meta description direction:

```text
Build a personalized plan for nutrition, workouts and progress
with an AI coach that adapts with you.
```

Use one primary:

```text
H1
```

for the Hero.

Use logical:

```text
H2
```

headings for major product sections.

Do not fill the page with keyword-stuffed marketing copy.

---

# 25. Component Structure

Suggested Web structure:

```text
apps/web/src/features/landing/
├── components/
│   ├── navbar.tsx
│   ├── hero.tsx
│   ├── product-preview.tsx
│   ├── value-strip.tsx
│   ├── how-it-works.tsx
│   ├── ai-coach-section.tsx
│   ├── nutrition-training-section.tsx
│   ├── progress-section.tsx
│   ├── personalization-section.tsx
│   ├── vietnam-first-section.tsx
│   ├── final-cta.tsx
│   └── footer.tsx
│
└── landing-page.tsx
```

Adapt to the existing repository structure instead of creating duplicate architecture.

---

# 26. CTA Behavior

Primary CTA:

```text
Start free
```

If unauthenticated:

```text
Start free
   ↓
/login
```

or the approved authentication route.

Sign in:

```text
Sign in
  ↓
/login
```

If already authenticated:

```text
Landing page
   ↓
Open App / Dashboard
```

Do not hardcode routes before checking the existing routing architecture.

---

# 27. UI States

Required states where applicable:

```text
default
hover
focus
active
loading
disabled
error
```

Navbar requires:

```text
desktop
mobile
mobile-menu-open
scrolled
```

Interactive demo/product components must degrade gracefully when JavaScript or animation is unavailable.

---

# 28. Performance

Landing page should prioritize:

```text
fast initial render
minimal blocking JavaScript
optimized images
optimized fonts
lazy loading below-the-fold visuals
limited animation libraries
stable layouts
```

Do not ship large JavaScript dependencies only for decorative effects.

Prefer CSS for simple visual transitions.

---

# 29. Design Principles

The page should communicate AIVO through the product.

Prefer:

```text
realistic AIVO interface
specific user scenarios
meaningful health data
clear product relationships
intentional typography
strong hierarchy
```

Avoid:

```text
generic AI gradients
stock gym photography
before/after body transformations
random health icons
fake testimonials
fake user counts
fake ratings
fake medical claims
fake performance statistics
```

Never invent social proof.

---

# 30. Primary Story

The landing page should ultimately tell one story:

```text
YOU
 ↓
Goals + Lifestyle + Preferences
 ↓
AIVO
 ↓
Personal Plan
 ├── Nutrition
 ├── Training
 ├── Habits
 └── Daily Targets
 ↓
Your Real Progress
 ↓
AI Learns
 ↓
Plan Adapts
 ↓
Better Next Step
```

This loop is the central AIVO product story.

---

# 31. Landing Page Flow

Final recommended page order:

```text
01  Navbar

02  Hero
    "Your health. One plan. Built around you."

03  How AIVO Works
    Tell us → Plan → Adapt

04  AI Coach
    AIVO's key differentiator

05  Nutrition + Training
    Show connected product experience

06  Pricing
    Start free, the Pro trial, the paid plans

07  Progress
    Show improvement and consistency

08  Personalization
    Demonstrate why every plan is different

09  Vietnam-first
    Show local relevance

10  Final CTA
    Start free

11  Footer
```

---

[AIVO Landing Page Design](README.md) · Part 3 of 4 · [← Previous](02-connected-value-strip.md) · [Next →](04-implementation-workflow.md)
