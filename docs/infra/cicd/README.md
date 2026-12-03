# CI/CD Runbook

This document describes the continuous integration and delivery setup for the
AIVO monorepo. It covers what runs, what each pipeline needs from you, and
how to recover when something fails.

## Contents

This document is split into 5 parts. Every section links to its place.

### [Part 1 — 1. Architecture overview](01-architecture-overview.md)

- [1. Architecture overview](01-architecture-overview.md#1-architecture-overview)
- [2. Workflows](01-architecture-overview.md#2-workflows)

### [Part 2 — 3. Runtime and dependency versions](02-runtime-and-dependency-versions.md)

- [3. Runtime and dependency versions](02-runtime-and-dependency-versions.md#3-runtime-and-dependency-versions)
- [4. GitHub secrets](02-runtime-and-dependency-versions.md#4-github-secrets)
- [5. Cloudflare configuration](02-runtime-and-dependency-versions.md#5-cloudflare-configuration)
- [6. Expo and EAS configuration](02-runtime-and-dependency-versions.md#6-expo-and-eas-configuration)

### [Part 3 — 7. The preview flow](03-the-preview-flow.md)

- [7. The preview flow](03-the-preview-flow.md#7-the-preview-flow)
- [8. The production release flow](03-the-preview-flow.md#8-the-production-release-flow)
- [9. The database migration strategy](03-the-preview-flow.md#9-the-database-migration-strategy)
- [10. Rollback](03-the-preview-flow.md#10-rollback)
- [11. Troubleshooting](03-the-preview-flow.md#11-troubleshooting)

### [Part 4 — 12. Manual configuration checklist](04-manual-configuration-checklist.md)

- [12. Manual configuration checklist](04-manual-configuration-checklist.md#12-manual-configuration-checklist)
- [13. Verifying the pipeline locally](04-manual-configuration-checklist.md#13-verifying-the-pipeline-locally)

### [Part 5 — 14. The runners of the gate](05-the-runners-of-the-gate.md)

- [14. The runners of the gate](05-the-runners-of-the-gate.md#14-the-runners-of-the-gate)
- [15. Choosing the runner](05-the-runners-of-the-gate.md#15-choosing-the-runner)
- [16. Setting up the self-hosted Mac](05-the-runners-of-the-gate.md#16-setting-up-the-self-hosted-mac)
- [17. Setting up the self-hosted Windows computer](05-the-runners-of-the-gate.md#17-setting-up-the-self-hosted-windows-computer)
- [18. Maintaining the self-hosted runners](05-the-runners-of-the-gate.md#18-maintaining-the-self-hosted-runners)
- [19. Troubleshooting the runner](05-the-runners-of-the-gate.md#19-troubleshooting-the-runner)
