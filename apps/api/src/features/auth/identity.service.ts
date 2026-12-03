import type { AuthProvider, AuthUser } from "@aivo/types";

import type { AuthRepository, UserRow } from "../../db/types";
import { generateToken } from "./crypto";

/** The identity information returned by an OAuth provider. */
export type ProviderProfile = {
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  avatarUrl: string | null;
};

export type IdentityServiceContext = {
  repository: AuthRepository;
  now: () => Date;
};

export type IdentityResolution = {
  user: AuthUser;
  isNewUser: boolean;
};

function toUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Identity lookup and creation.
 *
 * Account linking is intentionally conservative: two provider identities are
 * never merged merely because they report the same email address. Linking is
 * only performed when the provider explicitly reports the email as verified
 * and the email already belongs to an existing user.
 */
export class IdentityService {
  constructor(private readonly ctx: IdentityServiceContext) {}

  /**
   * Resolve the AIVO user for a provider profile, creating the user and
   * identity when they do not exist yet.
   */
  async resolveForProvider(
    provider: AuthProvider,
    profile: ProviderProfile,
  ): Promise<IdentityResolution> {
    const existingIdentity = await this.ctx.repository.findIdentity(
      provider,
      profile.providerUserId,
    );
    if (existingIdentity) {
      const user = await this.ctx.repository.findUserById(
        existingIdentity.userId,
      );
      if (!user) {
        throw new Error("Identity points at a missing user");
      }
      return { user: toUser(user), isNewUser: false };
    }

    const now = this.ctx.now().toISOString();
    const linkedUser = await this.findLinkableUser(profile);

    if (linkedUser) {
      await this.ctx.repository.createIdentity({
        id: generateToken(16),
        userId: linkedUser.id,
        provider,
        providerUserId: profile.providerUserId,
        email: profile.email,
        emailVerified: profile.emailVerified,
        now,
      });
      return { user: toUser(linkedUser), isNewUser: false };
    }

    // The identity is not linked to an existing account, so a new one is
    // created. The email of the provider is only stored when it is still
    // free: the email column is unique, and an unverified provider email that
    // already belongs to another account must not collide with it.
    const email = await this.findFreeEmail(profile.email);

    const user = await this.ctx.repository.createUser({
      id: generateToken(16),
      email,
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl,
      now,
    });

    await this.ctx.repository.createIdentity({
      id: generateToken(16),
      userId: user.id,
      provider,
      providerUserId: profile.providerUserId,
      email: profile.email,
      emailVerified: profile.emailVerified,
      now,
    });

    return { user: toUser(user), isNewUser: true };
  }

  /**
   * Resolve the AIVO user for a verified email identity.
   */
  async resolveForEmail(
    email: string,
    emailVerified: boolean,
  ): Promise<IdentityResolution> {
    const existingIdentity = await this.ctx.repository.findIdentity(
      "email",
      email,
    );
    if (existingIdentity) {
      const user = await this.ctx.repository.findUserById(
        existingIdentity.userId,
      );
      if (!user) {
        throw new Error("Identity points at a missing user");
      }
      return { user: toUser(user), isNewUser: false };
    }

    const now = this.ctx.now().toISOString();
    const existingUser = await this.ctx.repository.findUserByEmail(email);

    if (existingUser) {
      await this.ctx.repository.createIdentity({
        id: generateToken(16),
        userId: existingUser.id,
        provider: "email",
        providerUserId: email,
        email,
        emailVerified,
        now,
      });
      return { user: toUser(existingUser), isNewUser: false };
    }

    const user = await this.ctx.repository.createUser({
      id: generateToken(16),
      email,
      displayName: null,
      avatarUrl: null,
      now,
    });

    await this.ctx.repository.createIdentity({
      id: generateToken(16),
      userId: user.id,
      provider: "email",
      providerUserId: email,
      email,
      emailVerified,
      now,
    });

    return { user: toUser(user), isNewUser: true };
  }

  /**
   * The sign-in methods linked to a user.
   *
   * The identifier of the provider never leaves the service: the caller only
   * learns which methods are linked and whether the provider had verified
   * the address.
   */
  async listForUser(
    userId: string,
  ): Promise<
    Array<{
      provider: AuthProvider;
      email: string | null;
      emailVerified: boolean;
      createdAt: string;
    }>
  > {
    const rows = await this.ctx.repository.listIdentitiesByUser(userId);

    return rows.map((row) => ({
      provider: row.provider,
      email: row.email,
      emailVerified: row.emailVerified,
      createdAt: row.createdAt,
    }));
  }

  /**
   * Find a user that a provider identity may safely be linked to.
   *
   * Only a provider-verified email may participate in linking. An unverified
   * email never links, which prevents account takeover through a provider
   * account that merely claims an address.
   */
  private async findLinkableUser(
    profile: ProviderProfile,
  ): Promise<UserRow | null> {
    if (!profile.email || !profile.emailVerified) {
      return null;
    }
    return this.ctx.repository.findUserByEmail(profile.email);
  }

  /**
   * Resolve the email a new account may store.
   *
   * The email column of a user is unique. A provider that reports an
   * unverified email that already belongs to another account must not create
   * a second account with the same address, because the insert would fail.
   * The account is therefore created without the email, and the identity
   * still keeps the address for the audit trail.
   *
   * @returns The email to store, or `null` when the address is already taken.
   */
  private async findFreeEmail(email: string | null): Promise<string | null> {
    if (!email) {
      return null;
    }
    const existing = await this.ctx.repository.findUserByEmail(email);
    return existing ? null : email;
  }
}
