import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/*
  THE PAYMENT SLOT (Stage 12c, D5, D40).

  Every payment company plugs in here with the same two jobs:
    1. start(payment) → where to send the buyer to pay (their secure page)
    2. readMessage(request) → check that a "paid / failed" message really
       came from them (signature), and say what it means.
  Checkout and custom deposits never talk to a company directly, so switching
  from the test payment to Safepay or PayFast later only changes this folder.

  Today only "test" is available: paying happens on our own test box, and
  messages can be simulated with a shared secret (PAYMENT_TEST_SECRET) to
  try the whole server path. Real companies are added once the business is
  registered and approved (docs/GO-LIVE-PAYMENTS.md).
*/

export type PaymentKind = "checkout" | "custom_deposit";

export interface PaymentStart {
  kind: PaymentKind;
  targetId: string;
  amount: number; // whole rupees
  description: string;
  returnUrl: string;
}

export interface PaymentMessage {
  kind: PaymentKind;
  targetId: string;
  reference: string; // the company's own transaction id
  amount: number;
  success: boolean;
}

export interface PaymentProvider {
  name: string;
  /** null = pay on our own test box (no redirect) */
  start(p: PaymentStart): Promise<{ redirectUrl: string } | null>;
  /** null = not a valid message (bad signature or shape) */
  readMessage(rawBody: string, headers: Headers): Promise<PaymentMessage | null>;
}

const UUID = /^[0-9a-f-]{36}$/i;

/** Constant-time comparison of two hex signatures. */
export function sameSignature(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

export function signBody(secret: string, rawBody: string): string {
  return createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}

/** The test provider: our own pretend payment box + signed test messages. */
const testProvider: PaymentProvider = {
  name: "test",
  async start() {
    return null;
  },
  async readMessage(rawBody, headers) {
    const secret = process.env.PAYMENT_TEST_SECRET;
    const sig = headers.get("x-signature") ?? "";
    if (!secret || secret.length < 24 || !sameSignature(signBody(secret, rawBody), sig)) return null;
    let m: unknown;
    try {
      m = JSON.parse(rawBody);
    } catch {
      return null;
    }
    const o = m as Record<string, unknown>;
    if (
      (o.kind !== "checkout" && o.kind !== "custom_deposit") ||
      typeof o.targetId !== "string" ||
      !UUID.test(o.targetId) ||
      typeof o.reference !== "string" ||
      !/^[A-Za-z0-9_-]{4,120}$/.test(o.reference) ||
      !Number.isInteger(o.amount) ||
      typeof o.success !== "boolean"
    ) {
      return null;
    }
    return { kind: o.kind, targetId: o.targetId, reference: o.reference, amount: o.amount as number, success: o.success };
  },
};

const providers: Record<string, PaymentProvider> = { test: testProvider };

export function getProvider(name: string): PaymentProvider | null {
  return providers[name] ?? null;
}

/** The company used for new payments (PAYMENT_PROVIDER, default "test"). */
export function activeProvider(): PaymentProvider {
  return getProvider(process.env.PAYMENT_PROVIDER ?? "test") ?? testProvider;
}
