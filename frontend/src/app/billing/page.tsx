"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, FileText, RefreshCw, CheckCircle2, ShoppingCart, User, CalendarDays, Receipt, Sparkles, Phone, BadgeIndianRupee } from "lucide-react";
import { getProducts, createBill } from "@/lib/api";
import { useBillingStore } from "@/lib/store";
import ProductGridPopup from "@/components/billing/ProductGridPopup";
import BillingCart from "@/components/billing/BillingCart";
import Card from "@/components/shared/Card";
import Button from "@/components/shared/Button";
import Input from "@/components/shared/Input";

export default function BillingPage() {
  const [showPopup, setShowPopup] = useState(false);
  const [lastBill, setLastBill] = useState<{ bill_id: number; fy_bill_number?: number } | null>(null);
  const [phone, setPhone] = useState("");
  const [gstin, setGstin] = useState("");
  const qc = useQueryClient();

  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: () => getProducts() });
  const { cart, customerName, billDate, setCustomerName, setBillDate, clearCart, grandTotal } = useBillingStore();

  const mutation = useMutation({
    mutationFn: createBill,
    onSuccess: (data) => {
      setLastBill(data);
      clearCart();
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const handleGenerate = () => {
    if (!cart.length) return;
    mutation.mutate({ customer_name: customerName || "Guest Customer", bill_date: billDate, items: cart });
  };

  const inStockCount = products.filter((p) => p.stock > 0).length;
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;

  return (
    <div className="h-full flex flex-col gap-5">

      {/* Page header */}
      <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 rounded-2xl px-6 py-5 flex items-center justify-between shadow-xl shadow-emerald-900/40 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute right-0 top-0 w-40 h-full opacity-10">
          <div className="absolute right-8 top-2 w-20 h-20 rounded-full bg-white" />
          <div className="absolute right-2 bottom-2 w-14 h-14 rounded-full bg-white" />
        </div>
        <div className="flex items-center gap-4 relative">
          <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm border border-white/20">
            <Receipt size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
              New Bill
              <Sparkles size={16} className="text-emerald-200" />
            </h1>
            <p className="text-emerald-100 text-xs mt-0.5">Create a sales bill and generate PDF instantly</p>
          </div>
        </div>
        <div className="flex items-center gap-3 relative">
          <div className="text-right">
            <p className="text-white/60 text-xs">{inStockCount} products available</p>
            {outOfStockCount > 0 && <p className="text-amber-200 text-xs">{outOfStockCount} out of stock</p>}
          </div>
          {cart.length > 0 && (
            <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-xl text-sm font-bold border border-white/20">
              <ShoppingCart size={15} />
              {cart.length} item{cart.length > 1 ? "s" : ""} — ₹{grandTotal().toFixed(2)}
            </div>
          )}
          {lastBill && (
            <div className="flex items-center gap-2 bg-white text-emerald-700 px-4 py-2 rounded-xl text-sm font-bold shadow-sm">
              <CheckCircle2 size={16} />
              Bill #{String(lastBill.fy_bill_number ?? lastBill.bill_id).padStart(3, "0")} generated!
            </div>
          )}
        </div>
      </div>

      {/* Customer & Date */}
      <Card accent="green">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
          <Input
            label="Customer Name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Guest Customer"
            icon={<User size={14} />}
          />
          <Input
            label="Phone (optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9999999999"
            icon={<Phone size={14} />}
          />
          <Input
            label="Customer GSTIN"
            value={gstin}
            onChange={(e) => setGstin(e.target.value)}
            placeholder="33XXXXXXXXX"
            icon={<BadgeIndianRupee size={14} />}
          />
          <Input
            label="Bill Date"
            value={billDate}
            onChange={(e) => setBillDate(e.target.value)}
            placeholder="DD-MM-YYYY"
            icon={<CalendarDays size={14} />}
          />
        </div>
        <div className="flex gap-3 items-center mt-4 pt-4 border-t border-slate-700/60">
          <Button variant="gradient" onClick={() => setShowPopup(true)} icon={<Plus size={16} />} size="lg">
            Add Products
          </Button>
          <span className="text-xs text-slate-400 bg-slate-700/50 px-3 py-1.5 rounded-full border border-slate-600/50">
            {inStockCount} products in stock — click to browse all
          </span>
        </div>
      </Card>

      {/* Cart */}
      <Card title="Cart Items" accent="green" className="flex-1 flex flex-col min-h-0"
        action={cart.length > 0 ? (
          <div className="flex items-center gap-2">
            <span className="text-xs bg-emerald-900/50 text-emerald-300 border border-emerald-700 px-2.5 py-1 rounded-full font-bold">
              {cart.length} item{cart.length > 1 ? "s" : ""}
            </span>
            <span className="text-xs bg-slate-700 text-slate-300 px-2.5 py-1 rounded-full font-bold">
              ₹{grandTotal().toFixed(2)}
            </span>
          </div>
        ) : undefined}>
        <BillingCart />
      </Card>

      {/* Actions */}
      {cart.length > 0 && (
        <div className="flex gap-3 justify-end items-center">
          <Button variant="secondary" onClick={clearCart} icon={<RefreshCw size={14} />}>
            Clear Bill
          </Button>
          <Button variant="gradient" size="lg" onClick={handleGenerate} disabled={mutation.isPending}
            icon={<FileText size={16} />}
            className="min-w-[260px] justify-center shadow-lg shadow-emerald-900/40">
            {mutation.isPending ? "Generating PDF…" : `Generate PDF — ₹${grandTotal().toFixed(2)}`}
          </Button>
        </div>
      )}

      {mutation.isError && (
        <p className="text-red-400 text-sm text-right bg-red-900/20 px-4 py-2.5 rounded-xl border border-red-800">
          Failed to generate bill. Please try again.
        </p>
      )}

      {showPopup && (
        <ProductGridPopup products={products} onClose={() => setShowPopup(false)} />
      )}
    </div>
  );
}
