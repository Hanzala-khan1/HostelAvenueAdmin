# Hostel Avenue Dashboard — Implementation Plan

Master plan for the admin panel (one Next.js 15 app for `OWNER`, `STAFF` and `SUPER_ADMIN`).
Source of truth for features: `../Hostel Avenue BE/docs/` (APPLICATION_FLOWS, TECH_STACK §13.7).
Rules: `../CLAUDE.md`. API problems: `../API_GAPS.md`.

**Working rules:** one agent, one task at a time, phases in order. A phase is done only when
`npm run lint`, `npm run typecheck` and `npm run build` pass and its screens were checked in the
browser (Urdu RTL + English, 360 px + desktop). After each phase: update this file + progress log.

**Status:** ✅ done · 🔄 in progress · ⬜ not started · ⏸️ blocked (reason given)

## Status dashboard

| Phase | Name | Status |
|---|---|---|
| 0 | Foundation, auth, shell, all feature screens (built) | ✅ |
| 1 | Verification & stabilisation of the built screens | ✅ |
| 2 | Luxury re-theme ("Midnight & Champagne") — chosen 2026-12-18 | ✅ |
| 3 | Accessibility & performance pass | ✅ |
| 4 | PWA manifest + Playwright E2E suite | ✅ |
| 5 | Phase-4 API screens (seat requests, leads, stale listing, landmarks, verification, expenses) | 🔄 5.1–5.3 ✅ · 5.4–5.6 ⏸️ API not built (API_GAPS #3) |

---

## Phase 0 — Built ✅

Verified: lint + typecheck + build pass; owner screens screenshot-checked in ur/en at 360 px and
desktop with real API data (no overflow, no console errors).

| # | Task | FR | Status |
|---|---|---|---|
| 0.1 | Project setup: Next 15, Tailwind v4, next-intl (`ur` default RTL, `en`), env config, scripts, README, CLAUDE.md | — | ✅ |
| 0.2 | API layer: generated OpenAPI types, single client (cookies, CSRF header, shared silent refresh), `ApiError`, error-code messages, field-error binding, cursor-list hook | §0.2 | ✅ |
| 0.3 | Design system primitives (`components/ui`): button, input, field, select, checkbox/switch, card, badge, data table → mobile cards, tabs, dialog, confirm dialog, sheet, dropdown, toast, skeleton, empty state, stat tile, seat tile, chart | — | ✅ |
| 0.4 | Auth: login (`?next=`), owner register (terms), forgot / reset / change password, role redirect, student block | FR-1, FR-4 | ✅ |
| 0.5 | App shell: collapsible sidebar, top bar, mobile bottom nav + drawer, language / theme switch, user menu, notification bell, terms prompt | FR-2, FR-95 | ✅ |
| 0.6 | Hostel frame: permission menu, read-only / past-due banners, SUBSCRIPTION_REQUIRED gate, support-mode banner, 403/404 states | FR-2, FR-74 | ✅ |
| 0.7 | Hostel setup: create hostel, overview + onboarding + submit, profile (details, Leaflet pin, facilities, photos) | FR-6–9, FR-14, FR-21 | ✅ |
| 0.8 | Rooms: single / bulk create, edit, delete with bill preview, seat tiles + optimistic quick status, seat edit / history / photos, rent list + apply | FR-15–25, FR-102 | ✅ |
| 0.9 | Residents: list / search, add (CNIC, consent, seat, CNIC copy), detail, edit, notice, transfer, checkout wizard | FR-29–36 | ✅ |
| 0.10 | Billing: invoices, payments, receipt print page, dues + WhatsApp reminders, ledger, deposits | FR-38–44 | ✅ |
| 0.11 | Import (SheetJS preview, server preview, commit), reports (charts, xlsx, print), staff, subscription page | FR-3, FR-49–55, FR-71–74, FR-99 | ✅ |
| 0.12 | Super admin: KPIs, hostels + approval + review + support mode, owners & users, subscriptions + manual payment, plans + city rates + packages, master data | FR-51, FR-73, FR-76, FR-97–99 | ✅ |
| 0.13 | Urdu typography fix: Nastaliq line heights per text size, Inter for Latin inside Urdu, LTR date inputs | FR-68 | ✅ |

## Phase 1 — Verification & stabilisation ✅

| # | Task | Depends on | Files likely affected | Status |
|---|---|---|---|---|
| 1.1 | Renumber the `?` rows in `API_GAPS.md` (6–11) | — | `API_GAPS.md` | ✅ |
| 1.2 | Browser check of all admin screens (ur/en, 360 px + desktop), fix what breaks | API running, seed admin | `components/features/admin/*` | ✅ |
| 1.3 | Functional flow check through the UI (scripted): add room → add resident → record payment → receipt → checkout; admin approve + support mode | 1.2 | feature components as needed | ✅ |
| 1.4 | Fix every defect found in 1.2–1.3; full lint / typecheck / build | 1.3 | — | ✅ |

## Phase 2 — Luxury re-theme ✅

Palette: midnight navy `#101C2C`, warm ivory `#F8F6F0`, champagne gold `#C6A56B` (accent only),
soft beige `#E9E1D4`, charcoal `#242424`. Playfair Display headings (English), Inter body, Nastaliq
for Urdu. Applies to every existing screen; no hotel pages (this app has none).

| # | Task | Files | Status |
|---|---|---|---|
| 2.1 | Tokens (light + dark), sidebar tokens, display font utility, gold rule | `globals.css` | ✅ |
| 2.2 | Fonts: Playfair Display via `next/font`, theme-color meta | `app/[locale]/layout.tsx` | ✅ |
| 2.3 | Shell: navy sidebar with gold active state, brand mark, top bar | `components/layout/app-shell.tsx`, `brand.tsx` | ✅ |
| 2.4 | Typography: serif page / card / dialog / sheet titles | `components/ui/page-header.tsx`, `card.tsx`, `dialog.tsx`, `sheet.tsx` | ✅ |
| 2.5 | Auth screens: navy brand panel with gold accents | `app/[locale]/(auth)/layout.tsx` | ✅ |
| 2.6 | Browser check of every screen, light + dark; update CLAUDE.md §3 + README | — | ✅ |

## Phase 3 — Accessibility & performance ✅

| # | Task | Status |
|---|---|---|
| 3.1 | Contrast check of every token pair (AA text, 3:1 UI) in light + dark | ✅ |
| 3.2 | Keyboard pass: menus, dialogs, sheets, seat grid, wizard; focus return; labels | ✅ |
| 3.3 | Bundle review: first-load JS per route, heavy libraries only via dynamic import | ✅ |

## Phase 4 — PWA & E2E ✅

| # | Task | Status |
|---|---|---|
| 4.1 | Web app manifest + icons (install on phone home screen) | ✅ |
| 4.2 | Playwright E2E suite (`npm run test:e2e`): login, add resident, payment, checkout, admin approve | ✅ |

## Phase 5 — Phase-4 API screens 🔄

Built when the endpoints appear in `/docs-json` (API_GAPS #3). 2026-12-18: seat requests, leads and
availability confirm are now in the API; 5.4–5.6 still wait.

| # | Task | FR | Status |
|---|---|---|---|
| 5.1 | Seat-request inbox (accept / reject / delete / add as resident) | FR-101 | ✅ |
| 5.2 | Leads page | FR-70 | ✅ |
| 5.3 | Stale-listing confirm | FR-28 | ✅ |
| 5.4 | Landmark override | FR-13 | ⏸️ |
| 5.5 | Verification upload + admin queue | FR-77 | ⏸️ |
| 5.6 | Expenses + profit | FR-45, FR-54 | ⏸️ |

---

## Progress log

| Date | Phase / task | Note |
|---|---|---|
| 2026-12-18 | 0.1–0.6 | Foundation, auth, shell, frames. lint + typecheck + build pass. |
| 2026-12-18 | 0.7–0.12 | All feature screens built against the real API. lint + typecheck + build pass; owner screens checked in the browser. |
| 2026-12-18 | 0.13 | Urdu typography fix verified in screenshots. |
| 2026-12-18 | Phase 1 | API_GAPS renumbered (1–11). Admin screens checked (ur/en, 360 px + desktop): no overflow, no console errors. UI flows pass via `scripts/flow-check.mjs` (add room → add resident → payment → receipt → checkout with dues) and `scripts/admin-flow-check.mjs` (submit → approve → support mode → end). No app defects found. lint + typecheck + build pass. |
| 2026-12-18 | Phase 2 ✅ | Midnight & Champagne tokens (light + dark), Playfair headings (`.title-serif`, Nastaliq in Urdu), navy sidebar with gold active state, navy auth panel. Screens checked ur/en, 360 px + desktop, light + dark (owner + admin): no overflow, no console errors. |
| 2026-12-18 | Phase 3 ✅ | Contrast: every token pair passes AA (text ≥ 4.5, ring ≥ 3). Fixes: gold focus ring on navy panels (`[data-navy-panel]`); controlled dialogs/sheets now return focus to the opener (`use-return-focus`). `scripts/keyboard-check.mjs` 9/9. Bundle: heavy libs only via dynamic import; route first-load 245–261 kB (103 kB shared). |
| 2026-12-18 | Phase 4 ✅ | `app/manifest.ts` + navy/gold icon set (`public/icon.svg`, PNGs via `scripts/make-icons.mjs`), default favicon replaced. `npm run test:e2e` (Playwright, real API, one login per role via setup project): 9 passed, 1 skipped (optional pending-hostel approval). lint + typecheck + build pass. |
| 2026-12-18 | 5.1–5.3 🔄 | API now has seat requests, leads, availability confirm. Built: inbox (`/seat-requests`, accept / reject / remove, call + WhatsApp after accept), add-as-resident (resident form in request mode → `/convert`), leads page (`/leads`, 7/30/90 d), stale banner on overview, `/h/:id/…` notification links, 2 new notification types. lint + typecheck + build pass. Browser + `e2e/seat-requests.spec.ts` pending (dev server on :3001 needs a clean restart). |
| 2026-12-18 | 5.1–5.3 ✅ | Verified: `e2e/seat-requests.spec.ts` (student request → accept → phone → add as resident) passes; full suite 10 passed, 1 skipped. Screens checked ur/en, 360 px + desktop. Fixes: seat code / reason / student message direction in Urdu (`t.rich` + `.num`, `bdi`, `dir="auto"`); stat-tile labels wrap to 2 lines instead of truncating. Confirm endpoint → 200 `FRESH`. |
| 2026-12-27 | Cities from the API | Master-data pickers and city names use every active city (`usePublicCities`), not only the loaded admin rows. Hostel form and add-hostel dialog say when a city has no areas yet. Checked with 605 cities, ur 360 px + en 1280 px. lint + typecheck + build pass. |
