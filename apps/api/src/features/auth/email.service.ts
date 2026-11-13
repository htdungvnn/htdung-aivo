/**
 * Email delivery abstraction.
 *
 * The authentication domain depends on this interface only, so the delivery
 * infrastructure can be replaced without touching authentication logic.
 */
export interface EmailService {
  sendOtp(input: {
    email: string;
    code: string;
    expiresInMinutes: number;
  }): Promise<void>;
}

/** The subset of the Cloudflare `send_email` binding that we rely on. */
export type SendEmailBinding = {
  send(message: {
    from: string;
    to: string;
    subject: string;
    text: string;
    html?: string;
  }): Promise<unknown>;
};

/**
 * Build the OTP email body.
 *
 * The email must not contain health, nutrition or other sensitive personal
 * information.
 */
export function buildOtpEmail(input: {
  code: string;
  expiresInMinutes: number;
}): { subject: string; text: string; html: string } {
  const subject = "Your AIVO verification code";
  const text = [
    "Your AIVO verification code is:",
    "",
    input.code,
    "",
    `This code expires in ${input.expiresInMinutes} minutes.`,
    "",
    "If you did not request this code, you can ignore this email.",
    "",
    "AIVO",
  ].join("\n");

  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;line-height:1.5">
<p>Your AIVO verification code is:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:6px;margin:16px 0">${input.code}</p>
<p>This code expires in ${input.expiresInMinutes} minutes.</p>
<p>If you did not request this code, you can ignore this email.</p>
<p>AIVO</p>
</div>`;

  return { subject, text, html };
}

/**
 * Create an email service backed by the Cloudflare Email Service binding.
 */
export function createCloudflareEmailService(
  binding: SendEmailBinding,
  from: string,
): EmailService {
  return {
    async sendOtp(input) {
      const message = buildOtpEmail(input);
      await binding.send({
        from,
        to: input.email,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
    },
  };
}
