import "server-only";
import { randomUUID } from "node:crypto";
import { getServerConfig, supabase, zar } from "./payments";
import { brandedSender, instituteEmail, renderInstituteEmail } from "./institute-email";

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

const replyTo = instituteEmail.contact;
type ProviderPayload = ReturnType<typeof buildPaymentEmail> & { from: string; to: string[]; reply_to: string };
type LedgerState = "sent" | "retry" | "failed" | "reconcile";
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildPaymentEmail(kind: Kind, receipt: Receipt) {
  const learner = kind === "learner_receipt";
  const date = new Date(receipt.paidAt);
  const paidDate = Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-ZA", {
    dateStyle: "long", timeStyle: "short", timeZone: "Africa/Johannesburg",
  }).format(date) + " SAST" : "Not available";
  return renderInstituteEmail({
    subject: learner ? "Makabongwe | Payment confirmed" : "Makabongwe | New paid enrolment",
    heading: learner ? "Payment confirmed" : "New paid enrolment",
    message: learner
      ? "Thank you for your payment. We have received and verified your online enrolment payment."
      : "A new online enrolment payment has been received and verified.",
    details: [
      { label: "Programme", value: receipt.courseTitle },
      { label: "Amount paid", value: zar(receipt.amount) + " (ZAR)" },
      { label: "Payment reference", value: receipt.reference },
      { label: "Payment date", value: paidDate },
    ],
    note: learner
      ? "Please keep this confirmation for your records. Our admissions team will contact you about the intake and onboarding. Payment does not guarantee admission."
      : "Review the private enrolment register for the applicant and follow up with admissions. No identity documents or card details are included in this alert.",
    ...(learner ? { action: { label: "Contact admissions", url: instituteEmail.website + "/contact" } } : {}),
  });
}

async function recordResult(config: Config, receipt: Receipt, kind: Kind, token: string, state: LedgerState, messageId?: string) {
  const path = "payment_email_notifications?payment_id=eq." + receipt.paymentId + "&kind=eq." + kind + "&attempt_token=eq." + token + "&state=eq.sending&select=payment_id";
  try {
    const response = await supabase(config, path, {
      method: "PATCH",
      signal: AbortSignal.timeout(4000),
      headers: { prefer: "return=representation" },
      body: JSON.stringify({
        state,
        ...(state !== "retry" ? { request_payload: null } : {}),
        ...(state === "sent" ? { sent_at: new Date().toISOString(), provider_message_id: messageId } : {}),
        ...(state === "retry" ? { next_attempt_at: new Date(Date.now() + 2 * 60_000).toISOString() } : {}),
      }),
    });
    if (!response.ok) return false;
    const rows = await response.json();
    return Array.isArray(rows) && rows.length === 1;
  } catch {
    return false;
  }
}

async function deliver(config: Config, receipt: Receipt, kind: Kind, recipient: string, apiKey: string, from: string): Promise<Delivery> {
  const token = randomUUID();
  try {
    const payload: ProviderPayload = { from, to: [recipient], reply_to: replyTo, ...buildPaymentEmail(kind, receipt) };
    const claim = await supabase(config, "rpc/claim_payment_email_v2", {
      method: "POST",
      signal: AbortSignal.timeout(4000),
      body: JSON.stringify({ p_payment_id: receipt.paymentId, p_kind: kind, p_token: token, p_payload: payload }),
    });
    if (!claim.ok) {
      console.warn("[payment-email] claim unavailable", { status: claim.status, kind });
      return "retry";
    }
    const claimed = await claim.json() as { state?: string; payload?: ProviderPayload };
    if (claimed.state === "deferred") return "retry";
    if (claimed.state === "complete") return "skipped";
    if (claimed.state !== "claimed" || !claimed.payload) return "retry";
    // Reuse the immutable request snapshot, including the original recipient, sender and HTML.
    const original = claimed.payload;
    const originalRecipient = original.to?.[0] || "";
    if (!emailPattern.test(originalRecipient) || originalRecipient.length > 254 || originalRecipient.toLowerCase().endsWith(".invalid")) {
      return await recordResult(config, receipt, kind, token, "failed") ? "failed" : "retry";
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
        body: JSON.stringify(original),
      });
    } catch {
      await recordResult(config, receipt, kind, token, "retry");
      return "retry";
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({})) as { name?: string };
      const state = error.name === "invalid_idempotent_request" ? "reconcile" :
        response.status === 429 || response.status >= 500 || response.status === 409 ? "retry" : "failed";
      const saved = await recordResult(config, receipt, kind, token, state);
      console.warn("[payment-email] provider response", { status: response.status, kind });
      return !saved || state === "retry" ? "retry" : "failed";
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
  const from = brandedSender(process.env.RESEND_FROM_EMAIL);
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
