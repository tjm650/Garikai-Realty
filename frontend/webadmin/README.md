# Garikai Realty Admin Console

This directory contains the TanStack Start frontend and Base44 entity definitions for the internal Garikai Realty administration console.

## Vercel deployment

The Vercel project is configured with this directory as its Root Directory: `frontend/webadmin`.
- Framework preset: TanStack Start
- Node.js: 22.x
- Install command: `npm install`
- Build command: `npm run build`

Keep shared source dependencies inside this directory or enable Vercel's source-files-outside-root setting.

## Connected Base44 application

- App ID: `6b25536d1561a0438c9b1ea3`
- Editor: https://app.base44.com/apps/6b25536d1561a0438c9b1ea3/editor/preview
- Published app: https://code-lovely-sync-flow.base44.app

The public app ID is configured as the frontend default. Base44 provides authentication, entity storage, backend functions, access control and hosting. Entity schemas live in `base44/entities/`; frontend code lives in `src/`.

No Supabase client, external database or separate authentication provider is used.

## Local development

1. Install dependencies.
2. Run the Base44-supported local development workflow for this app.
3. Configure authentication, invitations, entity permissions and server-side admin authorization in the Base44 application.
4. Test the app with an authorised administrator account.

Do not consider this app production-ready until the Base44 app connection, authentication, server-side authorization, entity rules and email integration have been configured and tested. No live data or integration is simulated in this repository.
