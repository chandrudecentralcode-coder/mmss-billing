# MMSS Billing Software

**Store:** MURUGAN SUPER STORE  
**Location:** No. 1/309M, Bazaar Street, MADDUR - 631206, Tiruttani Taluk, Thiruvallur Dist. (Tamil Nadu)  
**GSTIN:** 33CKTPM1351H2Z1 · **Phone:** 90478 78046

---

## Overview

A full-stack web-based billing and inventory management system for a retail store.  
Handles sales billing (PDF), purchase entry, product catalog, supplier management,
Indian financial year–based bill numbering, GST tracking, reports, and database backup/restore.

---

## Tech Stack

| Layer     | Technology                                  |
|-----------|---------------------------------------------|
| Frontend  | Next.js 16 (App Router) · React 19 · TypeScript |
| Styling   | Tailwind CSS v4 · Dark theme                |
| State     | Zustand (cart state) · TanStack Query (server state) |
| Backend   | FastAPI (Python 3) · Uvicorn                |
| Database  | SQLite 3 (via `database.py`)                |
| PDF       | ReportLab (`pdf_generator.py`)              |
| Excel     | openpyxl (reports)                          |

---

## Project Structure

```
mmss_billing_softer/
│
├── backend/                     # FastAPI application
│   ├── main.py                  # App factory, middleware, router registration
│   ├── schemas.py               # Pydantic request/response models
│   ├── requirements.txt         # Python dependencies
│   └── routers/
│       ├── billing.py           # GET/POST /api/bills
│       ├── products.py          # CRUD /api/products
│       ├── purchase.py          # POST /api/purchases
│       ├── suppliers.py         # CRUD /api/suppliers
│       ├── dashboard.py         # GET /api/dashboard/summary
│       ├── reports.py           # GET /api/reports/{type}
│       └── db_ops.py            # DB backup/export/import /api/db/*
│
├── frontend/                    # Next.js application
│   └── src/
│       ├── app/                 # App Router pages (one folder = one route)
│       │   ├── page.tsx         # / — Dashboard
│       │   ├── billing/         # /billing — New Bill
│       │   ├── bills/           # /bills — Bill History
│       │   ├── purchase/        # /purchase — Purchase Entry
│       │   ├── purchases/       # /purchases — Purchase History
│       │   ├── products/        # /products — Product Catalog
│       │   ├── suppliers/       # /suppliers — Supplier Directory
│       │   ├── reports/         # /reports — Financial Reports
│       │   ├── database/        # /database — DB Backup & Restore
│       │   ├── layout.tsx       # Root layout (sidebar + main)
│       │   └── globals.css      # Global dark-theme styles
│       │
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Sidebar.tsx         # Navigation sidebar
│       │   │   ├── SidebarWrapper.tsx  # SSR-bypass wrapper (hydration safety)
│       │   │   ├── MainWrapper.tsx     # SSR-bypass for page content
│       │   │   ├── ClientMain.tsx      # Client-only passthrough
│       │   │   └── Providers.tsx       # QueryClientProvider
│       │   ├── billing/
│       │   │   ├── BillingCart.tsx     # Cart table with +/- qty controls
│       │   │   └── ProductGridPopup.tsx # Multi-select product grid
│       │   └── shared/
│       │       ├── Button.tsx          # Reusable button (primary/blue/amber/gradient…)
│       │       ├── Card.tsx            # Surface card with optional accent border
│       │       ├── Input.tsx           # Input with label + icon support
│       │       ├── StatCard.tsx        # Colored metric card (used in Dashboard)
│       │       ├── DataTable.tsx       # Generic sortable table
│       │       └── PageHeader.tsx      # Page title + subtitle + action slot
│       │
│       └── lib/
│           ├── api.ts           # All Axios API calls (typed)
│           ├── store.ts         # Zustand stores (billing cart, purchase cart)
│           └── types.ts         # Shared TypeScript interfaces
│
├── database.py                  # All SQLite operations (no ORM)
├── pdf_generator.py             # ReportLab PDF bill generator
├── config.ini                   # Company info, low-stock threshold
├── billing_software.db          # SQLite database (auto-created)
├── bills/                       # Generated PDF files
├── sales_reports/               # Legacy monthly Excel sales log
├── logs/                        # backend.log, frontend.log
├── start.sh                     # One-command startup script
└── CLAUDE.md                    # AI assistant guidance
```

---

## How to Run

```bash
cd /home/chandrumurugan/mmss_billing_softer
./start.sh
```

This starts:
- **Backend** at `http://localhost:8001` (FastAPI + Uvicorn)
- **Frontend** at `http://localhost:3001` (Next.js dev server)
- **API Docs** at `http://localhost:8001/docs`

### Manual start (two terminals)

```bash
# Terminal 1 — Backend
cd backend
python3 -m uvicorn main:app --reload --port 8001

# Terminal 2 — Frontend
cd frontend
npm run dev -- --port 3001
```

### Install dependencies

```bash
# Python
pip install -r backend/requirements.txt

# Node
cd frontend && npm install
```

---

## API Routes

| Method | Path                        | Description                        |
|--------|-----------------------------|------------------------------------|
| GET    | /api/products               | List all products                  |
| POST   | /api/products               | Create product                     |
| PUT    | /api/products/{name}        | Update product                     |
| DELETE | /api/products/{name}        | Delete product                     |
| GET    | /api/bills                  | List bills (filter: fy, date)      |
| POST   | /api/bills                  | Create bill + generate PDF         |
| GET    | /api/bills/{id}/pdf         | Download/re-generate PDF           |
| GET    | /api/purchases              | List purchases                     |
| POST   | /api/purchases              | Create purchase + update stock     |
| GET    | /api/suppliers              | List suppliers                     |
| POST   | /api/suppliers              | Create supplier                    |
| PUT    | /api/suppliers/{id}         | Update supplier                    |
| DELETE | /api/suppliers/{id}         | Delete supplier                    |
| GET    | /api/dashboard/summary      | Dashboard metrics                  |
| GET    | /api/financial-years        | List all FY strings in DB          |
| GET    | /api/reports/{type}         | Export Excel (sales/purchase/pl)   |
| GET    | /api/reports/{type}/preview | Preview report as JSON             |
| GET    | /api/db/stats               | DB file size + record counts       |
| GET    | /api/db/export/sqlite       | Download .db backup                |
| GET    | /api/db/export/json         | Export all data as JSON            |
| POST   | /api/db/import/sqlite       | Restore from .db (with auto-backup)|
| POST   | /api/db/import/json         | Merge products/suppliers from JSON |

---

## Key Design Decisions

**Purchase = Product Upsert.** Saving a purchase always updates the products table
(stock +qty, price/hsn/gst updated). There is no separate "Add Product" flow.
The Products page is for manual corrections only.

**Indian Financial Year.** FY runs Apr–Mar. Format: `"2026-27"`.
`fy_bill_number` and `fy_purchase_number` reset to 1 each April 1.

**Date format is DD-MM-YYYY.** All date strings use this format throughout the app.
Never use ISO (YYYY-MM-DD) — the FY logic and PDF rendering depend on DD-MM-YYYY.

**SSR bypass for hydration safety.** The sidebar and all page content are wrapped in
`ssr: false` dynamic imports (`SidebarWrapper`, `MainWrapper`) to prevent the UlaaDark
browser extension from injecting SVG attributes that break Next.js hydration.

**Zustand for cart state.** `useBillingStore` (sales) and `usePurchaseStore` (purchase)
persist cart contents across re-renders without hitting the server.

---

## config.ini

```ini
[Company Info]
Name = MURUGAN SUPER STORE
Address1 = No. 1/309M, Bazaar Street, MADDUR - 631206
Address2 = Tiruttani Taluk, Thiruvallur Dist. (Tamil Nadu)
Phone = 90478 78046
GSTIN = 33CKTPM1351H2Z1
LowStockThreshold = 10
```

`LowStockThreshold` controls the low-stock alert threshold (shown on Dashboard and Products page).

---

## Database Schema

Six tables in `billing_software.db`:

- **products** — id, name (UNIQUE), hsn, price, gst, stock
- **bills** — bill_id, customer_name, bill_date, total_amount, total_tax, financial_year, fy_bill_number
- **bill_items** — item_id, bill_id (FK), product_name, hsn, quantity, rate, gst, item_total_amount
- **purchases** — purchase_id, supplier_name, invoice_no, invoice_date, financial_year, fy_purchase_number, total_amount, total_tax
- **purchase_items** — item_id, purchase_id (FK), product_name, hsn, quantity, rate, gst, item_total_amount, selling_rate
- **suppliers** — supplier_id, name (UNIQUE), gstin, phone, address

New columns are added via the `migrations` list in `database.init_db()` — never drop or rename columns.
# mmss-billing
