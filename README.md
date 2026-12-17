# Hostel Avenue — Dashboard

The dashboard for **hostel owners, wardens and the Hostel Avenue team**: one Next.js 15 app,
three roles, Urdu (RTL, default) + English, mobile-first.

| Role | What they get |
|---|---|
| `OWNER` | Their hostels (up to the plan limit): setup, rooms & seats, residents, billing, import, reports, staff, subscription |
| `STAFF` (warden) | The hostels they are assigned to, limited to the rights the owner gave them |
| `SUPER_ADMIN` | `/admin`: KPIs, hostel approval, users & owners, subscriptions, plans, master data, support mode |
| `STUDENT` | Not served — shown a link to the public website |

Related projects (separate folders / repos):

- **API** — `../Hostel Avenue BE` (NestJS, `http://localhost:4000`). The only source of data and
  business rules. Product docs: `../Hostel Avenue BE/docs/`.
- **Public site + student app** — `../Hostel Avenue FE` (port 3000).

## Getting started

Requirements: Node 22+, npm 10+, the API running locally.

```bash
npm install
cp .env.example .env.local      # adjust if your API / site run elsewhere
npm run dev                     # http://localhost:3001 → redirects to /ur
```

The API must allow this origin: add `http://localhost:3001` to `CORS_ORIGINS` in the API's `.env`.
Log in with the super admin created by the API's `npm run db:seed`, or register an owner at
`/register`.

### Environment (`.env.local`, read only by `src/config/env.ts`)

| Variable | Purpose |
|---|---|
| `PORT` | Dev / start port (default 3001) |
| `NEXT_PUBLIC_API_URL` | API origin, e.g. `http://localhost:4000` (the client adds `/api/v1`) |
| `NEXT_PUBLIC_SITE_URL` | Public website — terms / privacy links, student redirect |
| `NEXT_PUBLIC_SUPPORT_WHATSAPP` | WhatsApp support number (FR-96) |
| `NEXT_PUBLIC_TERMS_VERSION` | Must equal the API's `TERMS_VERSION` |
| `NEXT_PUBLIC_MAP_TILE_URL` | Map tile server for the location pin |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on `$PORT` (3001) |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint + Prettier check |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run format` | Prettier write |
| `npm run api:types` | Regenerate `src/lib/api/schema.d.ts` from the API's OpenAPI spec (`API_SPEC_URL`, default `http://localhost:4000/docs-json`) |
| `npm run test:e2e` | Playwright end-to-end tests against the running API + app (`e2e/README.md`) |

## How it works

- **Auth:** the API sets httpOnly cookies; every call uses `credentials: 'include'`. On a `401`
  the client refreshes once (one shared refresh per tab) and retries; if that fails the user goes
  to `/login?next=…`. `GET /me` decides the role, hostels and per-hostel permissions.
- **Types:** generated from the API's OpenAPI spec — never written by hand.
- **Data:** TanStack Query hooks in `src/hooks/`; every list is cursor-paginated ("Load more").
- **Errors:** every API error `code` has a translated message in `src/messages/{ur,en}/errors.json`.
- **Subscription states:** read-only banner (`SUBSCRIPTION_READ_ONLY`), full-page "choose a plan"
  gate (`SUBSCRIPTION_REQUIRED`), trial / past-due banners.
- **Support mode:** a super admin opens any hostel's dashboard with a clear "acting as admin" banner.
- **Design system:** "Midnight & Champagne" tokens in `src/app/globals.css` (navy / ivory / champagne gold, light + dark; Playfair Display headings, Inter body, Noto Nastaliq Urdu), primitives in
  `src/components/ui`.

See `CLAUDE.md` for the rules, `docs/IMPLEMENTATION_PLAN.md` for progress, and `API_GAPS.md` for API
issues waiting on the backend.
