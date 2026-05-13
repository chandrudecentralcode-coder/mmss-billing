import sys
import os

_PROJ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, _PROJ)
sys.path.insert(0, os.path.join(_PROJ, 'core'))

import database
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from routers import products, billing, purchase, suppliers, dashboard, reports, db_ops

app = FastAPI(
    title="MMSS Billing API",
    description="REST API for Murugan Super Store Billing Software",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve generated PDFs as static files
bills_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "bills")
os.makedirs(bills_dir, exist_ok=True)
app.mount("/bills", StaticFiles(directory=bills_dir), name="bills")

# Initialize database on startup
database.init_db()

app.include_router(products.router)
app.include_router(billing.router)
app.include_router(purchase.router)
app.include_router(suppliers.router)
app.include_router(dashboard.router)
app.include_router(reports.router)
app.include_router(db_ops.router)


@app.get("/")
def root():
    return {
        "message": "MMSS Billing API is running",
        "docs": "/docs",
        "version": "2.0.0",
    }


@app.get("/api/financial-years")
def get_financial_years():
    return database.get_all_financial_years()
