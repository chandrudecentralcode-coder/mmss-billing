# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## How to Run

```bash
cd /home/chandrumurugan/mmss_billing_softer
./start.sh          # starts backend (port 8001) + frontend (port 3001)
```

Or manually:

```bash
# Backend
cd backend && python3 -m uvicorn main:app --reload --port 8001

# Frontend
cd frontend && npm run dev -- --port 3001
```

Install dependencies:
```bash
pip install -r backend/requirements.txt
cd frontend && npm install
```

There is no test suite. Run the app directly to verify changes.

---

## Architecture

Two independent processes sharing one SQLite database:

```
mmss_billing_softer/
├── backend/           # FastAPI (Python 3)
│   ├── main.py        # App factory + router registration
│   ├── schemas.py     # Pydantic models
│   └── routers/       # One file per resource group
├── frontend/          # Next.js 16 App Router (TypeScript)
│   └── src/
│       ├── app/       # One folder = one route
│       ├── components/
│       │   ├── layout/   Sidebar, Providers, SSR-bypass wrappers
│       │   ├── billing/  BillingCart, ProductGridPopup
│       │   └── shared/   Button, Card, Input, StatCard, DataTable, PageHeader
│       └── lib/
│           ├── api.ts    All Axios calls (typed)
│           ├── store.ts  Zustand: useBillingStore, usePurchaseStore
│           └── types.ts  Shared TS interfaces
├── core/
│   ├── database.py    # All SQLite access — plain functions, no ORM
│   └── pdf_generator.py  # ReportLab PDF generation
└── config.ini         # Company info + LowStockThreshold
```

`core/database.py` and `core/pdf_generator.py` are imported by all backend routers. Each router adds both `_PROJ` and `_PROJ/core` to `sys.path` (core first so `import database` resolves to `core/database.py`, not the project root).

---

## Backend Patterns

**Router per resource** — `products.py`, `billing.py`, `purchase.py`, `suppliers.py`, `dashboard.py`, `reports.py`, `db_ops.py`. Each does two `sys.path.insert` calls: `_PROJ/core` first (so `import database` finds `core/database.py`), then `_PROJ`.

**Schemas in `schemas.py`** — All Pydantic `BaseModel` classes live here. Routers import from it.

**Database migrations** — `database.init_db()` runs on every startup. New columns are added via the `migrations` list (ALTER TABLE … ADD COLUMN, silently ignored if column exists). Never drop or rename columns.

**Purchase = product upsert** — `save_purchase_to_db()` always upserts `products` (stock +qty, price/hsn/gst updated). No separate "add product" step.

**Financial year** — Indian FY (Apr–Mar), formatted `"2026-27"`. `database.get_financial_year(date_str)` is the single conversion point. `fy_bill_number` / `fy_purchase_number` reset to 1 each April 1.

**Date format** — All date strings are `DD-MM-YYYY` or `DD-MM-YYYY HH:MM:SS`. Never ISO. `_parse_date()` handles both `DD-MM-YYYY` and `DD/MM/YYYY`.

**DB backup/restore** (`/api/db/*`) — `db_ops.py` handles SQLite file export/import and JSON export/import. SQLite imports auto-backup the current DB to `db_backups/` first.

---

## Frontend Patterns

**App Router pages** — `src/app/<route>/page.tsx`. Each page is `"use client"` and fetches via TanStack Query.

**SSR bypass** — `SidebarWrapper` and `MainWrapper` use `dynamic(() => import(...), { ssr: false })` to prevent UlaaDark browser extension SVG injections from causing hydration mismatches.

**TanStack Query** — Server state. All API calls go through `src/lib/api.ts` (Axios wrapper). Default `staleTime: 30_000ms`.

**Zustand stores** — Cart state only:
- `useBillingStore` — sales cart, customer name, bill date
- `usePurchaseStore` — purchase cart, supplier, invoice header

**Shared components** — `Button` (variants: primary/gradient/blue/amber/purple/secondary/danger/ghost), `Card` (accent color, noPad), `Input` (icon, accent), `StatCard` (color variants + trend), `DataTable` (generic typed table).

**Inline styles for extension immunity** — In `ProductGridPopup`, product name and price use `style={{ color: "..." }}` to prevent UlaaDark from overriding visibility.

**Tailwind v4** — Dynamic class strings in function returns are NOT scanned. Use inline ternaries directly in JSX. Never return class strings from helper functions.

---

## Key API Endpoints

| Path | Description |
|------|-------------|
| GET /api/products | List all products |
| POST /api/bills | Create bill + generate PDF |
| GET /api/bills/{id}/pdf | Download/re-generate PDF |
| POST /api/purchases | Create purchase + update stock |
| GET /api/dashboard/summary | All dashboard metrics |
| GET /api/reports/{type} | Export Excel (sales/purchase/pl) |
| GET /api/db/stats | DB file size + record counts |
| GET /api/db/export/sqlite | Download .db backup |
| GET /api/db/export/json | Export all data as JSON |
| POST /api/db/import/sqlite | Restore from .db (auto-backup first) |
| POST /api/db/import/json | Merge products/suppliers from JSON |

---

## Where to Edit

| Change | Location |
|--------|----------|
| Add DB column | `core/database.py` → `migrations` list in `init_db()` |
| New API route | New file in `backend/routers/` + register in `backend/main.py` |
| New frontend page | New folder in `frontend/src/app/` + add to Sidebar sections |
| PDF layout | `core/pdf_generator.py` → `generate_pdf_bill()` |
| Auto-markup % | `backend/routers/purchase.py` (selling = rate × 1.05) |
| Low-stock threshold | `config.ini` → `LowStockThreshold` |
| Company details on PDF | `config.ini` |
| API base URL | `frontend/.env.local` → `NEXT_PUBLIC_API_URL` (default: `http://localhost:8001`) |
