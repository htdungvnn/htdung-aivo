/**
 * OTP delivery through the Cloudflare Email binding.
 *
 * The binding can only reach addresses that are verified on the account or
 * that belong to an onboarded sending domain. In local development the
 * message is captured by Miniflare instead of being delivered, so the code is
 * logged there.
 */

export type OtpEmailMessage = {
  to: string;
  code: string;
  expiresInMinutes: number;
};

export type EmailSender = {
  sendOtp: (message: OtpEmailMessage) => Promise<void>;
};

export const createEmailSender = (
  sendEmail: SendEmail,
  from: string,
  logger: { info: (message: string) => void } = console,
): EmailSender => ({
  sendOtp: async ({ to, code, expiresInMinutes }) => {
    const subject = "Your AIVO verification code";

    await sendEmail.send({
      from,
      to,
      subject,
      text: [
        `Your AIVO verification code is ${code}.`,
        "",
        `The code expires in ${expiresInMinutes} minutes.`,
        "If you did not request it, you can ignore this email.",
      ].join("\n"),
    });

    logger.info(`[auth] OTP email dispatched to ${to}`);
  },
});
