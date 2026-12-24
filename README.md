# BuildSphere

Construction site management app for **Sai Surya Construction**, built with React 19, TypeScript, Vite, Chakra UI v3 and Supabase.

## Features

- **Authentication** — Supabase email/password sign-in, protected routes, return-to-origin after sign-in, cross-tab sign-out and session-expiry handling, and confirmed sign-out that clears local auth/app keys.
- **Dashboard** — six KPI cards, expiring-work/site/labour-cost cards, billing and attendance trends, works-by-status, stock-by-site charts, and recent activity. Widgets load independently and can be retried individually.
- **Works** — create/edit work orders with atomic resource and financial saving (`save_work_with_children`), derived Active/Expiring/Expired/Unscheduled status, CSV reports safe against spreadsheet formula injection, and Google Drive sync. Lists support URL-synced pagination (`page` / `pageSize`), search, filters and sortable columns.
- **Work attachments** — private Supabase Storage uploads with drag-and-drop, type/size/duplicate validation, XHR progress bars, retry, signed links, and confirmed removal.
- **Resources** — resource master modal tracked in the URL (`?id=` / `?new=1`), referenced-resource read-only rules, per-site stock, and atomic site-to-site transfers via `transfer_resource`.
- **Sites** — site list with labourer counts, create/edit modal, duplicate-name feedback, and deactivation for sites with history.
- **Labour Attendance** — labourer master, daily attendance marking with Present/Absent/Half-day/Overtime, overtime hours, shortcuts, atomic sheet saves (`save_attendance_sheet`, including cleared rows), unsaved-change guards, and paginated reports with filters, summary cards, sorting, CSV export and day-by-day drill-down.

## Getting started

### Prerequisites

- Node.js 20+
- A Supabase project with at least one Auth user (sign-up is intentionally out of scope)

### Environment

Copy `.env.example` to `.env` and fill in:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

Use only the Supabase **anon** key in `VITE_*` variables.

### Database migration

Run `supabase/migrations/0001_buildsphere_modules.sql` once in the Supabase SQL editor (or with the Supabase CLI). It is safe to re-run and adds:

- `sites`, `labourers`, `attendance`, `site_resources`, `resource_transfers`, `work_attachments`
- `transfer_resource()` and `save_work_children()` RPCs
- Row Level Security for all 10 tables (signed-in users only)
- the private `work-attachments` storage bucket (10 MB limit, allowed MIME types)

A matching rollback lives in `supabase/migrations/0001_down.sql`. Empty the `work-attachments` bucket in the dashboard first if it contains files.

Then run `supabase/migrations/0002_ui_pagination_fixes.sql` (safe to re-run). It adds the atomic `save_work_with_children()`, `save_attendance_sheet()` and `add_resource_stock()` RPCs used by the frontend. Its rollback is `supabase/migrations/0002_ui_pagination_fixes_down.sql`.

### Development

```bash
npm install
npm run dev
```

Other scripts:

```bash
npm run lint           # ESLint
npm run test           # Vitest unit/component tests
npm run test:watch     # Vitest watch mode
npm run test:coverage  # Vitest with V8 coverage
npm run test:e2e       # Playwright smoke tests (install browsers once with npx playwright install chromium)
npm run build          # TypeScript build + Vite production build
npm run preview        # Preview the production build
npm run cap:build
npm run cap:open
```

## Architecture

```
src/
  app/        App, providers, router, modules registry, AppLayout
  core/       config, Supabase client, auth guards, errors,
              shared UI, charts, formatting/CSV/validation/files
  features/
    auth/
    dashboard/
    works/
    resources/
    sites/
    attendance/
  NotFoundPage.tsx
```

- Each feature is self-contained: `api.ts` is the only file in a feature that talks to Supabase.
- Routes and sidebar navigation are built from `src/app/modules.ts`; remove a module from that list to remove it from the app.
- Shared helpers live in `core/` and features never import each other's internals.
- Charts are hand-written SVG components (no extra chart dependency).
- Upload progress uses `XMLHttpRequest` against the Supabase Storage endpoint so no extra upload dependency is needed.

## Routes

| Path | Access |
| --- | --- |
| `/signin` | Signed-out only |
| `/` → `/dashboard` | Signed-in |
| `/dashboard` | Signed-in |
| `/works`, `/works/new`, `/works/:id` | Signed-in |
| `/resources` (`?id=` / `?new=1` opens the modal) | Signed-in |
| `/sites` | Signed-in |
| `/attendance`, `/attendance/labourers`, `/attendance/reports` | Signed-in |
| `/worklist`, `/workdetails/:id`, `/resources/:id` | Legacy redirects |
| `*` | 404 page |

## Verification notes

- Work status expiry = work order date + validity months. Expiring means within 30 days, and missing date/validity is Unscheduled.
- Half-day counts as 0.5 man-day. Overtime counts as 1 man-day plus `overtime_hours × daily_wage / 8` in estimated wages.
- CSV exports use CRLF, UTF-8 BOM, and prefix formula-leading cells (`=`, `+`, `-`, `@`, tab, CR) with an apostrophe.
- Google Drive sync requires `VITE_GOOGLE_CLIENT_ID` and the Google Identity Services script loaded in `index.html`.

## CI

`.github/workflows/ci.yml` runs on Node 20 for pushes to `main` and pull requests: `npm ci`, `npm run lint`, `npm test`, `npm run build`, installs Chromium with `npx playwright install --with-deps chromium`, and runs `npm run test:e2e`. Placeholder `VITE_*` values are used so no real Supabase project is required in CI.

## Deployment

The app is configured for Vercel (`vercel.json`) and Capacitor Android (`capacitor.config.ts`, `android/`). `vite.config.ts` keeps `base: './'` for Capacitor asset loading.
