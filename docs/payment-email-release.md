# Privacy and transactional email release checklist

**Do not enable sending on a review deployment that connects to live applicant data.**

1. Owner/information officer reviews the privacy notice against actual data flows and retention policy, applicable accreditation records, children/guardian handling, international transfers, provider agreements and incident response procedures; confirms programme-specific cancellation/refund terms before release.
2. Review and apply migration `20261223000100_payment_email_notifications.sql` in a test Supabase database first. It defines a private, service-role-only notification ledger and an atomic claim function; the initial migration does not copy personal details; the follow-up snapshot migration temporarily stores minimal delivery content.
3. Verify existing Resend sender on the institute's verified domain. Set `RESEND_API_KEY` (sending-only server secret), `RESEND_FROM_EMAIL`, and optionally `MAKABONGWE_ADMISSIONS_EMAIL` (authorised admissions mailbox). Never use NEXT_PUBLIC or commit actual keys.
4. Set `MAKABONGWE_PAYMENT_EMAIL_START_AT` to the approved rollout time in UTC (ISO-8601); historical payments remain excluded. Enable `MAKABONGWE_PAYMENT_EMAIL_DELIVERY=enabled` **only** in the approved environment. Verify using Paystack test mode and controlled test mailboxes. Do not use real applicant records on preview. Do not test by paying real money.
5. Public checkout does not send welcome email until Paystack's server-side transaction verification succeeds, the payment matches the stored reference/amount/ZAR, and payment and enrolment updates succeed. Staff and learner get separate minimal emails; no ID, address, date of birth or cards.
6. The signed webhook uses the atomic PostgreSQL claim and provider idempotency key; browser confirmation does not wait on mail. Transient errors remain retryable; a signed webhook returns 503 so delivery can retry. Successful payment remains successful even if email fails. The 23-hour cutoff is intentionally shorter than Resend idempotency expiry. Inspect private ledger rows in `failed` or overdue `sending/retry` states and reconcile in Resend before any manual resend. There is no scheduled worker in this change.
7. Validate unauthorised access rejection, receipt contents, matched amount, duplicate webhook, interrupted database write, failure/retry, session logout, and the privacy/cookie links. Test the admin learner-registration and code-email flow separately against its protected Neon preview and configured credentials.

## Branded delivery and recovery
Apply `20261223000200_payment_email_snapshot.sql` after the initial migration; it retires the legacy claim function. Keep delivery disabled until both migrations and service-role access are verified. Pending requests contain the minimal full recipient/sender and rendered content solely for deterministic provider retries. The snapshot is cleared when a terminal outcome is recorded, or when an expired/legacy attempt is explicitly marked for reconciliation. Restrict access; clean up abandoned snapshots regularly with the authorised operator (never resend with a new key automatically).

The signed Paystack webhook owns email sending; browser verification no longer waits on Resend or notification ledger operations. The webhook has bounded request timeouts and retries after uncommitted outcomes. If delivery is paused after activation, or a browser confirms a payment when no webhook arrives, use this **read-only** reconciliation query with an approved rollout cutoff (replace the example date). It includes both missing and unfinished recipient records without returning applicant contact details:

```sql
select p.id, p.paystack_reference, p.paid_at, kinds.kind,
       coalesce(n.state, 'missing') as notification_state
from public.payments p
cross join (values ('learner_receipt'), ('staff_alert')) kinds(kind)
left join public.payment_email_notifications n
  on n.payment_id=p.id and n.kind=kinds.kind
where p.status='success'
  and p.paid_at >= '2026-12-23T00:00:00Z'::timestamptz -- replace with approved rollout cutoff
  and (n.state is null or n.state <> 'sent')
order by p.paid_at, kinds.kind;
```

Review results before restoring delivery, reconcile uncertain provider outcomes, and have an authorised operator reprocess verified references through the existing signed webhook / server-side verification flow. No scheduled worker or automatic backfill is included. For aged snapshots, mark them `reconcile` and null their `request_payload` after checking delivery and recording a private reconciliation decision; do not regenerate an idempotency key.

Emails use the published logo, green/gold colours, contact and address, plain-text fallback, verified amounts and SAST dates. The logo uses the public website asset and the name remains readable if the mail client blocks remote images.
