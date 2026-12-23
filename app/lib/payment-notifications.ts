import "server-only";
import { randomUUID } from "node:crypto";
import { getServerConfig, supabase, zar } from "./payments";

type Config = NonNullable<ReturnType<typeof getServerConfig>>;
type Kind = "learner_receipt" | "staff_alert";
type Receipt = {
  paymentId: string;
  reference: string;
  customerEmail: string;
  courseTitle: string;
  amount: number;
  paidAt: string;
};
type Delivery = "sent" | "skipped" | "retry" | "failed";

const replyTo = "makabongweprojectsptyd@gmail.com";
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildPaymentEmail(kind: Kind, receipt: Receipt) {
  const lines = [
    "Makabongwe Training Institute",
    "",
    kind === "learner_receipt" ? "We have received and verified your online payment." : "A new online enrolment payment has been verified.",
    "Programme: " + receipt.courseTitle,
    "Amount paid: " + zar(receipt.amount),
    "Reference: " + receipt.reference,
    "",
    kind === "learner_receipt"
      ? "Our admissions team will contact you about the intake and onboarding. Payment does not guarantee admission."
      : "Review the private enrolment register for the applicant and follow up with admissions. No identity documents or card details are included in this alert.",
    "",
    "Questions? Contact " + replyTo + " or 081 214 8384.",
  ];
  return { subject: kind === "learner_receipt" ? "Makabongwe payment confirmed" : "Makabongwe: new paid enrolment", text: lines.join("\n") };
}

async function recordResult(config: Config, receipt: Receipt, kind: Kind, token: string, state: "sent" | "retry" | "failed", messageId?: string) {
  const path = "payment_email_notifications?payment_id=eq." + receipt.paymentId + "&kind=eq." + kind + "&attempt_token=eq." + token + "&state=eq.sending";
  try {
    const response = await supabase(config, path, {
      method: "PATCH",
      headers: { prefer: "return=minimal" },
      body: JSON.stringify({
        state,
        ...(state === "sent" ? { sent_at: new Date().toISOString(), provider_message_id: messageId } : {}),
        ...(state === "retry" ? { next_attempt_at: new Date(Date.now() + 2 * 60_000).toISOString() } : {}),
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function deliver(config: Config, receipt: Receipt, kind: Kind, recipient: string, apiKey: string, from: string): Promise<Delivery> {
  const token = randomUUID();
  try {
    const claim = await supabase(config, "rpc/claim_payment_email", {
      method: "POST",
      body: JSON.stringify({ p_payment_id: receipt.paymentId, p_kind: kind, p_token: token }),
    });
    if (!claim.ok) {
      console.warn("[payment-email] claim unavailable", { status: claim.status, kind });
      return "retry";
    }
    const claimState = await claim.json();
    if (claimState === "deferred") return "retry";
    if (claimState !== "claimed") return "skipped";
    if (!emailPattern.test(recipient) || recipient.length > 254 || recipient.endsWith(".invalid")) {
      await recordResult(config, receipt, kind, token, "failed");
      return "failed";
    }
    let response: Response;
    try {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: "Bearer " + apiKey,
          "content-type": "application/json",
          "Idempotency-Key": "mti-paid/" + receipt.paymentId + "/" + kind,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({ from, to: [recipient], reply_to: replyTo, ...buildPaymentEmail(kind, receipt) }),
      });
    } catch {
      await recordResult(config, receipt, kind, token, "retry");
      return "retry";
    }
    if (!response.ok) {
      const state = response.status === 429 || response.status >= 500 ? "retry" : "failed";
      await recordResult(config, receipt, kind, token, state);
      console.warn("[payment-email] provider response", { status: response.status, kind });
      return state;
    }
    const result = await response.json().catch(() => ({})) as { id?: string };
    if (!result.id) {
      await recordResult(config, receipt, kind, token, "retry");
      return "retry";
    }
    return await recordResult(config, receipt, kind, token, "sent", result.id) ? "sent" : "retry";
  } catch {
    // Do not log recipient, receipt content, request headers or secret keys.
    console.warn("[payment-email] delivery deferred", { kind });
    return "retry";
  }
}

export async function sendPaymentNotifications(config: Config, receipt: Receipt) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (process.env.MAKABONGWE_PAYMENT_EMAIL_DELIVERY !== "enabled" || !apiKey || !from) return { retry: false, configured: false };
  // Never send a historic receipt just because an old checkout URL is reopened.
  const startAt = Date.parse(process.env.MAKABONGWE_PAYMENT_EMAIL_START_AT || "");
  const paidAt = Date.parse(receipt.paidAt);
  if (!Number.isFinite(startAt) || !Number.isFinite(paidAt) || paidAt < startAt) return { retry: false, configured: false };
  if (!uuidPattern.test(receipt.paymentId) || !Number.isSafeInteger(receipt.amount) || receipt.amount <= 0) return { retry: false, configured: true };
  const staffEmail = process.env.MAKABONGWE_ADMISSIONS_EMAIL?.trim() || replyTo;
  const results = await Promise.all([
    deliver(config, receipt, "learner_receipt", receipt.customerEmail, apiKey, from),
    deliver(config, receipt, "staff_alert", staffEmail, apiKey, from),
  ]);
  return { retry: results.includes("retry"), configured: true };
}
