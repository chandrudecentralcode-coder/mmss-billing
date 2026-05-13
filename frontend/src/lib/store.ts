import { create } from "zustand";
import type { CartItem, PurchaseCartItem } from "./types";

// ── Billing cart ──────────────────────────────────────────────────────────────

interface BillingStore {
  cart: CartItem[];
  customerName: string;
  billDate: string;
  setCustomerName: (name: string) => void;
  setBillDate: (date: string) => void;
  addToCart: (item: CartItem) => void;
  updateQty: (name: string, qty: number) => void;
  removeFromCart: (name: string) => void;
  clearCart: () => void;
  subtotal: () => number;
  totalGst: () => number;
  grandTotal: () => number;
}

const today = () => {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}-${mm}-${d.getFullYear()}`;
};

export const useBillingStore = create<BillingStore>((set, get) => ({
  cart: [],
  customerName: "",
  billDate: today(),
  setCustomerName: (name) => set({ customerName: name }),
  setBillDate: (date) => set({ billDate: date }),
  addToCart: (item) => {
    const existing = get().cart.find((c) => c.name === item.name);
    if (existing) {
      set({
        cart: get().cart.map((c) =>
          c.name === item.name ? { ...c, qty: c.qty + item.qty } : c
        ),
      });
    } else {
      set({ cart: [...get().cart, item] });
    }
  },
  updateQty: (name, qty) => {
    if (qty <= 0) {
      set({ cart: get().cart.filter((c) => c.name !== name) });
    } else {
      set({ cart: get().cart.map((c) => (c.name === name ? { ...c, qty } : c)) });
    }
  },
  removeFromCart: (name) => set({ cart: get().cart.filter((c) => c.name !== name) }),
  clearCart: () => set({ cart: [], customerName: "", billDate: today() }),
  subtotal: () => get().cart.reduce((s, c) => s + c.qty * c.rate, 0),
  totalGst: () =>
    get().cart.reduce((s, c) => s + c.qty * c.rate * (c.gst / 100), 0),
  grandTotal: () => get().subtotal() + get().totalGst(),
}));

// ── Purchase cart ─────────────────────────────────────────────────────────────

interface PurchaseStore {
  cart: PurchaseCartItem[];
  supplierName: string;
  invoiceNo: string;
  invoiceDate: string;
  setSupplierName: (v: string) => void;
  setInvoiceNo: (v: string) => void;
  setInvoiceDate: (v: string) => void;
  addToCart: (item: PurchaseCartItem) => void;
  removeFromCart: (name: string) => void;
  clearCart: () => void;
  subtotal: () => number;
  totalGst: () => number;
  grandTotal: () => number;
}

export const usePurchaseStore = create<PurchaseStore>((set, get) => ({
  cart: [],
  supplierName: "",
  invoiceNo: "",
  invoiceDate: today(),
  setSupplierName: (v) => set({ supplierName: v }),
  setInvoiceNo: (v) => set({ invoiceNo: v }),
  setInvoiceDate: (v) => set({ invoiceDate: v }),
  addToCart: (item) => {
    const existing = get().cart.find((c) => c.name === item.name);
    if (existing) {
      set({
        cart: get().cart.map((c) =>
          c.name === item.name ? { ...c, qty: c.qty + item.qty } : c
        ),
      });
    } else {
      set({ cart: [...get().cart, item] });
    }
  },
  removeFromCart: (name) => set({ cart: get().cart.filter((c) => c.name !== name) }),
  clearCart: () =>
    set({ cart: [], supplierName: "", invoiceNo: "", invoiceDate: today() }),
  subtotal: () =>
    get().cart.reduce((s, c) => s + c.qty * c.purchase_rate, 0),
  totalGst: () =>
    get().cart.reduce((s, c) => s + c.qty * c.purchase_rate * (c.gst / 100), 0),
  grandTotal: () => get().subtotal() + get().totalGst(),
}));
