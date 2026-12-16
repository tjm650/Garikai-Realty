-- Remove duration from the package catalogue.
-- Duration remains a provider's subscription/requisition choice and is stored
-- on provider_memberships and the payment request snapshot, not on the package.
begin;

drop index if exists public.provider_membership_packages_unique_variant;

alter table public.provider_membership_packages
  drop column if exists package_duration;

create unique index provider_membership_packages_unique_variant
  on public.provider_membership_packages (membership_type, package_name, currency_type);

commit;
