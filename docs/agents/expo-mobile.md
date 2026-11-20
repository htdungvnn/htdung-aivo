# Expo mobile skills

> [← AGENTS.md](../../AGENTS.md) · [All agent instructions](README.md)

This file is part of the instructions of the coding agents. The rules of the root `AGENTS.md` always apply.

## Expo Mobile Skill Routing

These instructions apply to all tasks involving:

- `apps/mobile/**`
- Expo
- React Native
- iOS or Android
- Mobile UI/UX
- Mobile navigation
- Native device capabilities
- EAS Build, Update, Submit, or deployment

### Mandatory Skill Selection

Before designing, planning, implementing, reviewing, debugging, or modifying the AIVO mobile application:

1. Inspect the available Expo skills under `.cursor/skills/`.
2. Read the `SKILL.md` file of the most relevant Expo skill.
3. Select only the skill or small combination of skills required for the task.
4. Follow the selected skill instructions before changing code.
5. Do not load every Expo skill by default.
6. Do not use generic React Native assumptions when an applicable Expo skill exists.
7. If several skills are relevant, start with the primary skill and add supporting skills only when necessary.

### Expo Skill Routing

| Task                                                                | Primary Skill            | Supporting Skill           |
| ------------------------------------------------------------------- | ------------------------ | -------------------------- |
| Understand an Expo project or choose an Expo approach               | `expo-overview`          | Relevant feature skill     |
| Routes, tabs, stacks, layouts, deep links, protected routes         | `expo-router`            | `expo-overview`            |
| Design or implement a mobile screen/user flow                       | `expo-ui`                | `expo-design-system`       |
| Native-looking iOS/Android interfaces                               | `expo-native-ui`         | `expo-ui`                  |
| Colors, typography, spacing, tokens, dark mode, reusable components | `expo-design-system`     | `expo-ui`                  |
| Animation, gestures, transitions, haptics                           | `expo-animation`         | `expo-ui`                  |
| API requests, server state, caching, synchronization, offline data  | `expo-data-fetching`     | `expo-overview`            |
| Custom native module                                                | `expo-module`            | `expo-dev-client`          |
| Native capability requiring a development build                     | `expo-dev-client`        | Relevant feature skill     |
| Expo SDK upgrade or dependency compatibility                        | `expo-upgrade`           | `expo-overview`            |
| EAS Build / App Store / Google Play release                         | `eas-app-stores`         | `expo-overview`            |
| EAS Update / OTA updates                                            | `eas-update`             | `expo-overview`            |
| Mobile CI/CD                                                        | `eas-workflows`          | `eas-app-stores`           |
| Expo / React Native debugging                                       | Most relevant Expo skill | `systematic-debugging`     |
| Large mobile feature                                                | Most relevant Expo skill | Superpowers planning + TDD |

Always use the actual available skill names under `.cursor/skills/`.

If a listed skill is unavailable, choose the closest installed Expo skill instead of inventing a skill.

### AIVO Mobile Design Workflow

For every AIVO mobile UI/UX task:

1. Read the relevant feature specification from `docs/features/`.
2. Inspect the existing implementation in `apps/mobile/`.
3. Identify the user goal and primary action.
4. Select the most relevant Expo skill.
5. Use `frontend-design` as a supporting skill for visual direction when appropriate.
6. Treat Expo skills as the authority for React Native and mobile implementation.
7. Reuse the existing AIVO design system and shared components.
8. Implement the smallest complete vertical flow.
9. Verify the UI on both iOS and Android when possible.
10. Verify loading, empty, error, offline, permission-denied, and success states.

Default skill routing for a new AIVO mobile screen:

```text
Feature specification
        ↓
appropriate Expo Skill
        ↓
expo-ui
        ↓
expo-design-system
        ↓
expo-router (if navigation changes)
        ↓
expo-animation (only if motion benefits UX)
        ↓
frontend-design (visual refinement)
```

### Skill Responsibilities

#### Expo Skills

Expo skills are the primary authority for:

- Expo architecture
- React Native implementation
- Expo Router
- Native platform behavior
- Mobile components
- Safe areas
- Keyboard behavior
- Gestures
- Animations
- Native permissions
- Development builds
- Expo SDK compatibility
- EAS Build
- EAS Update
- Mobile deployment

#### `frontend-design`

Use `frontend-design` for:

- Visual hierarchy
- Screen composition
- Modern UI direction
- Color usage
- Typography refinement
- Component appearance
- Interaction design
- UX consistency

Do not let `frontend-design` introduce web-only concepts into `apps/mobile`, including:

- HTML
- DOM APIs
- browser-specific APIs
- CSS-only solutions
- hover-dependent interactions
- web layout assumptions

Expo skills take precedence when `frontend-design` recommendations conflict with React Native or Expo conventions.

#### Superpowers

Use Superpowers for engineering workflow:

- Brainstorming
- Requirements analysis
- Implementation planning
- Test-driven development
- Systematic debugging
- Verification before completion

Responsibility hierarchy:

```text
Superpowers
    → HOW the task should be approached

Expo Skills
    → HOW the mobile feature should be implemented

frontend-design
    → HOW the experience should look and feel

AIVO feature specification
    → WHAT the feature must accomplish
```

### AIVO Mobile Design Requirements

All new AIVO mobile UI should follow the AIVO product direction:

- Modern wellness and fitness experience
- Dark-first design
- Green gradient used intentionally
- High readability
- Accessible contrast
- Clear visual hierarchy
- Minimum `44 × 44` point touch targets
- Safe-area support
- Keyboard-aware forms
- Responsive layouts for common phone sizes
- Appropriate iOS and Android behavior
- Smooth but restrained animations
- Fast access to primary actions
- Consistent spacing and typography
- Reuse shared components
- Reuse AIVO design tokens

Do not hardcode:

- colors
- typography
- spacing
- border radius
- shadows

when corresponding AIVO design tokens already exist.

### AIVO Architecture Constraints

When implementing mobile features:

- Keep mobile application code inside `apps/mobile`.
- Preserve the existing Expo Router architecture.
- Reuse shared workspace packages when appropriate.
- Prefer Expo SDK capabilities before introducing additional dependencies.
- Prefer Expo-compatible React Native packages.
- Do not introduce browser-only libraries into the mobile app.
- Avoid unnecessary native dependencies.

For AI Coach and workout functionality:

```text
Camera / Sensors
       ↓
On-device detection
       ↓
Pose / Action calculation
       ↓
Realtime correction
       ↓
Text-to-Speech feedback
       ↓
Workout session result
       ↓
Structured/raw session data
       ↓
AIVO API
       ↓
AI analysis
```

Rules:

- Keep real-time workout detection on-device.
- Do not depend on server round-trips for real-time pose correction.
- Prefer deterministic calculations for immediate exercise feedback.
- Use text-to-speech for appropriate real-time guidance.
- Send structured workout results or required raw session data to the server for long-term analysis.
- Do not upload continuous camera footage unless explicitly required and privacy requirements are satisfied.

### Mobile UI States

Every new screen must consider relevant states:

- Initial loading
- Refreshing
- Empty data
- Partial data
- API failure
- Offline
- Permission not determined
- Permission denied
- Authentication expiration
- Validation errors
- Successful completion
- Background → foreground transition

Do not implement only the ideal success state.

### Verification

Before considering an AIVO mobile task complete:

1. Confirm that the appropriate Expo skill was selected.
2. Run the relevant type-check.
3. Run linting.
4. Run available tests for the affected workspace.
5. Start the Expo app when runtime verification is possible.
6. Verify the affected flow on iOS.
7. Verify Android-specific behavior when possible.
8. Check small-screen layouts.
9. Check safe-area behavior.
10. Check keyboard behavior when forms are involved.
11. Check dark theme and accessibility contrast.
12. Check loading, error, empty, and offline states.
13. Confirm no web-only APIs were introduced.

### Completion Report

For mobile tasks, include:

```text
Expo skills used:
- <skill-name>: <reason>

Supporting skills used:
- <skill-name>: <reason>

Verification:
- Type-check: passed | failed | not run
- Lint: passed | failed | not run
- Tests: passed | failed | not run
- iOS: verified | not verified
- Android: verified | not verified
```

### Expo MCP Routing

For tasks involving `apps/mobile/**`:

- Use the appropriate Expo Skill first for implementation guidance.
- Use Expo MCP when current Expo documentation, Expo tooling, runtime inspection, simulator interaction, or Expo-specific debugging is required.
- Use Context7 for third-party library documentation that is not covered by Expo.
- Prefer Expo MCP over generic web search for Expo-specific implementation details.
- Do not call Expo MCP when the local Expo Skill and existing project code already provide sufficient information.

Routing:

````text
AIVO Mobile Task
        ↓
Relevant Expo Skill
        ↓
Need current Expo knowledge/tooling?
        │
        ├── Yes → Expo MCP
        │
        └── No → Continue
        ↓
Third-party library?
        │
        └── Yes → Context7
        ↓
Implement
        ↓
Verify
````
