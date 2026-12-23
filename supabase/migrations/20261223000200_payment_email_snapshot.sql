-- Apply after the initial private ledger migration. Snapshots are private,
-- temporary and contain only the actual transactional email request.
alter table public.payment_email_notifications add column if not exists request_payload jsonb;
alter table public.payment_email_notifications drop constraint if exists payment_email_notifications_state_check;
alter table public.payment_email_notifications add constraint payment_email_notifications_state_check
  check (state in ('pending','sending','sent','retry','failed','reconcile'));

-- Legacy unsent attempts cannot safely reconstruct a previously accepted body.
-- Disable the old RPC to prevent mixed-version delivery during a rollout.
revoke execute on function public.claim_payment_email(uuid,text,uuid) from service_role;

create or replace function public.claim_payment_email_v2(
  p_payment_id uuid, p_kind text, p_token uuid, p_payload jsonb
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare snapshot jsonb;
begin
  if p_kind not in ('learner_receipt','staff_alert') or p_token is null
     or p_payload is null or jsonb_typeof(p_payload) <> 'object'
     or octet_length(p_payload::text) > 65536
     or not exists (select 1 from public.payments p where p.id=p_payment_id and p.status='success')
  then return jsonb_build_object('state','complete'); end if;
  insert into public.payment_email_notifications(payment_id,kind)
    values(p_payment_id,p_kind) on conflict do nothing;

  -- Older attempts or expired idempotency windows require human reconciliation.
  update public.payment_email_notifications
  set state='reconcile', request_payload=null, attempt_token=null
  where payment_id=p_payment_id and kind=p_kind
    and state in ('pending','retry','sending')
    and ((first_attempt_at is not null and first_attempt_at <= now()-interval '23 hours')
      or (attempts > 0 and request_payload is null));

  update public.payment_email_notifications
  set state='sending', attempt_token=p_token, attempts=attempts+1,
      request_payload=coalesce(request_payload,p_payload),
      first_attempt_at=coalesce(first_attempt_at,now()),
      next_attempt_at=now()+interval '2 minutes'
  where payment_id=p_payment_id and kind=p_kind
    and state in ('pending','retry','sending')
    and next_attempt_at <= now()
    and (first_attempt_at is null or first_attempt_at > now()-interval '23 hours')
  returning request_payload into snapshot;
  if snapshot is not null then return jsonb_build_object('state','claimed','payload',snapshot); end if;
  if exists (
    select 1 from public.payment_email_notifications n
    where n.payment_id=p_payment_id and n.kind=p_kind and n.state in ('pending','retry','sending')
  ) then return jsonb_build_object('state','deferred'); end if;
  return jsonb_build_object('state','complete');
end;
$$;
revoke all on function public.claim_payment_email_v2(uuid,text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.claim_payment_email_v2(uuid,text,uuid,jsonb) to service_role;
