import axios from "axios";
import type {
  Product,
  Bill,
  BillDetail,
  Purchase,
  Supplier,
  DashboardSummary,
  CartItem,
  PurchaseCartItem,
} from "./types";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001",
});

// ── Products ──────────────────────────────────────────────────────────────────

export const getProducts = (search?: string) =>
  api.get<Product[]>("/api/products", { params: { search } }).then((r) => r.data);

export const createProduct = (data: Omit<Product, "id">) =>
  api.post("/api/products", data).then((r) => r.data);

export const updateProduct = (
  name: string,
  data: { new_name: string; hsn?: number; price: number; gst: number; stock: number }
) => api.put(`/api/products/${encodeURIComponent(name)}`, data).then((r) => r.data);

export const deleteProduct = (name: string) =>
  api.delete(`/api/products/${encodeURIComponent(name)}`).then((r) => r.data);

// ── Billing ───────────────────────────────────────────────────────────────────

export const getBills = (params?: { fy?: string; date_from?: string; date_to?: string }) =>
  api.get<Bill[]>("/api/bills", { params }).then((r) => r.data);

export const createBill = (data: {
  customer_name: string;
  bill_date?: string;
  items: CartItem[];
}) => api.post<{ bill_id: number; fy_bill_number?: number; pdf_path?: string }>("/api/bills", data).then((r) => r.data);

export const getBillDetail = (id: number) =>
  api.get<BillDetail>(`/api/bills/${id}`).then((r) => r.data);

export const getBillPdfUrl = (id: number) =>
  `${api.defaults.baseURL}/api/bills/${id}/pdf`;

// ── Purchase ──────────────────────────────────────────────────────────────────

export const getPurchases = (params?: { fy?: string; date_from?: string; date_to?: string }) =>
  api.get<Purchase[]>("/api/purchases", { params }).then((r) => r.data);

export const createPurchase = (data: {
  supplier_name: string;
  invoice_no: string;
  invoice_date: string;
  items: PurchaseCartItem[];
}) => api.post("/api/purchases", data).then((r) => r.data);

export const getPurchaseDetail = (id: number) =>
  api.get(`/api/purchases/${id}`).then((r) => r.data);

// ── Suppliers ─────────────────────────────────────────────────────────────────

export const getSuppliers = () =>
  api.get<Supplier[]>("/api/suppliers").then((r) => r.data);

export const createSupplier = (data: Omit<Supplier, "supplier_id">) =>
  api.post("/api/suppliers", data).then((r) => r.data);

export const updateSupplier = (id: number, data: Omit<Supplier, "supplier_id">) =>
  api.put(`/api/suppliers/${id}`, data).then((r) => r.data);

export const deleteSupplier = (id: number) =>
  api.delete(`/api/suppliers/${id}`).then((r) => r.data);

// ── Dashboard ─────────────────────────────────────────────────────────────────

export const getDashboard = (params?: { fy?: string; date_from?: string; date_to?: string }) =>
  api.get<DashboardSummary>("/api/dashboard/summary", { params }).then((r) => r.data);

// ── Financial Years ───────────────────────────────────────────────────────────

export const getFinancialYears = () =>
  api.get<string[]>("/api/financial-years").then((r) => r.data);

// ── Reports ───────────────────────────────────────────────────────────────────

export const getReportUrl = (
  type: "sales" | "purchase" | "pl",
  params?: { fy?: string; date_from?: string; date_to?: string }
) => {
  const base = `${api.defaults.baseURL}/api/reports/${type}`;
  const q = new URLSearchParams();
  if (params?.fy) q.set("fy", params.fy);
  if (params?.date_from) q.set("date_from", params.date_from);
  if (params?.date_to) q.set("date_to", params.date_to);
  return q.toString() ? `${base}?${q}` : base;
};

export const previewReport = (
  type: "sales" | "purchase" | "pl",
  params?: { fy?: string; date_from?: string; date_to?: string }
) => api.get(`/api/reports/${type}/preview`, { params }).then((r) => r.data);

// ── Database Operations ───────────────────────────────────────────────────────

export const getDbStats = () =>
  api.get<{
    file_size_bytes: number;
    file_size_kb: number;
    last_modified: string;
    records: Record<string, number>;
  }>("/api/db/stats").then((r) => r.data);

export const getDbExportSqliteUrl = () => `${api.defaults.baseURL}/api/db/export/sqlite`;
export const getDbExportJsonUrl = () => `${api.defaults.baseURL}/api/db/export/json`;

export const importDbSqlite = (file: File) => {
  const form = new FormData();
  form.append("file", file);
  return api.post<{ success: boolean; message: string; backup_file: string; stats: unknown }>(
    "/api/db/import/sqlite", form,
    { headers: { "Content-Type": "multipart/form-data" } }
  ).then((r) => r.data);
};

export const importDbJson = (file: File) => {
  const form = new FormData();
  form.append("file", file);
  return api.post<{ success: boolean; message: string; inserted: Record<string, number> }>(
    "/api/db/import/json", form,
    { headers: { "Content-Type": "multipart/form-data" } }
  ).then((r) => r.data);
};
