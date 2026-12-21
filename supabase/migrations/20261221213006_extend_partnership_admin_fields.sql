alter table public.partnerships
  add column organisation text,
  add column partnership_type text,
  add column objectives text;
alter table public.partnership_participants
  add column programme text,
  add column joined_date date;
