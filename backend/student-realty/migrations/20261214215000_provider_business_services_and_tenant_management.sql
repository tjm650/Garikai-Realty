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
