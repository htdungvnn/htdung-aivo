> [AIVO Onboarding Feature](README.md) · Part 2 of 6 · [← Previous](01-product-goal.md) · [Next →](03-lifestyle.md)

# 14. Body Profile

Collect:

```text
Height
Current weight
```

Optional based on goal:

```text
Target weight
```

UI example:

```text
Tell us where you're starting.

Height

        172 cm

Weight

        78 kg


            [ Continue ]
```

Do not make weight visually dominant.

AIVO is broader than weight loss.

---

# 15. Target Weight

Only show this question when relevant.

For example:

```text
Lose fat
Build muscle if weight target is useful
```

Question:

```text
Do you have a target weight?
```

Options:

```text
Yes

Not sure yet
```

If yes:

```text
72 kg
```

Allow:

```text
Skip / Not sure
```

Do not force users to invent a target.

---

# 16. Activity Level

Question:

```text
What does a normal day look like?
```

Options should use concrete descriptions rather than vague labels.

Example:

```text
Mostly sitting

Desk work and little daily movement.


Lightly active

Some walking or standing during the day.


Active

Regular movement throughout most days.


Very active

Physical work or high daily activity.
```

Avoid presenting only:

```text
Sedentary
Light
Moderate
Very Active
```

without explanation.

---

# 17. Training Experience

Question:

```text
How experienced are you with training?
```

Options:

```text
I'm just starting

I've trained occasionally

I train regularly

I'm experienced
```

This information may influence:

```text
exercise complexity
volume
instructions
progression
```

---

# 18. Workout Location

Question:

```text
Where do you usually want to train?
```

Allow multiple selections if the planning engine supports them.

Options:

```text
Gym

Home

Outdoors

No preference
```

---

# 19. Available Equipment

Only ask if exercise planning uses the information.

Example options:

```text
Full gym

Dumbbells

Resistance bands

Bodyweight only

Cardio equipment

Other
```

For:

```text
Full gym
```

detailed equipment selection should generally be unnecessary during initial onboarding.

Keep onboarding short.

---

# 20. Workout Frequency

Question:

```text
How many days can you realistically train each week?
```

Control:

```text
1  2  3  [4]  5  6  7
```

Supporting copy:

```text
Choose what fits your real schedule,
not your perfect week.
```

This is an important AIVO principle.

Prefer sustainable targets over maximum effort.

---

# 21. Workout Duration

Question:

```text
How much time do you usually have?
```

Options:

```text
20 min

30 min

45 min

60 min

60+ min
```

Example:

```text
How much time do you have
for most workouts?

[ 20 ] [ 30 ] [ 45 ]

[ 60 ] [ 60+ ]

Most days, 45 minutes

            [ Continue ]
```

---

# 22. Workout Preferences

Optional initial preferences:

```text
Strength training

Cardio

Walking

Running

Mobility

Mixed
```

Do not create a long list of sports unless AIVO actually supports planning for them.

---

# 23. Nutrition Introduction

Transition screen:

```text
Training is only part
of your plan.

Let's make nutrition work
with your real life.
```

CTA:

```text
Continue
```

This creates a natural transition instead of abruptly switching questionnaire topics.

---

# 24. Nutrition Style

Question:

```text
How do you prefer to eat?
```

Options may include:

```text
No specific preference

Balanced

High protein

Vegetarian

Vegan
```

Only expose dietary modes AIVO can actually support.

Do not list unsupported nutrition strategies for the sake of variety.

---

# 25. Vietnamese Food Context

Because AIVO is Vietnam-first:

Question:

```text
What does eating normally look like for you?
```

Potential choices:

```text
Mostly Vietnamese meals

A mix of Vietnamese and international food

I cook most meals

I eat out often
```

This can later help:

```text
food suggestions
meal planning
tracking experience
```

But only collect it if the product actually uses the value.

---

# 26. Food Restrictions

Question:

```text
Anything AIVO should avoid?
```

Categories:

```text
Allergies

Dietary restrictions

Foods I avoid
```

This information requires careful handling.

Do not imply AIVO can medically validate allergies.

Example warning where appropriate:

```text
Always verify ingredients yourself when
managing a serious food allergy.
```

---

[AIVO Onboarding Feature](README.md) · Part 2 of 6 · [← Previous](01-product-goal.md) · [Next →](03-lifestyle.md)
