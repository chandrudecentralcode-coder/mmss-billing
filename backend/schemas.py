from __future__ import annotations
from typing import List, Optional
from pydantic import BaseModel


# ── Products ──────────────────────────────────────────────────────────────────

class ProductCreate(BaseModel):
    name: str
    hsn: Optional[int] = None
    price: float
    gst: float
    stock: int = 0


class ProductUpdate(BaseModel):
    new_name: str
    hsn: Optional[int] = None
    price: float
    gst: float
    stock: int


class Product(BaseModel):
    id: int
    name: str
    hsn: Optional[int] = None
    price: float
    gst: float
    stock: int


# ── Billing (Sales) ───────────────────────────────────────────────────────────

class CartItem(BaseModel):
    name: str
    hsn: Optional[int] = None
    qty: int
    rate: float
    gst: float


class BillCreate(BaseModel):
    customer_name: str = "Guest Customer"
    bill_date: Optional[str] = None
    items: List[CartItem]


class BillItem(BaseModel):
    product_name: str
    hsn: Optional[int] = None
    quantity: int
    rate: float
    gst: float
    item_total_amount: float


class Bill(BaseModel):
    bill_id: int
    customer_name: Optional[str] = None
    bill_date: str
    total_amount: float
    total_tax: float
    financial_year: Optional[str] = None
    fy_bill_number: Optional[int] = None


class BillDetail(Bill):
    items: List[BillItem] = []


class BillResponse(BaseModel):
    bill_id: int
    fy_bill_number: Optional[int]
    pdf_path: Optional[str]


# ── Purchase ──────────────────────────────────────────────────────────────────

class PurchaseItemIn(BaseModel):
    name: str
    hsn: Optional[int] = None
    qty: int
    purchase_rate: float
    gst: float
    selling_rate: float


class PurchaseCreate(BaseModel):
    supplier_name: str
    invoice_no: str = ""
    invoice_date: str
    items: List[PurchaseItemIn]


class PurchaseItem(BaseModel):
    product_name: str
    hsn: Optional[int] = None
    quantity: int
    rate: float
    gst: float
    item_total_amount: float
    selling_rate: Optional[float] = 0


class Purchase(BaseModel):
    purchase_id: int
    supplier_name: Optional[str] = None
    invoice_no: Optional[str] = None
    invoice_date: str
    financial_year: Optional[str] = None
    fy_purchase_number: Optional[int] = None
    total_amount: float
    total_tax: float


class PurchaseDetail(Purchase):
    items: List[PurchaseItem] = []


class PurchaseResponse(BaseModel):
    purchase_id: int
    fy_purchase_number: Optional[int]


# ── Suppliers ─────────────────────────────────────────────────────────────────

class SupplierCreate(BaseModel):
    name: str
    gstin: str = ""
    phone: str = ""
    address: str = ""


class SupplierUpdate(BaseModel):
    name: str
    gstin: str = ""
    phone: str = ""
    address: str = ""


class Supplier(BaseModel):
    supplier_id: int
    name: str
    gstin: str = ""
    phone: str = ""
    address: str = ""


# ── Dashboard ─────────────────────────────────────────────────────────────────

class LowStockProduct(BaseModel):
    name: str
    stock: int


class DashboardSummary(BaseModel):
    total_sales: float
    total_purchases: float
    net_profit: float
    total_bills: int
    total_purchase_invoices: int
    total_gst_collected: float
    total_gst_paid: float
    net_gst: float
    low_stock_count: int
    low_stock_products: List[dict]
    recent_sales: List[dict]
    recent_purchases: List[dict]
