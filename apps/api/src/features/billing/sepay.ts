/**
 * The SePay payment gateway.
 *
 * SePay (https://sepay.vn) is a Vietnamese gateway: the customer pays by a
 * VietQR bank transfer, a NAPAS transfer or a card on the hosted page of
 * SePay. The integration has two halves:
 *
 * 1. The checkout. The server signs a form and the browser posts it to
 *    `https://pay.sepay.vn/v1/checkout/init`. The signature is a HMAC-SHA256
 *    of the signed fields, in the order of the form, written `name=value`
 *    and joined by commas, encoded in base64. This is exactly what the
 *    official SDKs do (`SignatureGenerator::signCheckoutFields`).
 * 2. The IPN. SePay posts a JSON notification to the IPN endpoint with the
 *    `X-Secret-Key` header holding the IPN secret chosen in the dashboard.
 *
 * Everything in this module is pure, so it is tested without the network.
 */

/** The environment of the gateway. */
export type SePayEnvironment = "sandbox" | "production";

/** The configuration of the gateway, read from the Worker bindings. */
export type SePayConfig = {
  /** The merchant id of the dashboard (`SP-TEST-…` or `SP-LIVE-…`). */
  merchantId: string;
  /** The merchant secret key (`spsk_test_…` or `spsk_live_…`). */
  secretKey: string;
  /** The secret SePay sends in `X-Secret-Key`, `null` to refuse every IPN. */
  ipnSecretKey: string | null;
  environment: SePayEnvironment;
  /** The web page SePay sends the customer back to. */
  returnUrl: string;
};

const CHECKOUT_BASE_URLS: Record<SePayEnvironment, string> = {
  sandbox: "https://pay-sandbox.sepay.vn",
  production: "https://pay.sepay.vn",
};

/** The fields the gateway includes in the signature, per the SDK. */
const SIGNED_FIELDS = new Set([
  "merchant",
  "env",
  "operation",
  "payment_method",
  "order_amount",
  "currency",
  "order_invoice_number",
  "order_description",
  "customer_id",
  "agreement_id",
  "agreement_name",
  "agreement_type",
  "agreement_payment_frequency",
  "agreement_amount_per_payment",
  "success_url",
  "error_url",
  "cancel_url",
]);

function readString(env: Record<string, unknown>, name: string): string | null {
  const value = env[name];

  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

/**
 * Read the configuration of the gateway.
 *
 * @param fallbackReturnUrl The page used when `BILLING_RETURN_URL` is not
 * set: the subscription page of the production web app.
 * @returns The configuration, or `null` when the merchant id or the secret
 * key is missing. Without them the checkout stays unavailable (501) instead
 * of sending an unsigned form.
 */
export function resolveSePayConfig(
  env: Record<string, unknown>,
  fallbackReturnUrl: string,
): SePayConfig | null {
  const merchantId = readString(env, "SEPAY_MERCHANT_ID");
  const secretKey = readString(env, "SEPAY_SECRET_KEY");

  if (!merchantId || !secretKey) {
    return null;
  }

  return {
    merchantId,
    secretKey,
    ipnSecretKey: readString(env, "SEPAY_IPN_SECRET_KEY"),
    environment:
      readString(env, "SEPAY_ENV") === "production" ? "production" : "sandbox",
    returnUrl: readString(env, "BILLING_RETURN_URL") ?? fallbackReturnUrl,
  };
}

/** The address the checkout form is posted to. */
export function sepayCheckoutUrl(environment: SePayEnvironment): string {
  return `${CHECKOUT_BASE_URLS[environment]}/v1/checkout/init`;
}

/**
 * Sign the fields of a checkout form.
 *
 * @param fields The fields, in the order of the form.
 */
export async function signSePayFields(
  fields: [string, string][],
  secretKey: string,
): Promise<string> {
  const message = fields
    .filter(([name]) => SIGNED_FIELDS.has(name))
    .map(([name, value]) => `${name}=${value}`)
    .join(",");

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secretKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(message)),
  );

  let binary = "";
  for (const byte of signature) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

/** What a checkout form is built from. */
export type SePayCheckoutInput = {
  invoiceNumber: string;
  amountVnd: number;
  description: string;
};

/**
 * Build the signed fields of a checkout form.
 *
 * The order of the fields is the order of the SDK, because the signature
 * follows the order of the form.
 */
export async function buildSePayCheckoutFields(
  config: SePayConfig,
  input: SePayCheckoutInput,
): Promise<Record<string, string>> {
  const separator = config.returnUrl.includes("?") ? "&" : "?";
  const back = (result: string) =>
    `${config.returnUrl}${separator}payment=${result}&invoice=${encodeURIComponent(input.invoiceNumber)}`;

  const fields: [string, string][] = [
    ["merchant", config.merchantId],
    ["currency", "VND"],
    ["order_amount", String(input.amountVnd)],
    ["operation", "PURCHASE"],
    ["order_description", input.description],
    ["order_invoice_number", input.invoiceNumber],
    ["success_url", back("success")],
    ["error_url", back("error")],
    ["cancel_url", back("cancel")],
  ];

  const signature = await signSePayFields(fields, config.secretKey);

  return { ...Object.fromEntries(fields), signature };
}

/** A notification of the gateway, reduced to what AIVO reads. */
export type SePayNotification = {
  type: string;
  invoiceNumber: string;
  /** The amount the gateway reports, `null` when it reports none. */
  amountVnd: number | null;
  transactionId: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asText(value: unknown): string | null {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return null;
}

function asAmount(value: unknown): number | null {
  const text = asText(value);

  if (text === null) {
    return null;
  }

  const amount = Number(text);

  return Number.isFinite(amount) ? amount : null;
}

/**
 * Read an IPN of the gateway.
 *
 * The body is untrusted input: every field is read defensively, and a body
 * without a notification type or an invoice number is refused.
 */
export function parseSePayNotification(body: unknown): SePayNotification | null {
  const root = asRecord(body);
  const order = asRecord(root?.["order"]);
  const transaction = asRecord(root?.["transaction"]);

  const type = asText(root?.["notification_type"]);
  const invoiceNumber = asText(order?.["order_invoice_number"]);

  if (!type || !invoiceNumber) {
    return null;
  }

  return {
    type,
    invoiceNumber,
    amountVnd:
      asAmount(order?.["order_amount"]) ??
      asAmount(transaction?.["transaction_amount"]),
    transactionId:
      asText(transaction?.["transaction_id"]) ?? asText(transaction?.["id"]),
  };
}
