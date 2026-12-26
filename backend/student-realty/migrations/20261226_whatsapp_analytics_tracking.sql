alter table public.garikai_service_users
  add column if not exists last_seen_at timestamptz not null default now(),
  add column if not exists message_count bigint not null default 0,
  add column if not exists conversation_count bigint not null default 0;

create table if not exists public.whatsapp_user_activity_events (
  id uuid primary key default gen_random_uuid(),
  meta_message_id text not null unique,
  phone_hash text not null check (phone_hash ~ '^[0-9a-f]{64}$'),
  workflow text not null check (workflow in ('student','provider')),
  conversation_id uuid not null,
  occurred_at timestamptz not null default now()
);
create index if not exists whatsapp_user_activity_events_occurred_idx on public.whatsapp_user_activity_events (occurred_at desc);
create index if not exists whatsapp_user_activity_events_phone_time_idx on public.whatsapp_user_activity_events (phone_hash, occurred_at desc);
create index if not exists whatsapp_user_activity_events_conversation_idx on public.whatsapp_user_activity_events (conversation_id);

alter table public.whatsapp_user_activity_events enable row level security;
drop policy if exists deny_client_access_whatsapp_user_activity_events on public.whatsapp_user_activity_events;
create policy deny_client_access_whatsapp_user_activity_events on public.whatsapp_user_activity_events
  for all to anon, authenticated using (false) with check (false);
revoke all on public.whatsapp_user_activity_events from anon, authenticated;
grant all on public.whatsapp_user_activity_events to service_role;

create or replace function public.record_whatsapp_activity(p_phone_hash text, p_meta_message_id text, p_workflow text, p_occurred_at timestamptz default now())
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_conversation_id uuid; v_existing_id uuid; v_occurred_at timestamptz := coalesce(p_occurred_at, now());
begin
  if p_phone_hash is null or p_phone_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid WhatsApp phone hash'; end if;
  if p_meta_message_id is null or length(p_meta_message_id) = 0 then raise exception 'WhatsApp message ID is required'; end if;
  if p_workflow not in ('student','provider') then raise exception 'Invalid WhatsApp workflow'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_phone_hash || ':' || p_workflow, 0));
  select id into v_existing_id from public.whatsapp_user_activity_events where meta_message_id = p_meta_message_id;
  if v_existing_id is not null then return jsonb_build_object('recorded', false, 'duplicate', true); end if;
  select conversation_id into v_conversation_id from public.whatsapp_user_activity_events
    where phone_hash = p_phone_hash and workflow = p_workflow and occurred_at >= v_occurred_at - interval '24 hours'
    order by occurred_at desc limit 1;
  if v_conversation_id is null then v_conversation_id := gen_random_uuid(); end if;
  insert into public.whatsapp_user_activity_events(meta_message_id, phone_hash, workflow, conversation_id, occurred_at)
    values (p_meta_message_id, p_phone_hash, p_workflow, v_conversation_id, v_occurred_at)
    on conflict (meta_message_id) do nothing returning id into v_existing_id;
  if v_existing_id is null then return jsonb_build_object('recorded', false, 'duplicate', true); end if;
  insert into public.garikai_service_users(phone_hash, first_seen_at, last_seen_at, message_count, conversation_count)
    values (p_phone_hash, v_occurred_at, v_occurred_at, 1,
      case when not exists (select 1 from public.whatsapp_user_activity_events e where e.phone_hash=p_phone_hash and e.conversation_id=v_conversation_id and e.id<>v_existing_id) then 1 else 0 end)
  on conflict (phone_hash) do update set
    last_seen_at = greatest(public.garikai_service_users.last_seen_at, excluded.last_seen_at),
    message_count = public.garikai_service_users.message_count + 1,
    conversation_count = public.garikai_service_users.conversation_count +
      case when not exists (select 1 from public.whatsapp_user_activity_events e where e.phone_hash=p_phone_hash and e.conversation_id=v_conversation_id and e.id<>v_existing_id) then 1 else 0 end;
  return jsonb_build_object('recorded', true, 'duplicate', false, 'conversation_id', v_conversation_id);
end; $$;
revoke all on function public.record_whatsapp_activity(text,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.record_whatsapp_activity(text,text,text,timestamptz) to service_role;

create or replace function public.get_whatsapp_analytics(p_period text default 'daily')
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_start timestamptz; v_bucket text; v_interval interval; v_label_format text; v_result jsonb;
begin
  if p_period='daily' then v_start:=date_trunc('day',now())-interval '29 days'; v_bucket:='day'; v_interval:=interval '1 day'; v_label_format:='DD Mon';
  elsif p_period='weekly' then v_start:=date_trunc('week',now())-interval '11 weeks'; v_bucket:='week'; v_interval:=interval '1 week'; v_label_format:='"Week of "DD Mon';
  elsif p_period='monthly' then v_start:=date_trunc('month',now())-interval '11 months'; v_bucket:='month'; v_interval:=interval '1 month'; v_label_format:='Mon YYYY';
  elsif p_period='yearly' then v_start:=date_trunc('year',now())-interval '4 years'; v_bucket:='year'; v_interval:=interval '1 year'; v_label_format:='YYYY';
  else raise exception 'Invalid period. Use daily, weekly, monthly or yearly.'; end if;
  with buckets as (select generate_series(date_trunc(v_bucket,v_start),date_trunc(v_bucket,now()),v_interval) as bucket_start),
  activity as (select date_trunc(v_bucket,occurred_at) as bucket_start,count(*)::bigint as messages,count(distinct phone_hash)::bigint as active_users,count(distinct conversation_id)::bigint as conversations from public.whatsapp_user_activity_events where occurred_at>=v_start group by 1),
  new_users as (select date_trunc(v_bucket,first_seen_at) as bucket_start,count(*)::bigint as users from public.garikai_service_users where first_seen_at>=v_start group by 1)
  select jsonb_build_object(
    'period',p_period,
    'newUsers',(select count(*) from public.garikai_service_users where first_seen_at>=v_start),
    'returningUsers',(select count(distinct e.phone_hash) from public.whatsapp_user_activity_events e join public.garikai_service_users u on u.phone_hash=e.phone_hash where e.occurred_at>=v_start and u.first_seen_at<v_start),
    'activeUsers',(select count(distinct phone_hash) from public.whatsapp_user_activity_events where occurred_at>=v_start),
    'conversations',(select count(distinct conversation_id) from public.whatsapp_user_activity_events where occurred_at>=v_start),
    'messages',(select count(*) from public.whatsapp_user_activity_events where occurred_at>=v_start),
    'series',coalesce((select jsonb_agg(jsonb_build_object('label',to_char(b.bucket_start,v_label_format),'newUsers',coalesce(n.users,0),'activeUsers',coalesce(a.active_users,0),'conversations',coalesce(a.conversations,0),'messages',coalesce(a.messages,0)) order by b.bucket_start) from buckets b left join activity a using(bucket_start) left join new_users n using(bucket_start)),'[]'::jsonb)
  ) into v_result;
  return v_result;
end; $$;
revoke all on function public.get_whatsapp_analytics(text) from public, anon, authenticated;
grant execute on function public.get_whatsapp_analytics(text) to service_role;
