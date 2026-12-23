-- Apply to the approved Neon test database before enabling staff alerts.
begin;
alter table public.mti_email_outbox drop constraint if exists mti_email_outbox_kind_check;
alter table public.mti_email_outbox add constraint mti_email_outbox_kind_check
  check(kind in ('welcome','course-enrolment','announcement','login-code','staff-alert'));
commit;
