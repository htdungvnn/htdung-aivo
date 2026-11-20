# OAuth Provider Setup Guide

This guide configures the two OAuth providers of AIVO: **Google** and
**Facebook**.

Neither provider is configured in the repository yet. A provider only becomes
active when the API has both of its credentials, so until they are set, the
sign-in screen shows the button but the API answers with
`INVALID_REQUEST` ("Unsupported sign-in provider").

```text
GOOGLE_CLIENT_ID     + GOOGLE_CLIENT_SECRET     → the Google button works
FACEBOOK_CLIENT_ID   + FACEBOOK_CLIENT_SECRET   → the Facebook button works
```

The scopes the Facebook consent screen asks for are read from the
`AUTH_FACEBOOK_SCOPES` binding of the API Worker. It is a plain variable, not
a secret, and it lives in `apps/api/wrangler.jsonc`.

The environment variables themselves are documented in
[environment.md](../environment/README.md). This document is the human checklist that
produces those values.

## Contents

This document is split into 2 parts. Every section links to its place.

### [Part 1 — How the OAuth flow works in AIVO](01-how-the-oauth-flow-works-in-aivo.md)

- [How the OAuth flow works in AIVO](01-how-the-oauth-flow-works-in-aivo.md#how-the-oauth-flow-works-in-aivo)
- [The redirect URI](01-how-the-oauth-flow-works-in-aivo.md#the-redirect-uri)
- [Google: the console setup](01-how-the-oauth-flow-works-in-aivo.md#google-the-console-setup)
- [Facebook: the dashboard setup](01-how-the-oauth-flow-works-in-aivo.md#facebook-the-dashboard-setup)
- [Storing the credentials](01-how-the-oauth-flow-works-in-aivo.md#storing-the-credentials)

### [Part 2 — Verifying the setup](02-verifying-the-setup.md)

- [Verifying the setup](02-verifying-the-setup.md#verifying-the-setup)
- [Troubleshooting](02-verifying-the-setup.md#troubleshooting)
- [The Facebook account linking problem](02-verifying-the-setup.md#the-facebook-account-linking-problem)
