-- Store both currencies on each provider membership package.
begin;

alter table public.provider_membership_packages
  add column package_price_zwg numeric(14,2),
  add column package_price_usd numeric(14,2),
  add column vat_zwg numeric(14,2) not null default 0,
  add column vat_usd numeric(14,2) not null default 0,
  add column discount_zwg numeric(14,2) not null default 0,
  add column discount_usd numeric(14,2) not null default 0;

update public.provider_membership_packages
set
  package_price_zwg = case when upper(currency_type) = 'ZWG' then package_price else package_price_zwg end,
  package_price_usd = case when upper(currency_type) = 'USD' then package_price else package_price_usd end,
  vat_zwg = case when upper(currency_type) = 'ZWG' then vat else vat_zwg end,
  vat_usd = case when upper(currency_type) = 'USD' then vat else vat_usd end,
  discount_zwg = case when upper(currency_type) = 'ZWG' then discount else discount_zwg end,
  discount_usd = case when upper(currency_type) = 'USD' then discount else discount_usd end;

update public.provider_membership_packages
set package_price_zwg = 0, package_price_usd = 0,
    vat_zwg = 0, vat_usd = 0, discount_zwg = 0, discount_usd = 0
where membership_type = 'free';

drop index if exists public.provider_membership_packages_unique_variant;
alter table public.provider_membership_packages
  drop column currency_type,
  drop column package_price,
  drop column vat,
  drop column discount;

create unique index provider_membership_packages_unique_variant
  on public.provider_membership_packages (membership_type, package_name);

commit;
