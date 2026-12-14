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
| provider-property-insights | Provider-owned property and booking summary |\n| provider-business-services | Provider Business Services requests, Premium Membership requests, tenant records, successful move-in confirmation and provider-wide placement-fee threshold, promotion/QR requests and email-based payment-information requests |\n| provider-tenant-reminders | Scheduled 12-hour tenant-detail WhatsApp template trigger |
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
