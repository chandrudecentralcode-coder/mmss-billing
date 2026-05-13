import sys, os
_PROJ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, _PROJ)
sys.path.insert(0, os.path.join(_PROJ, 'core'))

from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
import database
from schemas import PurchaseCreate, Purchase, PurchaseDetail, PurchaseResponse

router = APIRouter(prefix="/api/purchases", tags=["Purchase"])


@router.get("/", response_model=List[Purchase])
def list_purchases(
    fy: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    return database.get_purchase_history(date_from=date_from, date_to=date_to, financial_year=fy)


@router.post("/", response_model=PurchaseResponse)
def create_purchase(data: PurchaseCreate):
    cart = [(i.name, i.hsn, i.qty, i.purchase_rate, i.gst, i.selling_rate) for i in data.items]
    subtotal = sum(i.qty * i.purchase_rate for i in data.items)
    total_tax = sum(i.qty * i.purchase_rate * i.gst / 100 for i in data.items)

    purchase_id, fy_num = database.save_purchase_to_db(
        data.supplier_name, data.invoice_no, data.invoice_date,
        cart, subtotal, total_tax,
    )
    if not purchase_id:
        raise HTTPException(status_code=500, detail="Failed to save purchase.")

    return PurchaseResponse(purchase_id=purchase_id, fy_purchase_number=fy_num)


@router.get("/{purchase_id}", response_model=PurchaseDetail)
def get_purchase(purchase_id: int):
    info, items = database.get_purchase_details(purchase_id)
    if not info:
        raise HTTPException(status_code=404, detail="Purchase not found.")
    return {**info, "items": items}
