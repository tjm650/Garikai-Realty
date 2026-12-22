create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  partnership_name text not null,
  description text,
  status text not null default 'pending' check (status in ('active','pending','completed','cancelled')),
  contact_name text,
  contact_email text,
  contact_phone text,
  start_date date,
  end_date date,
  notes text,
  created_by_admin_id uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index partnerships_status_created_at_idx on public.partnerships (status, created_at desc);

create table public.partnership_participants (
  id uuid primary key default gen_random_uuid(),
  partnership_id uuid not null references public.partnerships(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  participant_role text,
  status text not null default 'active' check (status in ('active','completed','withdrawn')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index partnership_participants_partnership_idx on public.partnership_participants (partnership_id, created_at);

create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_profile_id uuid references public.admin_profiles(id) on delete set null,
  admin_id text,
  admin_name text,
  action text not null,
  module text not null,
  record_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_logs_created_at_idx on public.admin_audit_logs (created_at desc);
create index admin_audit_logs_module_created_at_idx on public.admin_audit_logs (module, created_at desc);

alter table public.partnerships enable row level security;
alter table public.partnership_participants enable row level security;
alter table public.admin_audit_logs enable row level security;
revoke all on public.partnerships from anon, authenticated;
revoke all on public.partnership_participants from anon, authenticated;
revoke all on public.admin_audit_logs from anon, authenticated;
grant all on public.partnerships to service_role;
grant all on public.partnership_participants to service_role;
grant all on public.admin_audit_logs to service_role;
