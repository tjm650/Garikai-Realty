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
  new_users as (select date_trunc(v_bucket,first_seen_at) as bucket_start,count(*)::bigint as users from public.garikai_service_users where first_seen_at>=v_start group by 1),
  website_users as (select date_trunc(v_bucket,created_at) as bucket_start,count(*)::bigint as users from public.profiles where created_at>=v_start group by 1)
  select jsonb_build_object(
    'period',p_period,
    'newUsers',(select count(*) from public.garikai_service_users where first_seen_at>=v_start),
    'returningUsers',(select count(distinct e.phone_hash) from public.whatsapp_user_activity_events e join public.garikai_service_users u on u.phone_hash=e.phone_hash where e.occurred_at>=v_start and u.first_seen_at<v_start),
    'activeUsers',(select count(distinct phone_hash) from public.whatsapp_user_activity_events where occurred_at>=v_start),
    'registeredUsers',(select count(*) from public.profiles where created_at>=v_start),
    'conversations',(select count(distinct conversation_id) from public.whatsapp_user_activity_events where occurred_at>=v_start),
    'messages',(select count(*) from public.whatsapp_user_activity_events where occurred_at>=v_start),
    'series',coalesce((select jsonb_agg(jsonb_build_object('label',to_char(b.bucket_start,v_label_format),'newUsers',coalesce(n.users,0),'activeUsers',coalesce(a.active_users,0),'registeredUsers',coalesce(w.users,0),'conversations',coalesce(a.conversations,0),'messages',coalesce(a.messages,0)) order by b.bucket_start) from buckets b left join activity a using(bucket_start) left join new_users n using(bucket_start) left join website_users w using(bucket_start)),'[]'::jsonb)
  ) into v_result;
  return v_result;
end; $$;
revoke all on function public.get_whatsapp_analytics(text) from public, anon, authenticated;
grant execute on function public.get_whatsapp_analytics(text) to service_role;
