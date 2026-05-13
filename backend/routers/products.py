import sys, os
_PROJ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, _PROJ)
sys.path.insert(0, os.path.join(_PROJ, 'core'))

from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
import database
from schemas import Product, ProductCreate, ProductUpdate

router = APIRouter(prefix="/api/products", tags=["Products"])


@router.get("/", response_model=List[Product])
def list_products(search: Optional[str] = Query(None)):
    products = database.get_all_products_detailed()
    if search:
        s = search.lower()
        products = [p for p in products if s in p["name"].lower() or s in str(p.get("hsn", ""))]
    return products


@router.post("/", response_model=dict)
def create_product(data: ProductCreate):
    ok = database.add_product(data.name, data.hsn, data.price, data.gst, data.stock)
    if not ok:
        raise HTTPException(status_code=400, detail=f"Product '{data.name}' already exists.")
    return {"message": "Product added successfully."}


@router.put("/{name}", response_model=dict)
def update_product(name: str, data: ProductUpdate):
    ok = database.update_product(name, data.new_name, data.hsn, data.price, data.gst, data.stock)
    if not ok:
        raise HTTPException(status_code=400, detail="Update failed. Name may already be taken.")
    return {"message": "Product updated successfully."}


@router.delete("/{name}", response_model=dict)
def delete_product(name: str):
    ok = database.delete_product(name)
    if not ok:
        raise HTTPException(status_code=400, detail="Delete failed.")
    return {"message": "Product deleted successfully."}
