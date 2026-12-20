# Garikai Realty Admin Console

This directory contains the TanStack Start frontend and Base44 backend resources for the internal Garikai Realty administration console.

- Base44 provides authentication, entity storage, backend functions, access control and hosting.
- Entity schemas live in `base44/entities/`.
- The frontend lives in `src/` and connects through the Base44 SDK.
- No Supabase client, external database or separate authentication provider is used.

## Setup

1. Link this directory to the Garikai Realty Base44 app using the Base44 CLI / GitHub sync workflow.
2. Set `VITE_BASE44_APP_ID` to the linked Base44 app ID.
3. Install dependencies and run the Base44 local development workflow so entity schemas and functions are loaded.
4. Configure Base44 authentication and invitation settings before granting admin access.

Do not consider this app production-ready until the Base44 app ID, platform authentication, server-side admin authorization, entity rules and email integration have been configured and tested. No live data or integration is simulated in this repository.
