-- Provider Membership catalogue, requests and subscription requisitions.
create table if not exists public.provider_membership_packages (
  id uuid primary key default gen_random_uuid(),
  membership_type text not null check (membership_type in ('free','premium')),
  package_name text not null,
  package_description text not null default '',
  package_duration text check (package_duration in ('monthly','yearly')),
  currency_type text not null check (currency_type in ('ZWG','USD')),
  package_price numeric(12,2),
  vat numeric(12,2) not null default 0 check (vat >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0),
  discount_reason text,
  what_you_are_paying_for text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint provider_membership_packages_price_check check (
    (membership_type = 'free' and package_price = 0 and coalesce(vat,0) = 0 and coalesce(discount,0) = 0)
    or (membership_type = 'premium' and (package_price is null or package_price >= 0))
  ),
  constraint provider_membership_packages_duration_check check (
    (membership_type = 'free' and package_duration is null)
    or (membership_type = 'premium' and package_duration in ('monthly','yearly'))
  )
);
create unique index if not exists provider_membership_packages_unique_variant
  on public.provider_membership_packages(membership_type, package_name, coalesce(package_duration,''), currency_type);

create table if not exists public.provider_membership_requests (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  package_id uuid references public.provider_membership_packages(id) on delete set null,
  request_type text not null check (request_type in (
    'free_tenant_management','free_membership_record','free_property_analytics',
    'premium_service_request','membership_payment_requisition'
  )),
  details jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','in_progress','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists provider_membership_requests_provider_created_idx
  on public.provider_membership_requests(provider_id, created_at desc);
create index if not exists provider_membership_requests_status_created_idx
  on public.provider_membership_requests(status, created_at);

create table if not exists public.provider_memberships (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  package_id uuid not null references public.provider_membership_packages(id) on delete restrict,
  status text not null default 'pending_payment' check (status in ('pending_payment','active','expired','cancelled')),
  package_duration text not null check (package_duration in ('monthly','yearly')),
  currency_type text not null check (currency_type in ('ZWG','USD')),
  package_price numeric(12,2) not null check (package_price >= 0),
  vat numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  discount_reason text,
  total_price numeric(12,2) not null check (total_price >= 0),
  what_you_are_paying_for text not null default '',
  starts_at timestamptz,
  expires_at timestamptz,
  payment_request_id uuid references public.provider_membership_requests(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists provider_memberships_provider_package_status_idx
  on public.provider_memberships(provider_id, package_id, status, expires_at desc);

alter table public.provider_membership_packages enable row level security;
alter table public.provider_membership_requests enable row level security;
alter table public.provider_memberships enable row level security;
revoke all on public.provider_membership_packages, public.provider_membership_requests, public.provider_memberships from anon, authenticated;

insert into public.provider_membership_packages
  (membership_type, package_name, package_description, package_duration, currency_type, package_price, vat, discount, discount_reason, what_you_are_paying_for)
values
  ('free','Tenant Management','Available for a tenant staying 2 days and above. Submit a request for Garikai staff to assist.',null, 'ZWG',0,0,0,null,'Free membership tenant management request.'),
  ('free','Membership Record','Request your payment and subscription history.',null, 'ZWG',0,0,0,null,'Free membership record request.'),
  ('free','Property Analytics','Request property statistics and performance information.',null, 'ZWG',0,0,0,null,'Free property analytics request.')
on conflict do nothing;

do $$
declare p text;
declare d text;
declare c text;
begin
  foreach p in array array[
    'Boost Your Property Market - Tenant Placement Commission',
    'QR Code Marketing - Tenant Placement Commission',
    'Business Partnerships and Referral Commissions',
    'Property Market Intelligence',
    'Subscribe to all (1,2,4)'
  ] loop
    foreach d in array array['monthly','yearly'] loop
      foreach c in array array['ZWG','USD'] loop
        insert into public.provider_membership_packages
          (membership_type,package_name,package_description,package_duration,currency_type,package_price,vat,discount,what_you_are_paying_for)
        values
          ('premium',p,p,d,c,null,0,0,'Configure the package benefits, inclusions and marketing explanation here.')
        on conflict do nothing;
      end loop;
    end loop;
  end loop;
end $$;
