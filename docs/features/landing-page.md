# AIVO Landing Page Design

> Status: Implemented

## 1. Overview

Design a premium, modern landing page for AIVO.

AIVO is a mobile-first, Vietnam-first AI fitness, nutrition, and wellness platform.

The landing page must quickly communicate:

```text
AIVO understands you
        ↓
Builds your personal plan
        ↓
Connects nutrition + workout + progress
        ↓
AI Coach adapts the plan over time
```

The landing page should position AIVO as:

> One intelligent health plan built around you.

The experience should feel:

- modern
- premium
- healthy
- intelligent
- calm
- personalized
- trustworthy

Avoid a generic fitness-app aesthetic.

Avoid an aggressive bodybuilding aesthetic.

Avoid generic AI marketing patterns such as excessive gradients, glowing orbs, robots, random AI sparkles, or meaningless dashboard cards.

---

# 2. Primary Goal

The primary landing-page conversion is:

```text
Visitor
   ↓
Understand AIVO
   ↓
See personal value
   ↓
Trust the product
   ↓
Start AIVO
```

Primary CTA:

```text
Start free
```

Secondary CTA:

```text
See how it works
```

Existing authenticated users should have:

```text
Sign in
```

---

# 3. Target Audience

Primary audience:

```text
Vietnamese users
18-40

Interested in:

- losing weight
- gaining muscle
- eating better
- exercising consistently
- understanding progress
- improving daily wellness
```

AIVO should also work for users who are not gym enthusiasts.

The messaging should emphasize sustainable progress rather than extreme transformation.

---

# 4. Visual Direction

## Direction

```text
Calm Intelligence
```

Combine:

```text
Wellness
+
Technology
+
Personal intelligence
```

The interface should feel more like a personal health companion than a workout tracker.

---

# 5. Color Direction

Suggested palette:

```text
Background
#F7F8F3

Surface
#FFFFFF

Primary
#173B32

Primary Hover
#102E27

Accent
#B7F34A

Main Text
#14201C

Secondary Text
#66736D

Border
#DDE3DF

Soft Green
#E7F3E6

Soft Lavender
#EEEAFB

Error
#D84A4A
```

Use the accent color intentionally.

Do not cover the entire page with bright green.

The primary forest green should provide stability and health-oriented visual identity.

---

# 6. Typography

Typography should be:

- modern
- geometric
- readable
- highly legible on mobile
- distinctive without becoming decorative

Hero typography should feel bold and confident.

Example hierarchy:

```text
Hero
56-72px desktop
40-48px mobile

Section heading
40-52px desktop
30-36px mobile

Body
16-18px

Small/supporting
14-16px
```

Keep body text lines comfortably readable.

Avoid overly long paragraphs.

---

# 7. Layout Principles

Use:

```text
large typography
generous whitespace
strong hierarchy
rounded product cards
realistic product UI
subtle motion
clear CTA hierarchy
```

Prefer actual AIVO product concepts over stock fitness imagery.

Desktop content width:

```text
~1200-1280px
```

Section spacing:

```text
Desktop: 96-140px
Mobile: 64-96px
```

Primary card radius:

```text
20-28px
```

---

# 8. Landing Page Structure

```text
Navbar
   ↓
Hero
   ↓
How AIVO Works
   ↓
AI Coach
   ↓
Nutrition + Workout
   ↓
Pricing
   ↓
Progress
   ↓
Personalization
   ↓
Vietnam-first
   ↓
Final CTA
   ↓
Footer
```

Revision (2026-11-19): the Connected Value Strip was removed because it
repeated the hero and How AIVO Works, and Pricing moved up to follow the
three sections that show the value. On a 390px phone the pricing used to
start after about eleven screens. Section 12 is kept as history.

---

# 9. Navigation

Desktop:

```text
┌─────────────────────────────────────────────────────────────┐
│ AIVO       Features   How it works   AI Coach   Progress   │
│                                          Sign in  Start free│
└─────────────────────────────────────────────────────────────┘
```

Mobile:

```text
┌──────────────────────────────┐
│ AIVO                      ☰  │
└──────────────────────────────┘
```

Navbar behavior:

- sticky
- subtle background blur after scrolling
- minimal shadow or border
- primary CTA always easy to find

Desktop navigation:

```text
Features
How it works
AI Coach
Progress
```

Right actions:

```text
Sign in

Start free
```

---

# 10. Hero Section

Hero is the highest-priority section.

Desktop layout:

```text
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  YOUR HEALTH.                  ┌───────────────────────────┐ │
│  ONE PLAN.                     │ Good morning 👋           │ │
│  BUILT AROUND YOU.             │                           │ │
│                                │ TODAY'S PLAN              │ │
│  Nutrition, training,          │                           │ │
│  progress and an AI coach      │ 1,840 kcal                │ │
│  that adapts as you do.        │ 8,240 steps               │ │
│                                │ Upper Body                │ │
│  [ Start free ]                └───────────────────────────┘ │
│  [ See how it works ]                                        │
│                                         ┌─────────────────┐  │
│                                         │ AI Coach        │  │
│                                         │                 │  │
│                                         │ Plan adjusted   │  │
│                                         │ for today.      │  │
│                                         └─────────────────┘  │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

Hero eyebrow:

```text
YOUR PERSONAL AI WELLNESS COACH
```

Hero headline:

```text
YOUR HEALTH.
ONE PLAN.
BUILT AROUND YOU.
```

Supporting copy:

```text
AIVO brings nutrition, workouts, progress tracking
and AI coaching into one plan that adapts with you.
```

Primary CTA:

```text
Start free
```

Secondary CTA:

```text
See how it works
```

Optional supporting line:

```text
Start in minutes. No credit card required.
```

Only include this statement if product behavior actually supports it.

---

# 11. Hero Product Visual

Do not use a generic stock photo.

Use AIVO's product experience as the primary visual.

Composition:

```text
                TODAY

        ┌─────────────────────┐
        │ Good morning        │
        │                     │
        │ Today's plan        │
        │                     │
        │ 1,840 kcal          │
        │ 8,240 steps         │
        │ Upper Body          │
        │                     │
        │ 3 of 5 completed    │
        └─────────────────────┘


┌─────────────────────┐
│ AI COACH            │
│                     │
│ Your sleep was      │
│ shorter last night. │
│                     │
│ I adjusted today's  │
│ workout volume.     │
└─────────────────────┘


                      ┌──────────────────┐
                      │ WEEKLY PROGRESS  │
                      │                  │
                      │          ╭──     │
                      │       ╭──╯       │
                      │   ╭───╯          │
                      │ ──╯              │
                      │                  │
                      │ +12% consistency │
                      └──────────────────┘
```

The composition should communicate:

```text
AIVO receives signals
       ↓
understands progress
       ↓
adjusts recommendations
```

---

# 12. Connected Value Strip

Immediately after Hero.

Headline:

```text
Everything connected.
Nothing tracked in isolation.
```

Layout:

```text
NUTRITION
    ↓

TRAINING
    ↓

PROGRESS
    ↓

AI COACH
    ↓

ONE ADAPTIVE PLAN
```

Desktop representation:

```text
Nutrition  +  Training  +  Progress  +  AI Coach
                         ↓
                 ONE ADAPTIVE PLAN
```

Keep this section compact.

---

# 13. How AIVO Works

Section headline:

```text
Less guessing.
More adapting.
```

Supporting copy:

```text
AIVO turns your goals, lifestyle and daily progress
into a plan that evolves with you.
```

Three-step layout:

```text
01
TELL AIVO ABOUT YOU

Goals
Lifestyle
Fitness level
Food preferences

        ↓

02
GET YOUR PLAN

Nutrition
Workouts
Daily targets
Healthy habits

        ↓

03
AIVO ADAPTS

Progress
Consistency
Feedback
Changing goals
```

Desktop:

```text
┌──────────────────┐
│ 01               │
│                  │
│ Tell AIVO        │
│ about you        │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ 02               │
│                  │
│ Get your         │
│ personal plan    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ 03               │
│                  │
│ AIVO learns      │
│ and adapts       │
└──────────────────┘
```

On desktop, cards may be horizontal.

On mobile, convert to a vertical sequence.

---

# 14. AI Coach Section

This is AIVO's signature product section.

Use dark forest-green background:

```text
#173B32
```

Headline:

```text
AN AI COACH THAT
KNOWS YOUR PLAN.
```

Supporting message:

```text
Not another chatbot.

AIVO understands your goals, nutrition,
training and progress before answering.
```

Visual:

```text
┌───────────────────────────────────┐
│ AIVO Coach                        │
│                                   │
│ YOU                               │
│ I don't have much energy today.   │
│                                   │
│ AIVO                              │
│ Let's make today lighter.         │
│                                   │
│ I've reduced your workout volume  │
│ while keeping your nutrition      │
│ target on track.                  │
│                                   │
│ TODAY'S ADJUSTMENTS               │
│                                   │
│ Workout      45 min → 30 min      │
│ Intensity    Medium → Light       │
│ Protein      120g ✓               │
│                                   │
└───────────────────────────────────┘
```

Key positioning:

```text
Generic AI

"Here is some health advice."


AIVO

"Based on your plan and progress,
here is what we're changing today."
```

Do not imply medical diagnosis.

---

# 15. Nutrition + Training Section

Headline:

```text
Built to work together.
```

Supporting copy:

```text
Your meals shouldn't ignore your training.
Your training shouldn't ignore your recovery.

AIVO keeps the whole plan connected.
```

Visual:

```text
┌─────────────────────────┐
│ NUTRITION               │
│                         │
│ 1,420 / 1,840 kcal      │
│ ████████████░░░         │
│                         │
│ Protein    92 / 120g    │
│ Carbs     154 / 210g    │
│ Fat        44 / 60g     │
│                         │
│ + Add meal              │
└─────────────────────────┘


┌─────────────────────────┐
│ TODAY'S WORKOUT         │
│                         │
│ Upper Body              │
│                         │
│ 7 exercises             │
│ ~42 min                 │
│ Medium intensity        │
│                         │
│ [ Start workout ]       │
└─────────────────────────┘
```

On desktop:

```text
Nutrition Card  ↔  Training Card
```

On mobile:

```text
Nutrition
   ↓
Training
```

---

# 16. Progress Section

Headline:

```text
SEE MORE THAN
THE NUMBER ON THE SCALE.
```

Supporting copy:

```text
Understand what's changing and what is driving it.
```

Main visual:

```text
┌───────────────────────────────────────────────┐
│ YOUR PROGRESS                                 │
│                                               │
│ Weight                         Last 12 weeks  │
│                                               │
│ 78 ─●                                         │
│      ╲                                        │
│ 76     ●──●                                   │
│            ╲                                  │
│ 74           ●──●                             │
│                  ╲                            │
│ 72                 ●                          │
│                                               │
│ -5.8 kg                                       │
│                                               │
│ Consistency     █████████░ 86%                │
│ Workouts       34                             │
│ Protein goal   81%                            │
└───────────────────────────────────────────────┘
```

Supporting cards:

```text
Body

Nutrition

Training

Habits
```

Focus on trends and consistency rather than only body weight.

---

# 17. Personalization Section

Headline:

```text
NOT A PLAN FOR
“PEOPLE LIKE YOU.”

A PLAN FOR YOU.
```

Supporting copy:

```text
AIVO builds around your actual goals,
schedule, preferences and experience.
```

Interactive-style visual:

```text
Goal
[ Lose fat ]

Workout
[ Gym ]

Schedule
[ 4 days / week ]

Time
[ 45 minutes ]

Food
[ Vietnamese ]

Experience
[ Intermediate ]

Sleep
[ ~7 hours ]

             ↓

      ┌──────────────────┐
      │ YOUR AIVO PLAN   │
      │                  │
      │ Built around you │
      └──────────────────┘
```

The visual should communicate that multiple signals influence the plan.

---

# 18. Vietnam-First Section

Headline:

```text
BUILT FOR YOUR REAL LIFE.
AND YOUR REAL FOOD.
```

Supporting copy:

```text
Health tracking shouldn't become useless
the moment you eat Vietnamese food.
```

Example food cards:

```text
┌───────────────┐
│ Phở bò        │
└───────────────┘

┌───────────────┐
│ Cơm tấm       │
└───────────────┘

┌───────────────┐
│ Bánh mì       │
└───────────────┘

┌───────────────┐
│ Bún bò        │
└───────────────┘

┌───────────────┐
│ Cơm nhà       │
└───────────────┘
```

Do not promise nutrition-database coverage that has not actually been implemented.

Present this as product direction unless supported by the current feature set.

---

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

# 32. Implementation Workflow

Before implementation:

1. Read `AGENTS.md`.
2. Read relevant product documentation.
3. Inspect the existing `apps/web`.
4. Inspect existing design tokens and shared UI components.
5. Use the `frontend-design` skill.
6. Reuse the current AIVO design system where appropriate.
7. Create an implementation plan.
8. Implement incrementally.
9. Verify with Playwright.
10. Use Chrome DevTools for console, network, layout, and performance investigation.
11. Run lint, typecheck, tests, and build.
12. Review the complete visual result and Git diff.

Do not change the product requirements while implementing the visual design.

---

# 33. Definition of Done

The landing page is complete when:

- [ ] Responsive desktop layout works.
- [ ] Responsive mobile layout works.
- [ ] Hero clearly communicates AIVO's value.
- [ ] Primary CTA is visible and functional.
- [ ] Sign-in flow points to the correct authentication route.
- [ ] AI Coach positioning is clearly communicated.
- [ ] Nutrition and workout relationship is demonstrated.
- [ ] Progress section is implemented.
- [ ] Personalization section is implemented.
- [ ] Vietnam-first positioning is represented without unsupported claims.
- [ ] Navigation works.
- [ ] Keyboard navigation works.
- [ ] Focus states are visible.
- [ ] Reduced motion is respected.
- [ ] No fake testimonials or metrics are present.
- [ ] No unsupported medical claims are present.
- [ ] Relevant Playwright tests pass.
- [ ] No blocking browser console errors remain.
- [ ] Typecheck passes.
- [ ] Lint passes.
- [ ] Production build passes.
