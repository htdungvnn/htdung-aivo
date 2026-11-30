import { normalizeEmail } from "./auth.schema";

export type User = {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
  googleId: string | null;
  facebookId: string | null;
  createdAt: number;
  updatedAt: number;
};

type UserRow = {
  id: string;
  email: string | null;
  name: string | null;
  avatar_url: string | null;
  google_id: string | null;
  facebook_id: string | null;
  created_at: number;
  updated_at: number;
};

const toUser = (row: UserRow): User => ({
  id: row.id,
  email: row.email,
  name: row.name,
  avatarUrl: row.avatar_url,
  googleId: row.google_id,
  facebookId: row.facebook_id,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const now = (): number => Date.now();

export const createUserRepository = (db: D1Database) => {
  const findById = async (id: string): Promise<User | null> => {
    const row = await db
      .prepare("SELECT * FROM users WHERE id = ? LIMIT 1")
      .bind(id)
      .first<UserRow>();

    return row ? toUser(row) : null;
  };

  const findByEmail = async (email: string): Promise<User | null> => {
    const row = await db
      .prepare("SELECT * FROM users WHERE email = ? LIMIT 1")
      .bind(normalizeEmail(email))
      .first<UserRow>();

    return row ? toUser(row) : null;
  };

  const findByGoogleId = async (googleId: string): Promise<User | null> => {
    const row = await db
      .prepare("SELECT * FROM users WHERE google_id = ? LIMIT 1")
      .bind(googleId)
      .first<UserRow>();

    return row ? toUser(row) : null;
  };

  const findByFacebookId = async (facebookId: string): Promise<User | null> => {
    const row = await db
      .prepare("SELECT * FROM users WHERE facebook_id = ? LIMIT 1")
      .bind(facebookId)
      .first<UserRow>();

    return row ? toUser(row) : null;
  };

  const insertUser = async (
    user: Omit<User, "createdAt" | "updatedAt">,
  ): Promise<User> => {
    const timestamp = now();

    await db
      .prepare(
        `INSERT INTO users
           (id, email, name, avatar_url, google_id, facebook_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        user.id,
        user.email,
        user.name,
        user.avatarUrl,
        user.googleId,
        user.facebookId,
        timestamp,
        timestamp,
      )
      .run();

    const created = await findById(user.id);

    if (!created) {
      throw new Error("User row vanished right after insertion");
    }

    return created;
  };

  const linkGoogleId = async (id: string, googleId: string): Promise<void> => {
    await db
      .prepare("UPDATE users SET google_id = ?, updated_at = ? WHERE id = ?")
      .bind(googleId, now(), id)
      .run();
  };

  const linkFacebookId = async (id: string, facebookId: string): Promise<void> => {
    await db
      .prepare("UPDATE users SET facebook_id = ?, updated_at = ? WHERE id = ?")
      .bind(facebookId, now(), id)
      .run();
  };

  const linkEmail = async (id: string, email: string): Promise<void> => {
    await db
      .prepare("UPDATE users SET email = ?, updated_at = ? WHERE id = ?")
      .bind(normalizeEmail(email), now(), id)
      .run();
  };

  const updateProfile = async (
    id: string,
    profile: { name?: string | null; avatarUrl?: string | null },
  ): Promise<void> => {
    await db
      .prepare(
        "UPDATE users SET name = COALESCE(?, name), avatar_url = COALESCE(?, avatar_url), updated_at = ? WHERE id = ?",
      )
      .bind(profile.name ?? null, profile.avatarUrl ?? null, now(), id)
      .run();
  };

  return {
    findById,
    findByEmail,
    findByGoogleId,
    findByFacebookId,
    insertUser,
    linkGoogleId,
    linkFacebookId,
    linkEmail,
    updateProfile,
  };
};

export type UserRepository = ReturnType<typeof createUserRepository>;
