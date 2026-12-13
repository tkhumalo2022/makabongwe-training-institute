# Administration preview release gate

Scope: the dedicated Makabongwe administration preview only. The production public site is a separate deployment; do not point its domains at this application.

## Environment boundaries

| Boundary | Isolated preview requirement | Verification |
| --- | --- | --- |
| Staff sign-in | Set a dedicated preview staff password and a separate, randomly generated session signing secret as server-only `MAKABONGWE_ADMIN_PASSWORD` and `MAKABONGWE_ADMIN_SESSION_SECRET`. | Session status shows configured; sign in with the designated staff tester through the hosted UI, then refresh and sign out. Never commit either value. |
| Programmes | For a hosted Neon preview, set both `MAKABONGWE_ADMIN_MODE=neon` and `MAKABONGWE_INSTITUTE_MODE=neon`. Set `NEON_DATABASE_URL` or `INSTITUTE_DATABASE_URL` to the dedicated nonproduction database only. | Verify schema migrations against the isolated database, check programme overview, create and edit an unpublished synthetic draft, confirm it is never shown on production. |
| Institute | The hosted student/institute store uses the same isolated Neon path; localhost file storage is deliberately unavailable in a production-mode server build. Do not assume programme data displayed means institute data is connected. | Check the separate authenticated institute overview; register a synthetic student and verify enrollment and queued notification. |
| Email | Keep `MAKABONGWE_EMAIL_DELIVERY` disabled for synthetic tests. `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are server-only; use a verified test sender and approved recipient before enabling. | Confirm queued, sent and failed states are distinguished; do not send to actual students from preview. |
| Other services | The existing Supabase public CMS/enquiries, payment handling, and live credentials are outside this preview change. The sign-in route uses an app-managed cookie, not Supabase Auth. | Test payment and production API integration separately with designated test credentials and explicit approval. |

The public session endpoint exposes status booleans, not credentials or student records. The programme and institute endpoints should reject requests without an authenticated admin session. A Vercel READY build, hosted sign-in page, or configured flag alone does not verify roles, database connectivity, email delivery or a successful end-to-end login.

## Local regression

Run `npm run typecheck`, `npm run lint` and `npm test`. The local `npm run dev:admin` server can exercise the same sign-in/session/logout flow with synthetic credentials and draft file storage, with outbound email disabled. No real staff/student data should be used.
