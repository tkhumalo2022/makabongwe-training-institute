import { getServerConfig, supabase } from "./payments";
import { sendPaymentNotifications } from "./payment-notifications";

const unavailable = () => ({
  httpStatus: 503,
  body: { status: "error", message: "Verification is temporarily unavailable. Please retry the existing reference; do not pay again." },
  retryNotification: false,
});

export async function verifyPayment(reference: string, sendNotifications = true) {
  const config = getServerConfig();
  if (!config) return unavailable();
  if (!/^[A-Za-z0-9._-]{8,120}$/.test(reference)) return { httpStatus: 400, body: { status: "error", message: "Invalid payment reference." }, retryNotification: false };
  try {
    const local = await supabase(config, `payments?select=id,enrollment_id,paystack_reference,amount,currency,status,paid_at,customer_email,cms_programmes(title)&paystack_reference=eq.${encodeURIComponent(reference)}&limit=1`);
    if (!local.ok) return unavailable();
    const rows = await local.json() as Record<string, unknown>[];
    const payment = rows[0];
    if (!payment) return { httpStatus: 404, body: { status: "failed", message: "Payment record not found." }, retryNotification: false };
    const remote = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { authorization: `Bearer ${config.paystackKey}` }, cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!remote.ok) return unavailable();
    const payload = await remote.json() as { data?: Record<string, unknown> };
    const data = payload.data || {};
    const valid = remote.ok && data.status === "success" && data.reference === reference && Number(data.amount) === Number(payment.amount) && data.currency === "ZAR" && payment.currency === "ZAR";
    if (!valid || payment.status === "refunded") return { httpStatus: 200, body: { status: data.status === "pending" || data.status === "ongoing" ? "pending" : "failed", message: "Payment has not been confirmed." }, retryNotification: false };

    if (payment.status !== "success") {
      // Only a verified payment can transition to success. Never overwrite a refund.
      const saved = await supabase(config, `payments?id=eq.${payment.id}&status=in.(pending,failed,initialization_failed,success)`, {
        method: "PATCH", headers: { prefer: "return=representation" },
        body: JSON.stringify({ status: "success", paid_at: data.paid_at || new Date().toISOString(), paystack_transaction_id: String(data.id || ""), raw_response: { channel: data.channel, gateway_response: data.gateway_response } }),
      });
      if (!saved.ok || !(await saved.json() as unknown[]).length) return unavailable();
    }
    // Retry the application update even if the payment was saved earlier. Keep
    // later admission decisions and refunded/cancelled application states intact.
    const enrolment = await supabase(config, `enrollments?id=eq.${payment.enrollment_id}&status=eq.pending_payment&payment_status=in.(pending,failed)`, {
      method: "PATCH", headers: { prefer: "return=minimal" },
      body: JSON.stringify({ status: "submitted", payment_status: "paid" }),
    });
    if (!enrolment.ok) return unavailable();

    const course = payment.cms_programmes as { title?: string } | null;
    // The signed webhook owns delivery; the browser needs payment confirmation, not email completion.
    const delivery = sendNotifications ? await sendPaymentNotifications(config, {
      paymentId: String(payment.id),
      reference,
      customerEmail: String(payment.customer_email || ""),
      courseTitle: course?.title || "Makabongwe programme",
      amount: Number(payment.amount),
      paidAt: String(data.paid_at || payment.paid_at || ""),
    }) : { retry: false };
    // The callback deliberately excludes the applicant's name and email. A
    // payment reference must not allow a caller to retrieve applicant identity.
    return { httpStatus: 200, body: { status: "success", reference, courseTitle: course?.title, amount: Number(payment.amount), currency: "ZAR" }, retryNotification: delivery.retry };
  } catch {
    return unavailable();
  }
}
