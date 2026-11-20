# Environment Setup Guide

This guide explains every environment file of the AIVO monorepo: which file
holds which value, how the value reaches the code, and how the mobile app in
the development mode authenticates against the Auth Service that is already
deployed on the Cloudflare Worker.

The CI/CD side of the configuration lives in [CICD.md](../cicd/README.md). This
document is about the files on a developer machine.

## Contents

This document is split into 2 parts. Every section links to its place.

### [Part 1 — The two kinds of environment](01-the-two-kinds-of-environment.md)

- [The two kinds of environment](01-the-two-kinds-of-environment.md#the-two-kinds-of-environment)
- [The file layout](01-the-two-kinds-of-environment.md#the-file-layout)
- [Setup from a clean checkout](01-the-two-kinds-of-environment.md#setup-from-a-clean-checkout)
- [The mobile app in the development mode](01-the-two-kinds-of-environment.md#the-mobile-app-in-the-development-mode)
- [The API Worker](01-the-two-kinds-of-environment.md#the-api-worker)
- [The web app](01-the-two-kinds-of-environment.md#the-web-app)

### [Part 2 — How a value reaches the code](02-how-a-value-reaches-the-code.md)

- [How a value reaches the code](02-how-a-value-reaches-the-code.md#how-a-value-reaches-the-code)
- [The complete variable reference](02-how-a-value-reaches-the-code.md#the-complete-variable-reference)
- [The AI routing](02-how-a-value-reaches-the-code.md#the-ai-routing)
- [The subscription](02-how-a-value-reaches-the-code.md#the-subscription)
- [Verifying the setup](02-how-a-value-reaches-the-code.md#verifying-the-setup)
- [Troubleshooting](02-how-a-value-reaches-the-code.md#troubleshooting)
