-- AIVO users table.
--
-- One table holds every identity a user can sign in with. Google and Facebook
-- provider ids are nullable and unique, so a user may hold several providers.
-- A nullable `email` is unique too: SQLite treats NULLs as distinct, which lets
-- many provider-only accounts coexist.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT UNIQUE,
  name TEXT,
  avatar_url TEXT,
  google_id TEXT UNIQUE,
  facebook_id TEXT UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_google_id ON users (google_id);
CREATE INDEX IF NOT EXISTS idx_users_facebook_id ON users (facebook_id);
