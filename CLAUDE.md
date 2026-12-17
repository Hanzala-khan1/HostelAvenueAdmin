# CLAUDE.md — Hostel Avenue Dashboard (Admin FE)

Rules for every task in this repository — the **Hostel Avenue dashboard**: one Next.js 15 app for
three roles (`OWNER`, `STAFF` = warden, `SUPER_ADMIN`). They are mandatory. If a task seems to need
breaking one, stop and ask.

| Source of truth | Where |
|---|---|
| Product, flows, API contract | `../Hostel Avenue BE/docs/` (read only) — `APPLICATION_FLOWS.md` per screen, `TECH_STACK.md` §13.7 frontend rules |
| API types, enums, error codes | The API's OpenAPI spec → `src/lib/api/schema.d.ts` (generated, `npm run api:types`) |
| This app's task list | `docs/IMPLEMENTATION_PLAN.md` |
| Missing / broken endpoints | `API_GAPS.md` (the backend agent reads it) |

Sibling projects (never edit them): API `../Hostel Avenue BE` (NestJS, `http://localhost:4000`),
public site + student app `../Hostel Avenue FE` (port 3000). This app runs on **port 3001**.
`STUDENT` users are not served here — they see a message linking to `NEXT_PUBLIC_SITE_URL`.

## 1. Architecture rules

- **The API is the authority.** No business rules here (seat status, billing maths, permissions,
  subscription state). The UI only hides what `/me` says is not allowed (UX); the API enforces.
- **Types only from the spec.** Import from `@/lib/api/types` (aliases over `schema.d.ts`). Never
  hand-write an API request / response type, enum or error code. After an API change:
  `npm run api:types` (API running) and fix the compile errors.
- **One API client:** `src/lib/api/client.ts` (`api<T>()`): cookies (`credentials: 'include'`),
  JSON `Content-Type` on every write (API CSRF guard), one shared silent refresh on `401`, typed
  `ApiError { status, code, details }`. Components never call `fetch` directly.
- **Env only in `src/config/env.ts`** (Zod-validated). No hardcoded URLs, ports or limits.
- **Server state:** TanStack Query hooks in `src/hooks/` (one file per feature). **URL state** for
  filters / tabs. **Form state:** React Hook Form + Zod (form schemas live here; the API re-validates).
  Small React Context for UI only (hostel context, sidebar). No Redux / Zustand.
- **Lists:** always cursor pagination (`?cursor=&limit=` → `{ data, nextCursor }`) via
  `useInfiniteQuery` + "Load more". Never load everything.
- **Errors:** map `ApiError.code` to `errors.<CODE>` in the message files (`useErrorMessage`).
  `400 VALIDATION_ERROR` → `applyFieldErrors(form, error)`. `403 SUBSCRIPTION_READ_ONLY` → banner;
  `403 SUBSCRIPTION_REQUIRED` → full-page "choose a plan and pay" gate (only subscription routes
  reachable); `403/404` → "not found / no access" state; `429` → wait message; `5xx` → retry, keep form data.
- **Destructive actions** always go through `<ConfirmDialog>` whose text says exactly what will happen.
- **Missing endpoint or wrong behaviour:** do not work around it — append to `API_GAPS.md`.

## 2. Layout

```
src/
├── app/[locale]/
│   ├── (auth)/            login, register, forgot-password, reset-password
│   ├── hostels/new        create hostel (FR-6)
│   ├── hostels/[hostelId] owner / warden dashboard (also admin support mode)
│   ├── admin/             super admin panel
│   ├── account/           change password
│   └── print/             print-only pages (receipt, reports) — no app shell
├── components/ui/         design-system primitives (no data fetching)
├── components/layout/     app shell, sidebar, top bar, banners, bell
├── components/features/   feature components (seat-grid, resident-form, …)
├── config/env.ts          the ONLY place reading process.env
├── hooks/                 TanStack Query hooks per feature
├── i18n/                  next-intl routing / request config
├── lib/api/               client, errors, generated schema, type aliases
├── lib/                   format, auth helpers, utils
└── messages/{ur,en}/      one JSON file per namespace (both locales always complete)
```

## 3. UI rules ("Midnight & Champagne" design system)

- Tokens only (`bg-surface`, `text-muted`, `bg-primary`, `text-heading`, `bg-sidebar`, `text-success` …)
  from `globals.css`; no raw hex in components. Light + dark mode. Palette: midnight navy, warm ivory,
  champagne gold (accent only — active nav, brand mark, `.gold-rule`; never body text on ivory),
  soft beige borders, charcoal text. Headings use `.title-serif` (Playfair Display; Nastaliq in Urdu)
  with theme text sizes only (they carry the Urdu line-heights).
- **Urdu (RTL) is the default locale**, English second. Every string through next-intl; both
  `ur` and `en` files complete. Use logical properties (`ms-*`, `pe-*`, `start-*`, `border-e`),
  never `ml/mr/left/right`. Numbers / money / phones use the `.num` (Inter, LTR) class.
- Owner / warden screens are **mobile-first from 360 px** (tables become stacked cards); admin is
  desktop-first but usable on a tablet.
- Heavy libraries (Leaflet, SheetJS, Chart.js, image compression) only via dynamic `import()` on
  the screen that uses them.
- Radius 12 px cards / 10 px controls; 150–250 ms transitions; respect `prefers-reduced-motion`;
  visible focus rings; labelled inputs; AA contrast.
- Server Components by default; `"use client"` as low as possible. Dashboard data is client-side
  (TanStack Query) because it is per-user and cookie-authenticated on the API domain.

## 4. Commands & definition of done

```
npm run dev        # http://localhost:3001
npm run api:types  # regenerate src/lib/api/schema.d.ts from http://localhost:4000/docs-json
npm run lint       # ESLint + Prettier check
npm run typecheck  # tsc --noEmit
npm run build
npm run test:e2e   # Playwright against the running API + app (see e2e/README.md)
```

A task is done when lint, typecheck and build pass, the screen was checked in **Urdu RTL and
English at 360 px and desktop**, `docs/IMPLEMENTATION_PLAN.md` is updated, and any API problem is in
`API_GAPS.md`. Do not commit or push unless asked; never commit `.env*` files.
