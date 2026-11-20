/**
 * The persistence of the referral program.
 *
 * A redemption and the days it grants are written in one batch: the row of
 * the redemption is inserted first, and every extension of the access is
 * conditioned on that row, so a repeated or concurrent redemption never
 * grants the days twice.
 */

/** The invite code of a user. */
export type ReferralCodeRow = {
  userId: string;
  code: string;
  createdAt: string;
};

/** One redemption of an invite code. */
export type ReferralRow = {
  id: string;
  inviteeUserId: string;
  inviterUserId: string;
  code: string;
  inviteeDays: number;
  inviterDays: number;
  createdAt: string;
};

/** The data of a redemption. */
export type RedeemReferralInput = {
  id: string;
  inviteeUserId: string;
  inviterUserId: string;
  code: string;
  inviteeDays: number;
  inviterDays: number;
  /** The largest number of rewarded redemptions of one inviter. */
  maxInviterRewards: number;
  /** The identifier of a subscription row created for the inviter. */
  inviterSubscriptionId: string;
  now: string;
};

/** The persistence of the referral program. */
export type ReferralRepository = {
  findCodeByUser(userId: string): Promise<ReferralCodeRow | null>;
  findCode(code: string): Promise<ReferralCodeRow | null>;
  /**
   * Store the code of a user.
   *
   * @returns False when the code is already taken, so the caller draws
   *   another one.
   */
  insertCode(row: ReferralCodeRow): Promise<boolean>;
  findByInvitee(inviteeUserId: string): Promise<ReferralRow | null>;
  /** True when `inviterUserId` was invited by `inviteeUserId`. */
  isMutual(inviteeUserId: string, inviterUserId: string): Promise<boolean>;
  /** The moment the trial of a user was started by AIVO, if it was. */
  findTrialStartedAt(userId: string): Promise<string | null>;
  countInvites(inviterUserId: string): Promise<{
    invited: number;
    rewarded: number;
    rewardedDays: number;
  }>;
  /**
   * Redeem a code and grant the days, atomically.
   *
   * @returns The stored redemption, or `null` when the invitee had already
   *   redeemed a code.
   */
  redeem(input: RedeemReferralInput): Promise<ReferralRow | null>;
};

const REFERRAL_COLUMNS = `id, invitee_user_id, inviter_user_id, code, invitee_days,
  inviter_days, created_at`;

function mapReferral(row: Record<string, unknown>): ReferralRow {
  return {
    id: String(row.id),
    inviteeUserId: String(row.invitee_user_id),
    inviterUserId: String(row.inviter_user_id),
    code: String(row.code),
    inviteeDays: Number(row.invitee_days),
    inviterDays: Number(row.inviter_days),
    createdAt: String(row.created_at),
  };
}

function mapCode(row: Record<string, unknown>): ReferralCodeRow {
  return {
    userId: String(row.user_id),
    code: String(row.code),
    createdAt: String(row.created_at),
  };
}

/**
 * The SQLite expression of "the later of a moment and now, plus N days".
 *
 * The timestamps are ISO strings with milliseconds and a `Z`, which SQLite
 * reads, and which compare in time order as plain strings.
 */
function extended(column: string, now: string, days: string): string {
  return `strftime('%Y-%m-%dT%H:%M:%fZ',
    CASE WHEN ${column} IS NOT NULL AND ${column} > ${now} THEN ${column} ELSE ${now} END,
    '+' || ${days} || ' days')`;
}

export function createD1ReferralRepository(
  db: D1Database,
): ReferralRepository {
  /**
   * The statements that give a user N more days of access.
   *
   * A paying user keeps their plan and their period gets longer. Any other
   * user gets AIVO Pro until the later of the end of their trial and now,
   * plus the days. The trial is never started twice: its start is kept.
   */
  const grantStatements = (
    userId: string,
    referralId: string,
    daysColumn: "invitee_days" | "inviter_days",
    now: string,
  ) => {
    const days = `(SELECT ${daysColumn} FROM referral WHERE id = ?2)`;
    const redeemed = `EXISTS (SELECT 1 FROM referral WHERE id = ?2 AND ${daysColumn} > 0)`;

    return [
      db
        .prepare(
          `UPDATE subscription SET
             current_period_ends_at = ${extended("current_period_ends_at", "?3", days)},
             updated_at = ?3
           WHERE user_id = ?1 AND status IN ('ACTIVE', 'PAST_DUE') AND ${redeemed}`,
        )
        .bind(userId, referralId, now),
      db
        .prepare(
          `UPDATE subscription SET
             plan = 'PRO',
             trial_started_at = COALESCE(trial_started_at, ?3),
             trial_ends_at = ${extended(
               "CASE WHEN status = 'TRIALING' THEN trial_ends_at END",
               "?3",
               days,
             )},
             current_period_started_at = CASE
               WHEN status = 'TRIALING' AND trial_ends_at > ?3
                 THEN current_period_started_at
               ELSE ?3 END,
             current_period_ends_at = ${extended(
               "CASE WHEN status = 'TRIALING' THEN trial_ends_at END",
               "?3",
               days,
             )},
             status = 'TRIALING',
             updated_at = ?3
           WHERE user_id = ?1 AND status NOT IN ('ACTIVE', 'PAST_DUE') AND ${redeemed}`,
        )
        .bind(userId, referralId, now),
    ];
  };

  return {
    async findCodeByUser(userId) {
      const row = await db
        .prepare(
          `SELECT user_id, code, created_at FROM referral_code WHERE user_id = ?1`,
        )
        .bind(userId)
        .first<Record<string, unknown>>();

      return row ? mapCode(row) : null;
    },

    async findCode(code) {
      const row = await db
        .prepare(
          `SELECT user_id, code, created_at FROM referral_code WHERE code = ?1`,
        )
        .bind(code)
        .first<Record<string, unknown>>();

      return row ? mapCode(row) : null;
    },

    async insertCode(row) {
      const result = await db
        .prepare(
          `INSERT OR IGNORE INTO referral_code (user_id, code, created_at)
           VALUES (?1, ?2, ?3)`,
        )
        .bind(row.userId, row.code, row.createdAt)
        .run();

      return Number(result?.meta?.changes ?? 0) > 0;
    },

    async findByInvitee(inviteeUserId) {
      const row = await db
        .prepare(
          `SELECT ${REFERRAL_COLUMNS} FROM referral WHERE invitee_user_id = ?1`,
        )
        .bind(inviteeUserId)
        .first<Record<string, unknown>>();

      return row ? mapReferral(row) : null;
    },

    async isMutual(inviteeUserId, inviterUserId) {
      const row = await db
        .prepare(
          `SELECT 1 AS found FROM referral
           WHERE invitee_user_id = ?2 AND inviter_user_id = ?1`,
        )
        .bind(inviteeUserId, inviterUserId)
        .first<Record<string, unknown>>();

      return row !== null && row !== undefined;
    },

    async findTrialStartedAt(userId) {
      // Only a trial that AIVO granted counts. The start of a row that was
      // given days by a referral is not a trial of its own.
      const row = await db
        .prepare(
          `SELECT created_at FROM subscription_event
           WHERE user_id = ?1 AND type = 'TRIAL_STARTED'
           ORDER BY created_at ASC
           LIMIT 1`,
        )
        .bind(userId)
        .first<Record<string, unknown>>();

      return row ? String(row.created_at) : null;
    },

    async countInvites(inviterUserId) {
      const row = await db
        .prepare(
          `SELECT COUNT(*) AS invited,
                  SUM(CASE WHEN inviter_days > 0 THEN 1 ELSE 0 END) AS rewarded,
                  SUM(inviter_days) AS rewarded_days
           FROM referral WHERE inviter_user_id = ?1`,
        )
        .bind(inviterUserId)
        .first<Record<string, unknown>>();

      return {
        invited: Number(row?.invited ?? 0),
        rewarded: Number(row?.rewarded ?? 0),
        rewardedDays: Number(row?.rewarded_days ?? 0),
      };
    },

    async redeem(input) {
      await db.batch([
        // The redemption. The limit of the inviter is read in the same
        // statement, so two concurrent redemptions never both pass it.
        db
          .prepare(
            `INSERT OR IGNORE INTO referral
               (id, invitee_user_id, inviter_user_id, code, invitee_days,
                inviter_days, created_at)
             SELECT ?1, ?2, ?3, ?4, ?5,
                    CASE WHEN (SELECT COUNT(*) FROM referral
                               WHERE inviter_user_id = ?3 AND inviter_days > 0) < ?7
                         THEN ?6 ELSE 0 END,
                    ?8`,
          )
          .bind(
            input.id,
            input.inviteeUserId,
            input.inviterUserId,
            input.code,
            input.inviteeDays,
            input.inviterDays,
            input.maxInviterRewards,
            input.now,
          ),
        // An inviter without a subscription row gets one, so the day can be
        // written.
        db
          .prepare(
            `INSERT OR IGNORE INTO subscription
               (id, user_id, plan, status, cancel_at_period_end, created_at,
                updated_at)
             SELECT ?1, ?2, 'FREE', 'FREE', 0, ?3, ?3
             WHERE EXISTS (SELECT 1 FROM referral WHERE id = ?4)`,
          )
          .bind(
            input.inviterSubscriptionId,
            input.inviterUserId,
            input.now,
            input.id,
          ),
        ...grantStatements(input.inviteeUserId, input.id, "invitee_days", input.now),
        ...grantStatements(input.inviterUserId, input.id, "inviter_days", input.now),
      ]);

      const row = await db
        .prepare(`SELECT ${REFERRAL_COLUMNS} FROM referral WHERE id = ?1`)
        .bind(input.id)
        .first<Record<string, unknown>>();

      return row ? mapReferral(row) : null;
    },
  };
}
