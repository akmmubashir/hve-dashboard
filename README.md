# AFFA Equipment Rental ERP

Originally exported from [Magic Patterns](https://magicpatterns.com), then converted into a real
client-routed single-page app (react-router-dom) — there is no longer one static HTML page per screen.

## Getting started

1. `npm install`
2. `npm run dev`
3. Open the printed URL — it redirects to `/#/login`. Use any "Enter as a role" card for a quick
   sign-in, or sign in with a matching email/password from `src/screens/auth/login.screen/index.tsx`.

## Structure

Two separate single-page apps are built, since they have different shells and viewports:

- **AFFA ERP** (`index.html` → `src/main.tsx` → `src/affa-erp.design`) — the desktop app for every
  office role (GM, Rental, Workshop, Purchase, Finance, Admin). Routes live under `/#/<screen>`,
  e.g. `/#/finance-dashboard`, `/#/invoices`.
- **AFFA Field App** (`field/index.html` → `src/field-main.tsx` → `src/affa-field-app.design`) — the
  mobile app for Operators and Mechanics. Routes live under `/field/#/<screen>`, e.g.
  `/field/#/my-work`.

Both use a hash-based router (`#/...`) so deep links and page refreshes work on any static host,
with no server-side rewrite rules required.

Screens live under `src/screens/<domain>/<name>.screen/`, grouped by business area:

- `gm/` — GM dashboard, fleet, companies & branches, approvals, risks, vehicle 360
- `rental/` — rental dashboard, contracts, orders, dispatch, timesheets, returns, etc.
- `workshop/` — workshop dashboard, job board, mechanics, preventive maintenance
- `purchase/` — requisitions, quotations, purchase orders, stock, transfers, scrap
- `finance/` — finance dashboard, billing, invoices, ledger, tax, budgets, reports, period close
- `admin/` — users & roles, approval rules, master data, policy settings, audit, migration status
- `field/` — the Field App's own screens (operator/mechanic home, timesheet, report issue, etc.)
- `auth/` — login, profile

`src/shared/affa/` holds the code shared across screens: the app shell/sidebar (`Shell.tsx`), the
shared context and routing table (`context.tsx`), scope/role data, UI primitives, and the
cross-app "field bridge" that lets Field App submissions show up live in the ERP.
