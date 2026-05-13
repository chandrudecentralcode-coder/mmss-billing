export interface Product {
  id: number;
  name: string;
  hsn?: number;
  price: number;
  gst: number;
  stock: number;
}

export interface CartItem {
  name: string;
  hsn?: number;
  qty: number;
  rate: number;
  gst: number;
}

export interface Bill {
  bill_id: number;
  customer_name?: string;
  bill_date: string;
  total_amount: number;
  total_tax: number;
  financial_year?: string;
  fy_bill_number?: number;
}

export interface BillDetail extends Bill {
  items: {
    product_name: string;
    hsn?: number;
    quantity: number;
    rate: number;
    gst: number;
    item_total_amount: number;
  }[];
}

export interface PurchaseCartItem {
  name: string;
  hsn?: number;
  qty: number;
  purchase_rate: number;
  gst: number;
  selling_rate: number;
}

export interface Purchase {
  purchase_id: number;
  supplier_name?: string;
  invoice_no?: string;
  invoice_date: string;
  financial_year?: string;
  fy_purchase_number?: number;
  total_amount: number;
  total_tax: number;
}

export interface Supplier {
  supplier_id: number;
  name: string;
  gstin: string;
  phone: string;
  address: string;
}

export interface DashboardSummary {
  total_sales: number;
  total_purchases: number;
  net_profit: number;
  total_bills: number;
  total_purchase_invoices: number;
  total_gst_collected: number;
  total_gst_paid: number;
  net_gst: number;
  low_stock_count: number;
  low_stock_products: { name: string; stock: number }[];
  recent_sales: Bill[];
  recent_purchases: Purchase[];
}
