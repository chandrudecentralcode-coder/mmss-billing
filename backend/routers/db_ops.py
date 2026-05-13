import os
import sys
import shutil
import sqlite3
import tempfile
import datetime
import json

_PROJ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, _PROJ)
sys.path.insert(0, os.path.join(_PROJ, 'core'))
import database

from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import FileResponse, JSONResponse

router = APIRouter(prefix="/api/db", tags=["database"])

DB_PATH = database.DATABASE_NAME


def _db_stats():
    """Return record counts and file info."""
    stat = os.stat(DB_PATH)
    size_bytes = stat.st_size
    modified = datetime.datetime.fromtimestamp(stat.st_mtime).strftime("%d-%m-%Y %H:%M:%S")

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    def count(table):
        try:
            return cur.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        except Exception:
            return 0

    data = {
        "file_size_bytes": size_bytes,
        "file_size_kb": round(size_bytes / 1024, 1),
        "last_modified": modified,
        "records": {
            "products":  count("products"),
            "bills":     count("bills"),
            "bill_items": count("bill_items"),
            "purchases": count("purchases"),
            "purchase_items": count("purchase_items"),
            "suppliers": count("suppliers"),
        },
    }
    conn.close()
    return data


@router.get("/stats")
def get_db_stats():
    """Return DB file size and record counts."""
    return _db_stats()


@router.get("/export/sqlite")
def export_sqlite():
    """Download the live SQLite database file."""
    if not os.path.exists(DB_PATH):
        raise HTTPException(status_code=404, detail="Database file not found")
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"mmss_backup_{timestamp}.db"
    return FileResponse(
        path=DB_PATH,
        media_type="application/octet-stream",
        filename=filename,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/export/json")
def export_json():
    """Export all tables as a JSON file download."""
    if not os.path.exists(DB_PATH):
        raise HTTPException(status_code=404, detail="Database file not found")

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row

    tables = ["products", "suppliers", "bills", "bill_items", "purchases", "purchase_items"]
    payload: dict = {}
    for t in tables:
        try:
            rows = conn.execute(f"SELECT * FROM {t}").fetchall()
            payload[t] = [dict(r) for r in rows]
        except Exception:
            payload[t] = []
    conn.close()

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    return JSONResponse(
        content={"exported_at": timestamp, "data": payload},
        headers={
            "Content-Disposition": f'attachment; filename="mmss_export_{timestamp}.json"',
            "Content-Type": "application/json",
        },
    )


@router.post("/import/sqlite")
async def import_sqlite(file: UploadFile = File(...)):
    """
    Replace the live database with an uploaded .db file.
    Creates a timestamped backup of the current DB before replacing.
    """
    if not file.filename or not file.filename.endswith(".db"):
        raise HTTPException(status_code=400, detail="Only .db (SQLite) files are accepted")

    # Save upload to temp file
    with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    # Validate it's a real SQLite database
    try:
        test_conn = sqlite3.connect(tmp_path)
        test_conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
        test_conn.close()
    except Exception:
        os.unlink(tmp_path)
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid SQLite database")

    # Backup current DB
    backup_dir = os.path.join(os.path.dirname(DB_PATH), "db_backups")
    os.makedirs(backup_dir, exist_ok=True)
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_path = os.path.join(backup_dir, f"pre_import_{timestamp}.db")
    shutil.copy2(DB_PATH, backup_path)

    # Replace
    shutil.copy2(tmp_path, DB_PATH)
    os.unlink(tmp_path)

    return {
        "success": True,
        "message": "Database imported successfully. Old database backed up.",
        "backup_file": os.path.basename(backup_path),
        "stats": _db_stats(),
    }


@router.post("/import/json")
async def import_json(file: UploadFile = File(...)):
    """
    Restore data from a JSON export (merges products and suppliers; does NOT delete existing records).
    Only products and suppliers tables are updated — bill/purchase history is not overwritten.
    """
    if not file.filename or not file.filename.endswith(".json"):
        raise HTTPException(status_code=400, detail="Only .json files are accepted")

    content = await file.read()
    try:
        payload = json.loads(content)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON file")

    data = payload.get("data", payload)  # support both {data: {...}} and plain dict

    conn = sqlite3.connect(DB_PATH)
    inserted = {"products": 0, "suppliers": 0}

    try:
        # Merge products (INSERT OR IGNORE — won't overwrite existing)
        for p in data.get("products", []):
            try:
                conn.execute(
                    "INSERT OR IGNORE INTO products (name, hsn, price, gst, stock) VALUES (?, ?, ?, ?, ?)",
                    (p.get("name"), p.get("hsn"), p.get("price", 0), p.get("gst", 0), p.get("stock", 0)),
                )
                inserted["products"] += conn.execute("SELECT changes()").fetchone()[0]
            except Exception:
                pass

        # Merge suppliers
        for s in data.get("suppliers", []):
            try:
                conn.execute(
                    "INSERT OR IGNORE INTO suppliers (name, gstin, phone, address) VALUES (?, ?, ?, ?)",
                    (s.get("name"), s.get("gstin", ""), s.get("phone", ""), s.get("address", "")),
                )
                inserted["suppliers"] += conn.execute("SELECT changes()").fetchone()[0]
            except Exception:
                pass

        conn.commit()
    finally:
        conn.close()

    return {
        "success": True,
        "message": "JSON import complete. Existing records were not overwritten.",
        "inserted": inserted,
    }
