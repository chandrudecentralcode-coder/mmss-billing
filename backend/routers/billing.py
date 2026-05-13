import sys, os
_PROJ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, _PROJ)
sys.path.insert(0, os.path.join(_PROJ, 'core'))

import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse
import database
import pdf_generator
from schemas import BillCreate, Bill, BillDetail, BillResponse

router = APIRouter(prefix="/api/bills", tags=["Billing"])


@router.get("/", response_model=List[Bill])
def list_bills(
    fy: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    return database.get_bill_history(date_from=date_from, date_to=date_to, financial_year=fy)


@router.post("/", response_model=BillResponse)
def create_bill(data: BillCreate):
    bill_date = data.bill_date or datetime.datetime.now().strftime("%d-%m-%Y %H:%M:%S")
    cart = [(i.name, i.hsn, i.qty, i.rate, i.gst) for i in data.items]
    subtotal = sum(i.qty * i.rate for i in data.items)
    total_tax = sum(i.qty * i.rate * i.gst / 100 for i in data.items)

    bill_id, fy_num = database.save_bill_to_db(
        data.customer_name, subtotal, total_tax, cart, bill_date
    )
    if not bill_id:
        raise HTTPException(status_code=500, detail="Failed to save bill to database.")

    for item in data.items:
        prod = database.get_product_by_name(item.name)
        if prod:
            database.update_product_stock(item.name, max(0, prod["stock"] - item.qty))

    pdf_path = pdf_generator.generate_pdf_bill(
        bill_id, data.customer_name, cart, subtotal, total_tax,
        bill_date_str=bill_date, fy_bill_number=fy_num,
    )

    return BillResponse(bill_id=bill_id, fy_bill_number=fy_num, pdf_path=pdf_path)


@router.get("/{bill_id}", response_model=BillDetail)
def get_bill(bill_id: int):
    info, items = database.get_bill_details(bill_id)
    if not info:
        raise HTTPException(status_code=404, detail="Bill not found.")
    return {**info, "items": items}


@router.get("/{bill_id}/pdf")
def download_bill_pdf(bill_id: int):
    info, items = database.get_bill_details(bill_id)
    if not info:
        raise HTTPException(status_code=404, detail="Bill not found.")

    cart = [(i["product_name"], i["hsn"], i["quantity"], i["rate"], i["gst"]) for i in items]
    pdf_path = pdf_generator.generate_pdf_bill(
        bill_id, info["customer_name"], cart,
        info["total_amount"], info["total_tax"],
        bill_date_str=info["bill_date"], fy_bill_number=info.get("fy_bill_number"),
    )
    if not pdf_path or not os.path.exists(pdf_path):
        raise HTTPException(status_code=500, detail="Failed to generate PDF.")

    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename=os.path.basename(pdf_path),
    )
