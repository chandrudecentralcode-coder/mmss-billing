import sys, os
_PROJ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, _PROJ)
sys.path.insert(0, os.path.join(_PROJ, 'core'))

import io
import datetime
from collections import defaultdict
from typing import Optional, List
from fastapi import APIRouter, Query
from fastapi.responses import StreamingResponse
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
import database

router = APIRouter(prefix="/api/reports", tags=["Reports"])


def _apply_header_style(ws, row=1):
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill("solid", fgColor="1B5E20")
    for cell in ws[row]:
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center")


# ── Sales report ──────────────────────────────────────────────────────────────

@router.get("/sales")
def export_sales(
    fy: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    rows = database.get_sales_report_data(date_from=date_from, date_to=date_to, financial_year=fy)
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Sales Report"
    headers = ["Bill No", "Financial Year", "Date", "Customer", "Subtotal (₹)", "GST (₹)", "Total (₹)"]
    ws.append(headers)
    _apply_header_style(ws)
    for r in rows:
        ws.append([r["bill_no"], r["financial_year"], r["date"], r["customer"],
                   r["subtotal"], r["gst"], r["total"]])
    ws.append([])
    ws.append(["", "", "", "TOTAL",
               sum(r["subtotal"] for r in rows),
               sum(r["gst"] for r in rows),
               sum(r["total"] for r in rows)])

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = f"Sales_Report_{datetime.datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/sales/preview")
def preview_sales(
    fy: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    return database.get_sales_report_data(date_from=date_from, date_to=date_to, financial_year=fy)


# ── Purchase report ───────────────────────────────────────────────────────────

@router.get("/purchase")
def export_purchase(
    fy: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    rows = database.get_purchase_report_data(date_from=date_from, date_to=date_to, financial_year=fy)
    wb = openpyxl.Workbook()

    # Sheet 1: Invoice Summary
    ws1 = wb.active
    ws1.title = "Invoice Summary"
    invoices: dict = {}
    for r in rows:
        key = r["purchase_no"]
        if key not in invoices:
            invoices[key] = r
    ws1.append(["Purchase No", "FY", "Date", "Supplier", "Invoice No", "Subtotal (₹)", "GST (₹)", "Total (₹)"])
    _apply_header_style(ws1)
    for r in invoices.values():
        ws1.append([r["purchase_no"], r["financial_year"], r["date"], r["supplier"],
                    r["invoice_no"], r["invoice_subtotal"], r["invoice_gst"], r["invoice_total"]])

    # Sheet 2: Product Details
    ws2 = wb.create_sheet("Product Details")
    ws2.append(["Purchase No", "Date", "Supplier", "Product", "HSN", "Qty",
                "Purchase Rate (₹)", "Selling Rate (₹)", "GST%", "Taxable (₹)", "GST Amt (₹)", "Total (₹)"])
    _apply_header_style(ws2)
    for r in rows:
        ws2.append([r["purchase_no"], r["date"], r["supplier"], r["product_name"],
                    r["hsn"], r["qty"], r["purchase_rate"], r["selling_rate"],
                    r["gst_pct"], r["taxable"], r["gst_amt"], r["item_total"]])

    # Sheet 3: Product Summary
    ws3 = wb.create_sheet("Product Summary")
    prod_map: dict = defaultdict(lambda: {"hsn": "", "total_qty": 0, "total_value": 0.0,
                                           "last_rate": 0.0, "last_selling": 0.0})
    for r in rows:
        pm = prod_map[r["product_name"]]
        pm["hsn"] = r["hsn"]
        pm["total_qty"] += r["qty"]
        pm["total_value"] += r["item_total"]
        pm["last_rate"] = r["purchase_rate"]
        pm["last_selling"] = r["selling_rate"]
    ws3.append(["Product", "HSN", "Total Qty", "Last Purchase Rate (₹)", "Last Selling Rate (₹)", "Total Spend (₹)"])
    _apply_header_style(ws3)
    for name, pm in sorted(prod_map.items()):
        ws3.append([name, pm["hsn"], pm["total_qty"], pm["last_rate"], pm["last_selling"], round(pm["total_value"], 2)])

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = f"Purchase_Report_{datetime.datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/purchase/preview")
def preview_purchase(
    fy: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    return database.get_purchase_report_data(date_from=date_from, date_to=date_to, financial_year=fy)


# ── P&L report ────────────────────────────────────────────────────────────────

@router.get("/pl")
def export_pl(
    fy: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    sales_data = database.get_sales_report_data(date_from=date_from, date_to=date_to, financial_year=fy)
    pur_data = database.get_purchase_report_data(date_from=date_from, date_to=date_to, financial_year=fy)

    monthly: dict = defaultdict(lambda: {"sales": 0.0, "purchases": 0.0,
                                          "gst_collected": 0.0, "gst_paid": 0.0})
    for r in sales_data:
        d = database._parse_date(r["date"])
        key = f"{d.year}-{d.month:02d}" if d else "Unknown"
        monthly[key]["sales"] += r["total"]
        monthly[key]["gst_collected"] += r["gst"]
    for r in pur_data:
        d = database._parse_date(r["date"])
        key = f"{d.year}-{d.month:02d}" if d else "Unknown"
        monthly[key]["purchases"] += r["item_total"]
        monthly[key]["gst_paid"] += r["gst_amt"]

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "P&L Report"
    ws.append(["Month", "Sales (₹)", "Purchases (₹)", "Gross Profit (₹)",
               "GST Collected (₹)", "GST Paid (₹)", "Net GST (₹)"])
    _apply_header_style(ws)

    tot = {"sales": 0.0, "purchases": 0.0, "gst_c": 0.0, "gst_p": 0.0}
    for month in sorted(monthly.keys()):
        m = monthly[month]
        profit = m["sales"] - m["purchases"]
        net_gst = m["gst_collected"] - m["gst_paid"]
        ws.append([month, round(m["sales"], 2), round(m["purchases"], 2), round(profit, 2),
                   round(m["gst_collected"], 2), round(m["gst_paid"], 2), round(net_gst, 2)])
        tot["sales"] += m["sales"]
        tot["purchases"] += m["purchases"]
        tot["gst_c"] += m["gst_collected"]
        tot["gst_p"] += m["gst_paid"]

    ws.append([])
    ws.append(["TOTAL", round(tot["sales"], 2), round(tot["purchases"], 2),
               round(tot["sales"] - tot["purchases"], 2),
               round(tot["gst_c"], 2), round(tot["gst_p"], 2),
               round(tot["gst_c"] - tot["gst_p"], 2)])

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = f"PL_Report_{datetime.datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/pl/preview")
def preview_pl(
    fy: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    sales_data = database.get_sales_report_data(date_from=date_from, date_to=date_to, financial_year=fy)
    pur_data = database.get_purchase_report_data(date_from=date_from, date_to=date_to, financial_year=fy)

    monthly: dict = defaultdict(lambda: {"sales": 0.0, "purchases": 0.0,
                                          "gst_collected": 0.0, "gst_paid": 0.0})
    for r in sales_data:
        d = database._parse_date(r["date"])
        key = f"{d.year}-{d.month:02d}" if d else "Unknown"
        monthly[key]["sales"] += r["total"]
        monthly[key]["gst_collected"] += r["gst"]
    for r in pur_data:
        d = database._parse_date(r["date"])
        key = f"{d.year}-{d.month:02d}" if d else "Unknown"
        monthly[key]["purchases"] += r["item_total"]
        monthly[key]["gst_paid"] += r["gst_amt"]

    result = []
    for month in sorted(monthly.keys()):
        m = monthly[month]
        result.append({
            "month": month,
            "sales": round(m["sales"], 2),
            "purchases": round(m["purchases"], 2),
            "gross_profit": round(m["sales"] - m["purchases"], 2),
            "gst_collected": round(m["gst_collected"], 2),
            "gst_paid": round(m["gst_paid"], 2),
            "net_gst": round(m["gst_collected"] - m["gst_paid"], 2),
        })
    return result
