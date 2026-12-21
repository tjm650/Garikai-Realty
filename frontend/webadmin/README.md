# Garikai Realty - Web Administration Console

A Next.js and React administration console. It currently runs as a frontend-only preview; its records are stored in this browser and can later be connected to the Supabase backend.

## Local development

```bash
npm ci
npm run dev
```

No environment variables, Supabase URL, or Supabase key are needed to run the frontend. Preview records are saved in this browser's local storage and are not shared with other users or devices. `/` opens the `/signin` screen and the dashboard is available at `/dashboard`. The sign-in page is a frontend scaffold only: Supabase Auth and user-profile role verification must be configured before sign-in or route protection is enabled. The Administration navigation group is shown only when the session profile role is `admin`. Backend email delivery is also not enabled; email actions open a draft in the device's email app.

The restored interface includes the dashboard, provider and property management, membership packages and records, marketing requests, packages, campaigns and reports, transactions, partnerships and participants, and administration accounts and audit activity. List/detail pages and forms use local preview data until a backend is connected.

## Build

```bash
npm run build
npm run start
```

## Deployment

Deploy the project root as `frontend/webadmin`; Vercel uses Next.js with `npm ci` and `npm run build`. The existing administration pages now use the Next.js App Router while retaining the current React UI components and preview-data behavior. Supabase integration can be added later without changing the frontend routes and forms.
