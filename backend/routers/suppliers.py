import sys, os
_PROJ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, _PROJ)
sys.path.insert(0, os.path.join(_PROJ, 'core'))

from typing import List
from fastapi import APIRouter, HTTPException
import database
from schemas import Supplier, SupplierCreate, SupplierUpdate

router = APIRouter(prefix="/api/suppliers", tags=["Suppliers"])


@router.get("/", response_model=List[Supplier])
def list_suppliers():
    return database.get_all_suppliers()


@router.post("/", response_model=dict)
def create_supplier(data: SupplierCreate):
    ok = database.add_supplier(data.name, data.gstin, data.phone, data.address)
    if not ok:
        raise HTTPException(status_code=400, detail=f"Supplier '{data.name}' already exists.")
    return {"message": "Supplier added successfully."}


@router.put("/{supplier_id}", response_model=dict)
def update_supplier(supplier_id: int, data: SupplierUpdate):
    ok = database.update_supplier(supplier_id, data.name, data.gstin, data.phone, data.address)
    if not ok:
        raise HTTPException(status_code=400, detail="Update failed. Name may already be taken.")
    return {"message": "Supplier updated successfully."}


@router.delete("/{supplier_id}", response_model=dict)
def delete_supplier(supplier_id: int):
    ok = database.delete_supplier(supplier_id)
    if not ok:
        raise HTTPException(status_code=400, detail="Delete failed.")
    return {"message": "Supplier deleted successfully."}
