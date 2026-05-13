import sqlite3
import logging
import os
import datetime
import pathlib

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

_ROOT = pathlib.Path(__file__).resolve().parent.parent
DATABASE_NAME = str(_ROOT / 'billing_software.db')


def connect_db():
    try:
        conn = sqlite3.connect(DATABASE_NAME)
        conn.row_factory = sqlite3.Row
        return conn
    except sqlite3.Error as e:
        logger.error(f"Database connection error: {e}")
        return None


def get_financial_year(date_str):
    """Returns financial year string like '2026-27' for a given date string."""
    date_part = str(date_str).split(' ')[0]
    for fmt in ['%d-%m-%Y', '%d/%m/%Y']:
        try:
            dt = datetime.datetime.strptime(date_part, fmt)
            if dt.month >= 4:
                return f"{dt.year}-{str(dt.year + 1)[2:]}"
            else:
                return f"{dt.year - 1}-{str(dt.year)[2:]}"
        except ValueError:
            continue
    return "Unknown"


def _parse_date(date_str):
    """Parse DD-MM-YYYY or DD-MM-YYYY HH:MM:SS to a date object."""
    if not date_str:
        return None
    date_part = str(date_str).split(' ')[0]
    for fmt in ['%d-%m-%Y', '%d/%m/%Y']:
        try:
            return datetime.datetime.strptime(date_part, fmt).date()
        except ValueError:
            pass
    return None


def _in_date_range(date_str, date_from, date_to):
    d = _parse_date(date_str)
    if d is None:
        return True  # keep rows with unparseable dates
    if date_from and d < date_from:
        return False
    if date_to and d > date_to:
        return False
    return True


def _migrate_bill_fy_numbers(conn):
    """Populates financial_year and fy_bill_number for existing bills missing them."""
    cursor = conn.cursor()
    cursor.execute("SELECT bill_id, bill_date FROM bills WHERE financial_year IS NULL ORDER BY bill_id")
    rows = cursor.fetchall()
    if not rows:
        return

    cursor.execute("""
        SELECT financial_year, MAX(fy_bill_number)
        FROM bills WHERE fy_bill_number IS NOT NULL
        GROUP BY financial_year
    """)
    fy_counters = {r[0]: r[1] for r in cursor.fetchall()}

    updates = []
    for row in rows:
        fy = get_financial_year(row['bill_date'])
        fy_counters[fy] = fy_counters.get(fy, 0) + 1
        updates.append((fy, fy_counters[fy], row['bill_id']))

    cursor.executemany(
        "UPDATE bills SET financial_year = ?, fy_bill_number = ? WHERE bill_id = ?", updates
    )
    logger.info(f"Migrated {len(updates)} bills with FY numbers.")


def init_db():
    """Initializes all database tables and runs any needed migrations."""
    conn = connect_db()
    if not conn:
        return
    try:
        cursor = conn.cursor()

        cursor.execute('''
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                hsn INTEGER,
                price REAL NOT NULL,
                gst REAL NOT NULL,
                stock INTEGER NOT NULL DEFAULT 0
            )
        ''')
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS bills (
                bill_id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT,
                bill_date TEXT NOT NULL,
                total_amount REAL NOT NULL,
                total_tax REAL NOT NULL,
                financial_year TEXT,
                fy_bill_number INTEGER
            )
        ''')
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS bill_items (
                item_id INTEGER PRIMARY KEY AUTOINCREMENT,
                bill_id INTEGER,
                product_name TEXT NOT NULL,
                hsn INTEGER,
                quantity INTEGER NOT NULL,
                rate REAL NOT NULL,
                gst REAL NOT NULL,
                item_total_amount REAL NOT NULL,
                FOREIGN KEY (bill_id) REFERENCES bills(bill_id)
            )
        ''')
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS suppliers (
                supplier_id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                gstin TEXT DEFAULT '',
                phone TEXT DEFAULT '',
                address TEXT DEFAULT ''
            )
        ''')
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS purchases (
                purchase_id INTEGER PRIMARY KEY AUTOINCREMENT,
                supplier_name TEXT,
                invoice_no TEXT,
                invoice_date TEXT NOT NULL,
                financial_year TEXT,
                fy_purchase_number INTEGER,
                total_amount REAL NOT NULL,
                total_tax REAL NOT NULL
            )
        ''')
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS purchase_items (
                item_id INTEGER PRIMARY KEY AUTOINCREMENT,
                purchase_id INTEGER NOT NULL,
                product_name TEXT NOT NULL,
                hsn INTEGER,
                quantity INTEGER NOT NULL,
                rate REAL NOT NULL,
                gst REAL NOT NULL,
                item_total_amount REAL NOT NULL,
                selling_rate REAL DEFAULT 0,
                FOREIGN KEY (purchase_id) REFERENCES purchases(purchase_id)
            )
        ''')

        # Migrations: add columns where missing
        migrations = [
            ("bills", "financial_year", "TEXT"),
            ("bills", "fy_bill_number", "INTEGER"),
            ("purchase_items", "selling_rate", "REAL DEFAULT 0"),
        ]
        for table, col, coltype in migrations:
            try:
                cursor.execute(f"ALTER TABLE {table} ADD COLUMN {col} {coltype}")
            except sqlite3.OperationalError:
                pass

        conn.commit()
        _migrate_bill_fy_numbers(conn)
        conn.commit()

        logger.info("Database initialized successfully.")
        if not cursor.execute("SELECT 1 FROM products LIMIT 1").fetchone():
            add_sample_products()
    except sqlite3.Error as e:
        logger.error(f"Error initializing database: {e}")
    finally:
        conn.close()


def add_sample_products():
    conn = connect_db()
    if conn:
        try:
            cursor = conn.cursor()
            products_to_add = [
                ("Rice", 1001, 40.0, 12.0, 50),
                ("Oil", 1002, 120.0, 5.0, 30),
                ("Soap", 1003, 25.0, 9.0, 40),
                ("Toothpaste", 1004, 35.0, 18.0, 25),
                ("Sugar", 1005, 50.0, 5.0, 60),
                ("Banana", 1007, 5.0, 0.0, 50),
            ]
            cursor.executemany(
                "INSERT INTO products (name, hsn, price, gst, stock) VALUES (?, ?, ?, ?, ?)",
                products_to_add
            )
            conn.commit()
        except sqlite3.IntegrityError:
            pass
        except sqlite3.Error as e:
            logger.error(f"Error adding sample products: {e}")
        finally:
            conn.close()


# ─────────────────────────────────────────
# Products
# ─────────────────────────────────────────

def get_all_products_detailed():
    conn = connect_db()
    products = []
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT id, name, hsn, price, gst, stock FROM products ORDER BY name")
            products = [dict(r) for r in cursor.fetchall()]
        except sqlite3.Error as e:
            logger.error(f"Error fetching products: {e}")
        finally:
            conn.close()
    return products


def get_all_products():
    conn = connect_db()
    products = {}
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT name, hsn, price, gst, stock FROM products ORDER BY name")
            for row in cursor.fetchall():
                products[row['name']] = {
                    "hsn": row['hsn'], "price": row['price'],
                    "gst": row['gst'], "stock": row['stock'],
                }
        except sqlite3.Error as e:
            logger.error(f"Error fetching products: {e}")
        finally:
            conn.close()
    return products


def get_product_by_name(product_name):
    conn = connect_db()
    product = None
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT id, name, hsn, price, gst, stock FROM products WHERE name = ?",
                (product_name,)
            )
            row = cursor.fetchone()
            if row:
                product = dict(row)
        except sqlite3.Error as e:
            logger.error(f"Error fetching product '{product_name}': {e}")
        finally:
            conn.close()
    return product


def add_product(name, hsn, price, gst, stock):
    conn = connect_db()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO products (name, hsn, price, gst, stock) VALUES (?, ?, ?, ?, ?)",
                (name, hsn, price, gst, stock)
            )
            conn.commit()
            return True
        except sqlite3.IntegrityError:
            return False
        except sqlite3.Error as e:
            logger.error(f"Error adding product {name}: {e}")
            return False
        finally:
            conn.close()
    return False


def update_product(original_name, new_name, hsn, price, gst, stock):
    conn = connect_db()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute(
                "UPDATE products SET name=?, hsn=?, price=?, gst=?, stock=? WHERE name=?",
                (new_name, hsn, price, gst, stock, original_name)
            )
            conn.commit()
            return True
        except sqlite3.IntegrityError:
            return False
        except sqlite3.Error as e:
            logger.error(f"Error updating product {original_name}: {e}")
            return False
        finally:
            conn.close()
    return False


def delete_product(name):
    conn = connect_db()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM products WHERE name = ?", (name,))
            conn.commit()
            return True
        except sqlite3.Error as e:
            logger.error(f"Error deleting product {name}: {e}")
            return False
        finally:
            conn.close()
    return False


def update_product_stock(product_name, new_stock):
    conn = connect_db()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("UPDATE products SET stock=? WHERE name=?", (new_stock, product_name))
            conn.commit()
            return True
        except sqlite3.Error as e:
            logger.error(f"Error updating stock for {product_name}: {e}")
            return False
        finally:
            conn.close()
    return False


# ─────────────────────────────────────────
# Bills (Sales)
# ─────────────────────────────────────────

def save_bill_to_db(customer_name, total_amount, total_tax, cart_items, bill_date_str):
    """Saves a bill. Returns (bill_id, fy_bill_number) or (None, None)."""
    conn = connect_db()
    if conn:
        try:
            cursor = conn.cursor()
            fy = get_financial_year(bill_date_str)
            cursor.execute(
                "SELECT COALESCE(MAX(fy_bill_number), 0) + 1 FROM bills WHERE financial_year = ?",
                (fy,)
            )
            next_fy_num = cursor.fetchone()[0]
            cursor.execute(
                "INSERT INTO bills (customer_name, bill_date, total_amount, total_tax, financial_year, fy_bill_number) VALUES (?, ?, ?, ?, ?, ?)",
                (customer_name, bill_date_str, total_amount, total_tax, fy, next_fy_num)
            )
            bill_id = cursor.lastrowid
            for item in cart_items:
                name, hsn, qty, rate, gst = item
                cursor.execute(
                    "INSERT INTO bill_items (bill_id, product_name, hsn, quantity, rate, gst, item_total_amount) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (bill_id, name, hsn, qty, rate, gst, qty * rate)
                )
            conn.commit()
            logger.info(f"Bill {bill_id} (FY {fy} #{next_fy_num}) saved for {customer_name}.")
            return bill_id, next_fy_num
        except sqlite3.Error as e:
            logger.error(f"Error saving bill: {e}")
            conn.rollback()
            return None, None
        finally:
            conn.close()
    return None, None


def get_last_bill_number():
    conn = connect_db()
    result = 0
    if conn:
        try:
            cursor = conn.cursor()
            fy = get_financial_year(datetime.datetime.now().strftime('%d-%m-%Y'))
            cursor.execute(
                "SELECT COALESCE(MAX(fy_bill_number), 0) FROM bills WHERE financial_year = ?", (fy,)
            )
            result = cursor.fetchone()[0] or 0
        except sqlite3.Error as e:
            logger.error(f"Error fetching last bill number: {e}")
        finally:
            conn.close()
    return result


def get_bill_history(date_from=None, date_to=None, financial_year=None):
    """Fetches bill history with optional date/FY filters."""
    conn = connect_db()
    bills = []
    if conn:
        try:
            cursor = conn.cursor()
            if financial_year and financial_year != "All":
                cursor.execute("""
                    SELECT bill_id, customer_name, bill_date, total_amount, total_tax,
                           financial_year, fy_bill_number
                    FROM bills WHERE financial_year = ? ORDER BY bill_id DESC
                """, (financial_year,))
            else:
                cursor.execute("""
                    SELECT bill_id, customer_name, bill_date, total_amount, total_tax,
                           financial_year, fy_bill_number
                    FROM bills ORDER BY bill_id DESC
                """)
            rows = [dict(r) for r in cursor.fetchall()]

            if date_from or date_to:
                df = _parse_date(date_from) if date_from else None
                dt = _parse_date(date_to) if date_to else None
                rows = [r for r in rows if _in_date_range(r['bill_date'], df, dt)]
            bills = rows
        except sqlite3.Error as e:
            logger.error(f"Error fetching bill history: {e}")
        finally:
            conn.close()
    return bills


def get_bill_details(bill_id):
    conn = connect_db()
    bill_info = None
    items = []
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM bills WHERE bill_id = ?", (bill_id,))
            row = cursor.fetchone()
            if row:
                bill_info = dict(row)
            cursor.execute(
                "SELECT product_name, hsn, quantity, rate, gst, item_total_amount FROM bill_items WHERE bill_id = ?",
                (bill_id,)
            )
            items = [dict(r) for r in cursor.fetchall()]
        except TypeError:
            bill_info = None
        except sqlite3.Error as e:
            logger.error(f"Error fetching bill {bill_id}: {e}")
        finally:
            conn.close()
    return bill_info, items


def get_all_financial_years():
    """Returns sorted list of all financial years present in both bills and purchases."""
    conn = connect_db()
    years = set()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT DISTINCT financial_year FROM bills WHERE financial_year IS NOT NULL")
            for r in cursor.fetchall():
                years.add(r[0])
            cursor.execute("SELECT DISTINCT financial_year FROM purchases WHERE financial_year IS NOT NULL")
            for r in cursor.fetchall():
                years.add(r[0])
        except sqlite3.Error as e:
            logger.error(f"Error fetching financial years: {e}")
        finally:
            conn.close()
    return sorted(years)


# ─────────────────────────────────────────
# Suppliers
# ─────────────────────────────────────────

def get_all_suppliers():
    conn = connect_db()
    suppliers = []
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT supplier_id, name, gstin, phone, address FROM suppliers ORDER BY name"
            )
            suppliers = [dict(r) for r in cursor.fetchall()]
        except sqlite3.Error as e:
            logger.error(f"Error fetching suppliers: {e}")
        finally:
            conn.close()
    return suppliers


def add_supplier(name, gstin, phone, address):
    conn = connect_db()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO suppliers (name, gstin, phone, address) VALUES (?, ?, ?, ?)",
                (name, gstin, phone, address)
            )
            conn.commit()
            return True
        except sqlite3.IntegrityError:
            return False
        except sqlite3.Error as e:
            logger.error(f"Error adding supplier {name}: {e}")
            return False
        finally:
            conn.close()
    return False


def update_supplier(supplier_id, name, gstin, phone, address):
    conn = connect_db()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute(
                "UPDATE suppliers SET name=?, gstin=?, phone=?, address=? WHERE supplier_id=?",
                (name, gstin, phone, address, supplier_id)
            )
            conn.commit()
            return True
        except sqlite3.IntegrityError:
            return False
        except sqlite3.Error as e:
            logger.error(f"Error updating supplier {supplier_id}: {e}")
            return False
        finally:
            conn.close()
    return False


def delete_supplier(supplier_id):
    conn = connect_db()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM suppliers WHERE supplier_id = ?", (supplier_id,))
            conn.commit()
            return True
        except sqlite3.Error as e:
            logger.error(f"Error deleting supplier {supplier_id}: {e}")
            return False
        finally:
            conn.close()
    return False


# ─────────────────────────────────────────
# Purchases
# ─────────────────────────────────────────

def save_purchase_to_db(supplier_name, invoice_no, invoice_date, cart_items, total_amount, total_tax):
    """Saves purchase invoice + items and auto-increases product stock.
    Returns (purchase_id, fy_purchase_number) or (None, None)."""
    conn = connect_db()
    if conn:
        try:
            cursor = conn.cursor()
            fy = get_financial_year(invoice_date)
            cursor.execute(
                "SELECT COALESCE(MAX(fy_purchase_number), 0) + 1 FROM purchases WHERE financial_year = ?",
                (fy,)
            )
            next_fy_num = cursor.fetchone()[0]
            cursor.execute(
                "INSERT INTO purchases (supplier_name, invoice_no, invoice_date, financial_year, fy_purchase_number, total_amount, total_tax) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (supplier_name, invoice_no, invoice_date, fy, next_fy_num, total_amount, total_tax)
            )
            purchase_id = cursor.lastrowid
            for item in cart_items:
                name, hsn, qty, rate, gst, selling_rate = item
                cursor.execute(
                    "INSERT INTO purchase_items (purchase_id, product_name, hsn, quantity, rate, gst, item_total_amount, selling_rate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    (purchase_id, name, hsn, qty, rate, gst, qty * rate, selling_rate)
                )
                # Upsert product: create if new, update stock + selling price if existing
                existing = cursor.execute(
                    "SELECT id FROM products WHERE name = ?", (name,)
                ).fetchone()
                if existing:
                    cursor.execute(
                        "UPDATE products SET stock = stock + ?, hsn = ?, price = ?, gst = ? WHERE name = ?",
                        (qty, hsn, selling_rate, gst, name)
                    )
                else:
                    cursor.execute(
                        "INSERT INTO products (name, hsn, price, gst, stock) VALUES (?, ?, ?, ?, ?)",
                        (name, hsn, selling_rate, gst, qty)
                    )
            conn.commit()
            logger.info(f"Purchase {purchase_id} (FY {fy} #{next_fy_num}) saved from {supplier_name}.")
            return purchase_id, next_fy_num
        except sqlite3.Error as e:
            logger.error(f"Error saving purchase: {e}")
            conn.rollback()
            return None, None
        finally:
            conn.close()
    return None, None


def get_purchase_history(date_from=None, date_to=None, financial_year=None):
    conn = connect_db()
    purchases = []
    if conn:
        try:
            cursor = conn.cursor()
            if financial_year and financial_year != "All":
                cursor.execute("""
                    SELECT purchase_id, supplier_name, invoice_no, invoice_date,
                           financial_year, fy_purchase_number, total_amount, total_tax
                    FROM purchases WHERE financial_year = ? ORDER BY purchase_id DESC
                """, (financial_year,))
            else:
                cursor.execute("""
                    SELECT purchase_id, supplier_name, invoice_no, invoice_date,
                           financial_year, fy_purchase_number, total_amount, total_tax
                    FROM purchases ORDER BY purchase_id DESC
                """)
            rows = [dict(r) for r in cursor.fetchall()]

            if date_from or date_to:
                df = _parse_date(date_from) if date_from else None
                dt = _parse_date(date_to) if date_to else None
                rows = [r for r in rows if _in_date_range(r['invoice_date'], df, dt)]
            purchases = rows
        except sqlite3.Error as e:
            logger.error(f"Error fetching purchase history: {e}")
        finally:
            conn.close()
    return purchases


def get_purchase_details(purchase_id):
    conn = connect_db()
    purchase_info = None
    items = []
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM purchases WHERE purchase_id = ?", (purchase_id,))
            row = cursor.fetchone()
            if row:
                purchase_info = dict(row)
            cursor.execute(
                "SELECT product_name, hsn, quantity, rate, gst, item_total_amount FROM purchase_items WHERE purchase_id = ?",
                (purchase_id,)
            )
            items = [dict(r) for r in cursor.fetchall()]
        except sqlite3.Error as e:
            logger.error(f"Error fetching purchase {purchase_id}: {e}")
        finally:
            conn.close()
    return purchase_info, items


# ─────────────────────────────────────────
# Dashboard
# ─────────────────────────────────────────

def get_dashboard_data(date_from=None, date_to=None, financial_year=None):
    """Returns summary data for the dashboard."""
    bills = get_bill_history(date_from=date_from, date_to=date_to, financial_year=financial_year)
    purchases = get_purchase_history(date_from=date_from, date_to=date_to, financial_year=financial_year)

    total_sales = sum(b['total_amount'] + b['total_tax'] for b in bills)
    total_purchases = sum(p['total_amount'] + p['total_tax'] for p in purchases)
    total_gst_collected = sum(b['total_tax'] for b in bills)
    total_gst_paid = sum(p['total_tax'] for p in purchases)

    conn = connect_db()
    low_stock_count = 0
    low_stock_products = []
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT name, stock FROM products WHERE stock <= 10 ORDER BY stock")
            rows = cursor.fetchall()
            low_stock_count = len(rows)
            low_stock_products = [dict(r) for r in rows]
        except sqlite3.Error:
            pass
        finally:
            conn.close()

    return {
        'total_sales': total_sales,
        'total_purchases': total_purchases,
        'net_profit': total_sales - total_purchases,
        'total_bills': len(bills),
        'total_purchase_invoices': len(purchases),
        'total_gst_collected': total_gst_collected,
        'total_gst_paid': total_gst_paid,
        'net_gst': total_gst_collected - total_gst_paid,
        'low_stock_count': low_stock_count,
        'low_stock_products': low_stock_products,
        'recent_sales': bills[:10],
        'recent_purchases': purchases[:10],
    }


# ─────────────────────────────────────────
# Reports data
# ─────────────────────────────────────────

def get_sales_report_data(date_from=None, date_to=None, financial_year=None):
    """Returns detailed sales data for Excel export."""
    bills = get_bill_history(date_from=date_from, date_to=date_to, financial_year=financial_year)
    rows = []
    for b in bills:
        fy_num = b.get('fy_bill_number')
        rows.append({
            'bill_no': f"{fy_num:03d}" if fy_num else str(b['bill_id']),
            'financial_year': b.get('financial_year', ''),
            'date': b['bill_date'],
            'customer': b.get('customer_name', ''),
            'subtotal': b['total_amount'],
            'gst': b['total_tax'],
            'total': b['total_amount'] + b['total_tax'],
        })
    return rows


def get_purchase_report_data(date_from=None, date_to=None, financial_year=None):
    """Returns item-level purchase data (one row per product line) for Excel export."""
    purchases = get_purchase_history(date_from=date_from, date_to=date_to, financial_year=financial_year)
    if not purchases:
        return []
    conn = connect_db()
    rows = []
    if conn:
        try:
            cursor = conn.cursor()
            for p in purchases:
                fy_num = p.get('fy_purchase_number')
                pur_no = f"{fy_num:03d}" if fy_num else str(p['purchase_id'])
                cursor.execute(
                    "SELECT product_name, hsn, quantity, rate, gst, item_total_amount, selling_rate "
                    "FROM purchase_items WHERE purchase_id = ? ORDER BY item_id",
                    (p['purchase_id'],)
                )
                items = cursor.fetchall()
                for it in items:
                    taxable = it['quantity'] * it['rate']
                    gst_amt = round(taxable * it['gst'] / 100, 2)
                    rows.append({
                        'purchase_no':    pur_no,
                        'financial_year': p.get('financial_year', ''),
                        'date':           p['invoice_date'],
                        'supplier':       p.get('supplier_name', ''),
                        'invoice_no':     p.get('invoice_no', ''),
                        'product_name':   it['product_name'],
                        'hsn':            it['hsn'] or '',
                        'qty':            it['quantity'],
                        'purchase_rate':  it['rate'],
                        'selling_rate':   it['selling_rate'] or 0,
                        'gst_pct':        it['gst'],
                        'taxable':        round(taxable, 2),
                        'gst_amt':        gst_amt,
                        'item_total':     round(taxable + gst_amt, 2),
                        'invoice_subtotal': p['total_amount'],
                        'invoice_gst':    p['total_tax'],
                        'invoice_total':  round(p['total_amount'] + p['total_tax'], 2),
                    })
        except sqlite3.Error as e:
            logger.error(f"Error building purchase report: {e}")
        finally:
            conn.close()
    return rows
