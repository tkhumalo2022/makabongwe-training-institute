-- Review and apply before enabling MAKABONGWE_PAYMENT_EMAIL_DELIVERY.
-- No applicant names, addresses, ID numbers, or email bodies are stored here.
create table if not exists public.payment_email_notifications (
  payment_id uuid not null references public.payments(id) on delete cascade,
  kind text not null check (kind in ('learner_receipt','staff_alert')),
  state text not null default 'pending' check (state in ('pending','sending','sent','retry','failed')),
  first_attempt_at timestamptz,
  next_attempt_at timestamptz not null default now(),
  attempt_token uuid,
  attempts integer not null default 0,
  sent_at timestamptz,
  provider_message_id text,
  primary key (payment_id, kind)
);
alter table public.payment_email_notifications enable row level security;
alter table public.payment_email_notifications force row level security;
revoke all on public.payment_email_notifications from public, anon, authenticated;
grant select, insert, update on public.payment_email_notifications to service_role;

-- Claim atomically: concurrent callback and webhook requests cannot both send.
-- Resend idempotency lasts 24h, so automatic retries stop before that window
-- expires; reconcile an uncertain/expired attempt before manual resending.
create or replace function public.claim_payment_email(
  p_payment_id uuid, p_kind text, p_token uuid
) returns text
language plpgsql security invoker set search_path = ''
as $$
declare claimed boolean;
begin
  if p_kind not in ('learner_receipt','staff_alert') or p_token is null
     or not exists (select 1 from public.payments p where p.id = p_payment_id and p.status = 'success')
  then return 'complete'; end if;
  insert into public.payment_email_notifications(payment_id,kind)
    values(p_payment_id,p_kind) on conflict do nothing;
  update public.payment_email_notifications
  set state='sending', attempt_token=p_token, attempts=attempts+1,
      first_attempt_at=coalesce(first_attempt_at,now()),
      next_attempt_at=now()+interval '2 minutes'
  where payment_id=p_payment_id and kind=p_kind
    and state in ('pending','retry','sending')
    and next_attempt_at <= now()
    and (first_attempt_at is null or first_attempt_at > now()-interval '23 hours')
  returning true into claimed;
  if coalesce(claimed,false) then return 'claimed'; end if;
  if exists (
    select 1 from public.payment_email_notifications n
    where n.payment_id=p_payment_id and n.kind=p_kind
      and n.state in ('pending','retry','sending')
      and (n.first_attempt_at is null or n.first_attempt_at > now()-interval '23 hours')
  ) then return 'deferred'; end if;
  return 'complete';
end;
$$;
revoke all on function public.claim_payment_email(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.claim_payment_email(uuid,text,uuid) to service_role;
