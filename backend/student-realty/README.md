# Garikai Realty — Students Realty Backend (Supabase)

This directory contains the existing production student accommodation backend source: Supabase Edge Functions, CLI configuration, and SQL migration files. It lives in `backend/student-realty/`, alongside the separate `backend/main-realty/` scaffold.

## Production project
- Project ref: `fpktfufvnfauahriwjuf`
- This is the existing student system. Moving the source directory does not create or change the hosted Supabase project.
- Production schema and deployed function inventory are authoritative.
- Django is retired and out of scope.

## Supabase CLI configuration

`backend/student-realty/config.toml` contains the project ref and per-function settings, including existing JWT-verification behavior and each function's Deno import-map file. Use the repository wrapper from the repository root so the CLI reads configuration and function source directly from this backend directory:

```bash
# Inspect CLI help through the student backend layout
./scripts/supabase.sh --help

# Deploy one explicitly selected function only
./scripts/supabase.sh functions deploy whatsapp-webhook --project-ref fpktfufvnfauahriwjuf
```

The wrapper stages only `backend/student-realty/` into a temporary CLI-compatible `supabase/` directory, then runs the CLI against that temporary project. Source files are imported from `backend/student-realty/`; `backend/main-realty/` is never included in student operations. Authenticate the Supabase CLI first using `supabase login`; do not put access tokens in repository files.

**Production safety:** the checked-in migration history is incomplete. The wrapper intentionally blocks database migration/push/reset/pull/repair/diff operations until the missing historical migrations are recovered and reviewed. Deploy only a specific Edge Function after reviewing its source and confirming the required server-side secrets are configured. Do not deploy all functions as a batch.

## Function map
| Function | Responsibility |
|---|---|
| whatsapp-webhook | Meta webhook verification, inbound event ledger, delivery statuses, outbound messages and Student/Provider dispatch |
| student-accommodation-search | Student accommodation workflow, guided/all-in-one requirements, property results, selection and booking-request progression |
| property-search | Retained matching/ranking endpoint called by student-accommodation-search; do not merge or delete |
| student-my-bookings | Student booking history, linked by WhatsApp phone and conversation |
| provider-conversation | Provider identity gate and menu router |
| provider-manage-bookings | Provider pending booking review, accept/decline and student update |
| provider-manage-properties | Provider-owned property listing/details and availability toggle |
| provider-property-insights | Provider-owned property and booking summary |\n| provider-business-services | Legacy provider service handlers for tenant records, move-in confirmation, property promotion and QR requests |\n| provider-membership | Database-driven Free/Premium Membership menus, package eligibility, subscription checks and payment requisitions |\n| provider-tenant-reminders | Scheduled 12-hour tenant-detail WhatsApp template trigger |
| about-us | Shared company information endpoint |
| provider-booking-webhook | Legacy/internal provider booking RPC endpoint; retain until callers and compatibility are verified |
| jeff-conversation | Legacy Student conversation endpoint retained during transition |

## Security contract
- Public Meta webhook: JWT verification is disabled by design; Meta signature verification must remain enabled in the function.
- Internal functions: JWT verification is disabled only where server-to-server calls require it. The functions must validate the appropriate internal bearer token or `PROVIDER_WEBHOOK_SECRET` header.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code.
- Provider mutations must filter by the provider ID resolved from the verified provider phone and must not trust a provider ID supplied by the caller.
- Never commit Supabase access tokens, database passwords, WhatsApp credentials, or other secrets.

## Migration notes
Production migration history contains versions whose original SQL is not all present in this repository. Do not fabricate historical migrations. Recover and compare the original migrations or a reviewed baseline before running any migration replay or database mutation commands. Add future database changes as new migration files and review them before production application.

## Provider Business Services (feature branch implementation)

The provider WhatsApp menu adds **Business Services** without changing the existing greeting or removing existing menu items. Business Services contains Premium Membership, Boost Your Property Market, QR Code Marketing and Payments.

- Provider requests are recorded in `provider_service_requests` with a snapshot of the provider's saved email address. No payment email is automatically composed or sent; Garikai staff prepare and send the information.
- Premium Membership requests support monthly, annual and subscription-information requests. Tenant Management is included within Premium Membership.
- Property promotion and QR-code requests are recorded for Garikai staff. Staff execute promotions and generate QR codes; providers do not self-generate campaigns or QR codes.
- Payment-information requests are recorded for staff follow-up by email.
- Approved provider bookings initialize a pending tenant record. The reminder worker sends the configured WhatsApp template once the record is at least 12 hours old.
- The tenant reminder template must have four body placeholders in this order: tenant name, check-in date, rental payment schedule, property name. It must have three quick-reply buttons in this order: Confirm Tenant Details, Edit Tenant Details, Submit Tenant Details.

### Required Edge Function secrets and scheduling

Existing secrets are reused: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PROVIDER_WEBHOOK_SECRET`, `WHATSAPP_ACCESS_TOKEN` (or `META_ACCESS_TOKEN`), and `WHATSAPP_PHONE_NUMBER_ID` (or `META_PHONE_NUMBER_ID`).

Set:
- `WHATSAPP_TENANT_DETAILS_TEMPLATE_NAME` to the approved Meta template name.
- `WHATSAPP_TENANT_DETAILS_TEMPLATE_LANGUAGE` to the approved template language (defaults to `en`).

Schedule `provider-tenant-reminders` to run every 5 minutes using Supabase Cron or an authenticated external scheduler. Send POST requests with the `x-jeff-provider-secret` header. The worker is idempotent per tenant record and only marks a reminder sent after Meta accepts the template message.

**Deployment safety:** The new migration is committed as source only. The repository documents incomplete historical production migration source and blocks migration pushes. Review/reconcile migration history before applying the new migration to production. Deploy the two new Edge Functions and updated provider functions only after the migration is safely applied and the Meta template is approved.

- Providers explicitly confirm **Successful Accommodation** only after the student has moved in, or record **Student Has Not Moved In**. Booking acceptance by itself never creates a successful placement.
- Successful move-ins are counted across all properties under the same provider. At the fifth successful placement, every accrued placement-fee record for that provider changes to payable. The commission amount remains unset until Garikai staff apply the agreed fee schedule; no amount is invented by the system.
- Placement confirmations are idempotent per booking. The database RPC locks the tenant record and enforces one placement ledger row per booking.

## Provider Membership workflow

The provider main menu label is **Membership**.

- Free Membership packages are loaded from `provider_membership_packages`: Tenant Management (available for a tenant staying at least two days), Membership Record (payment/subscription history), and Property Analytics (property statistics). Selecting one creates a `provider_membership_requests` record for the future Garikai administration website. Free package prices are constrained to zero.
- Premium Membership package options are loaded from the same table: Boost Your Property Market - Tenant Placement Commission; QR Code Marketing - Tenant Placement Commission; Business Partnerships and Referral Commissions; Property Market Intelligence; and Subscribe to all (1,2,4).
- The selected Premium package is checked against the provider's active, unexpired subscription before the service is opened. If no active subscription exists, the provider chooses monthly/yearly duration and ZWG/USD currency.
- The package catalogue stores package price, VAT amount, discount amount and reason, and the long-form `what_you_are_paying_for` explanation. Total is calculated as package price minus discount plus VAT; it is not stored in the package catalogue.
- `package_price` is nullable for Premium variants until Garikai configures the actual price. The workflow will not generate a misleading payment requisition while the selected package/currency/duration has no configured price.
- A configured subscription creates a pending-payment membership record and a payment requisition snapshot for the future administration/payment workflow. It does not activate the membership until payment is confirmed by the payment workflow.


## Provider Membership workflow

The provider main menu uses **Membership** and routes to the dedicated `provider-membership` Edge Function. Membership has separate Free and Premium menus.

- **Free Membership** packages are loaded from `provider_membership_packages` and have a package price of zero. Tenant Management, Membership Record, and Property Analytics create requests in `provider_membership_requests` for the future Garikai administration website.
- **Premium Membership** packages are loaded from the same catalogue. The catalogue contains the five premium offerings shown in the Membership workflow. Each offering can have monthly/yearly and ZWG/USD variants.
- A provider with an active, unexpired subscription to a selected package is routed to the included service workflow. Providers without an active subscription are shown the subscription requisition steps: duration, currency, item price, discount and reason, VAT, calculated total, and the long-form “What you are paying for” explanation.
- The package catalogue stores the base package price, VAT amount, discount amount, discount reason, duration, currency, description, and “What you are paying for”. **Total price is calculated at request time as package price - discount + VAT; it is not stored on the package catalogue.** A subscription/payment requisition keeps a snapshot of the amount presented at the time of request.
- Premium package prices are intentionally left unconfigured until Garikai sets the approved amounts. A package with no configured price cannot create a payment requisition. No price or VAT rate is invented.
- The new tables are service-role-only with RLS enabled. The future admin website will manage package catalogue entries, review Free Membership requests, and manage subscription/payment statuses.
- The separate `provider-business-services` function remains responsible for the existing provider property-promotion, QR request, tenant-management, and payment-information request workflows.
