# AIVO API — Minimal Auth Design

## Goal

Google + Facebook + Email OTP using **1 D1 table only**.

## Architecture

Web/Mobile → Hono API → D1 (`users`) + KV (temporary OTP)

## D1 Schema

CREATE TABLE users (
id TEXT PRIMARY KEY,
email TEXT UNIQUE,
name TEXT,
avatar_url TEXT,
google_id TEXT UNIQUE,
facebook_id TEXT UNIQUE,
created_at INTEGER NOT NULL,
updated_at INTEGER NOT NULL
);

## API

- POST `/auth/otp/request`
- POST `/auth/otp/verify`
- POST `/auth/google`
- POST `/auth/facebook`
- GET `/auth/me` — protected

## Email OTP

request → generate secure 6-digit OTP → hash → KV TTL ~5 min → send email

verify → validate OTP → consume OTP → find/create user → issue access token

- Normalize email to lowercase.
- Rate-limit requests.
- Max ~5 verification attempts.
- Never store/log plaintext OTP.

## Google / Facebook

credential → server-side provider verification → find by provider ID → fallback to trusted/verified email → safely link/create user → issue access token

Never trust provider ID/email supplied directly by client.

## Token

Use signed short-lived access token (~1 hour).

Payload:
{ "sub": "user_id", "iat": ..., "exp": ... }

Secret → Cloudflare Worker secret.

## Auth Middleware

Bearer token → verify → validate expiration → extract `userId` → protected route.

Never trust request `userId` as authentication.

## Cloudflare Bindings

- `DB` → D1
- `AUTH_OTP` → KV
- `AUTH_SECRET` → Secret
- Google/Facebook/email credentials → Secrets

## Code Structure

src/
├── modules/auth/
│ ├── auth.routes.ts
│ ├── auth.service.ts
│ └── auth.schema.ts
└── middleware/
└── auth.middleware.ts

Follow existing repo conventions if different.

## Implementation

1. Create `users` migration.
2. Configure D1 + KV + secrets.
3. Implement token + auth middleware.
4. Implement Email OTP.
5. Implement Google login.
6. Implement Facebook login.
7. Implement `/auth/me`.
8. Add Zod + OpenAPI.
9. Test invalid/expired OTP, rate limits, provider verification, account linking, invalid/expired tokens.

## Keep It Minimal

Do NOT add initially:

- `auth_identities`
- `accounts`
- OTP D1 table
- `sessions`
- passwords
- roles/permissions
- refresh-token tables
- auth microservice
- unnecessary repository/DDD/CQRS layers

**Core:** 1 D1 `users` table + KV OTP + short-lived token. Add complexity only when a real requirement exists.
