# Admin registration email release
Private review branch only; public payment emails are handled by a separate Supabase review branch.
- Staff registration creates and records the learner welcome message. When `MAKABONGWE_STAFF_EMAIL_ALERTS=enabled` and `MAKABONGWE_ADMISSIONS_EMAIL` is an approved inbox, it also queues a staff alert with no learner name, identity document, or password. Both messages have separate stable outbox IDs and Resend idempotency keys.
- Apply `docs/neon-staff-email-migration.sql` to the test database before enabling alerts. If alert configuration is off, the existing registration flow remains functional.
- Set the verified Resend sender and sending-only API key as server-only environment variables. Never store credentials in Git or enable real delivery during demo testing.
- Enable `MAKABONGWE_EMAIL_DELIVERY=enabled` only after staff access control, per-user authentication and production readiness are approved. Do not enable external delivery in an unsecured preview.
- Review the admin email outbox for queued/sent/failed events. Test with controlled mailboxes and synthetic registrations, independently from payments. Real staff account invites and authentication are a separate access-control task.
