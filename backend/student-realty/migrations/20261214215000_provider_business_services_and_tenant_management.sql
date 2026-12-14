-- Provider Business Services and premium tenant-management foundation.
-- This migration is source-controlled only; apply after production migration-history review.

alter table public.bookings
  add column if not exists provider_approved_at timestamptz,
  add column if not exists tenant_details_reminder_sent_at timestamptz;

create table if not exists public.provider_service_requests (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  property_id uuid references public.properties(id) on delete set null,
  request_type text not null check (request_type in (
    'premium_subscription_monthly','premium_subscription_annual','subscription_information',
    'property_promotion','qr_property','qr_campaign','payment_information'
  )),
  provider_email text not null,
  details jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','in_progress','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists provider_service_requests_provider_created_idx
  on public.provider_service_requests(provider_id, created_at desc);
create index if not exists provider_service_requests_status_created_idx
  on public.provider_service_requests(status, created_at);

create table if not exists public.provider_tenants (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete restrict,
  tenant_name text not null,
  tenant_phone text,
  check_in_date date not null,
  rental_payment_schedule text,
  expected_checkout_date date,
  status text not null default 'pending_confirmation' check (status in ('pending_confirmation','active','moved_out','cancelled')),
  reminder_sent_at timestamptz,
  details_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists provider_tenants_provider_status_idx
  on public.provider_tenants(provider_id, status, created_at desc);
create index if not exists provider_tenants_reminder_idx
  on public.provider_tenants(reminder_sent_at, created_at)
  where status = 'pending_confirmation';

create table if not exists public.provider_tenant_edit_sessions (
  phone_digits text primary key,
  provider_id uuid not null references public.providers(id) on delete cascade,
  tenant_id uuid not null references public.provider_tenants(id) on delete cascade,
  field_name text not null check (field_name = 'expected_checkout_date'),
  updated_at timestamptz not null default now()
);

alter table public.provider_service_requests enable row level security;
alter table public.provider_tenants enable row level security;
alter table public.provider_tenant_edit_sessions enable row level security;
revoke all on public.provider_service_requests, public.provider_tenants, public.provider_tenant_edit_sessions from anon, authenticated;

-- Successful move-in confirmation and provider-wide placement-fee threshold.
alter table public.provider_tenants
  drop constraint if exists provider_tenants_status_check;
alter table public.provider_tenants
  add constraint provider_tenants_status_check
  check (status in ('pending_confirmation','active','moved_out','cancelled','not_moved_in'));

alter table public.provider_tenants
  add column if not exists successful_placement_at timestamptz;

create table if not exists public.provider_tenant_placements (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete restrict,
  tenant_id uuid not null unique references public.provider_tenants(id) on delete restrict,
  provider_id uuid not null references public.providers(id) on delete restrict,
  property_id uuid not null references public.properties(id) on delete restrict,
  successful_placement_at timestamptz not null default now(),
  commission_amount numeric(12,2),
  commission_status text not null default 'pending_threshold'
    check (commission_status in ('pending_threshold','payable','settled')),
  threshold_reached_at timestamptz,
  settled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists provider_tenant_placements_provider_status_idx
  on public.provider_tenant_placements(provider_id, commission_status, successful_placement_at);

alter table public.provider_tenant_placements enable row level security;
revoke all on public.provider_tenant_placements from anon, authenticated;

create or replace function public.confirm_successful_tenant_placement(
  p_tenant_id uuid,
  p_provider_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tenant public.provider_tenants%rowtype;
  v_count integer;
  v_payable integer;
  v_now timestamptz := now();
begin
  -- Serialize confirmations per provider so concurrent move-ins cannot miss the fifth-placement threshold.
  perform 1 from public.providers where id = p_provider_id for update;

  select * into v_tenant
  from public.provider_tenants
  where id = p_tenant_id and provider_id = p_provider_id
  for update;

  if not found then
    return jsonb_build_object('success', false, 'reason', 'tenant_not_found');
  end if;

  insert into public.provider_tenant_placements
    (booking_id, tenant_id, provider_id, property_id, successful_placement_at)
  values
    (v_tenant.booking_id, v_tenant.id, v_tenant.provider_id, v_tenant.property_id, v_now)
  on conflict (booking_id) do nothing;

  update public.provider_tenants
  set status = 'active',
      successful_placement_at = coalesce(successful_placement_at, v_now),
      updated_at = v_now
  where id = v_tenant.id;

  select count(*) into v_count
  from public.provider_tenant_placements
  where provider_id = p_provider_id;

  if v_count >= 5 then
    update public.provider_tenant_placements
    set commission_status = 'payable',
        threshold_reached_at = coalesce(threshold_reached_at, v_now),
        updated_at = v_now
    where provider_id = p_provider_id
      and commission_status = 'pending_threshold';
  end if;

  select count(*) into v_payable
  from public.provider_tenant_placements
  where provider_id = p_provider_id
    and commission_status = 'payable';

  return jsonb_build_object(
    'success', true,
    'successful_placements', v_count,
    'payable_placements', v_payable,
    'threshold_reached', v_count >= 5
  );
end;
$$;

revoke all on function public.confirm_successful_tenant_placement(uuid, uuid) from public, anon, authenticated;
grant execute on function public.confirm_successful_tenant_placement(uuid, uuid) to service_role;
