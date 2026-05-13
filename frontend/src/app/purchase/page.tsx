"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Save, Trash2, RefreshCw, CheckCircle2, ShoppingCart, Tag, Truck } from "lucide-react";
import { getProducts, getSuppliers, createPurchase } from "@/lib/api";
import { usePurchaseStore } from "@/lib/store";
import Card from "@/components/shared/Card";
import Button from "@/components/shared/Button";
import Input from "@/components/shared/Input";
import type { PurchaseCartItem } from "@/lib/types";

export default function PurchasePage() {
  const qc = useQueryClient();
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: () => getProducts() });
  const { data: suppliers = [] } = useQuery({ queryKey: ["suppliers"], queryFn: () => getSuppliers() });

  const { cart, supplierName, invoiceNo, invoiceDate, setSupplierName, setInvoiceNo,
    setInvoiceDate, addToCart, removeFromCart, clearCart, subtotal, totalGst, grandTotal } = usePurchaseStore();

  const [productSearch, setProductSearch] = useState("");
  const [form, setForm] = useState({ name: "", hsn: "", rate: "", gst: "", qty: "1", selling: "" });
  const [success, setSuccess] = useState("");

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  useEffect(() => {
    if (form.rate) {
      const rate = parseFloat(form.rate) || 0;
      setForm((f) => ({ ...f, selling: (rate * 1.05).toFixed(2) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.rate]);

  const handleAdd = () => {
    if (!form.name || !form.rate) return;
    const item: PurchaseCartItem = {
      name: form.name,
      hsn: form.hsn ? parseInt(form.hsn) : undefined,
      qty: parseInt(form.qty) || 1,
      purchase_rate: parseFloat(form.rate),
      gst: parseFloat(form.gst) || 0,
      selling_rate: parseFloat(form.selling) || parseFloat(form.rate) * 1.05,
    };
    addToCart(item);
    setForm({ name: "", hsn: "", rate: "", gst: "", qty: "1", selling: "" });
    setProductSearch("");
  };

  const mutation = useMutation({
    mutationFn: createPurchase,
    onSuccess: () => {
      setSuccess("Purchase saved successfully!");
      clearCart();
      qc.invalidateQueries({ queryKey: ["products"] });
      setTimeout(() => setSuccess(""), 4000);
    },
  });

  const handleSave = () => {
    if (!supplierName || cart.length === 0) return;
    mutation.mutate({ supplier_name: supplierName, invoice_no: invoiceNo, invoice_date: invoiceDate, items: cart });
  };

  const sellTotal = form.selling && form.qty
    ? (parseFloat(form.selling || "0") * parseInt(form.qty || "1")).toFixed(2)
    : "0.00";

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-600 rounded-2xl px-6 py-5 flex items-center justify-between shadow-xl shadow-blue-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-40 h-full opacity-10 pointer-events-none">
          <div className="absolute right-8 top-2 w-20 h-20 rounded-full bg-white" />
          <div className="absolute right-2 bottom-2 w-14 h-14 rounded-full bg-white" />
        </div>
        <div className="flex items-center gap-4 relative">
          <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm border border-white/20">
            <ShoppingCart size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tight">Purchase Entry</h1>
            <p className="text-blue-100 text-xs mt-0.5">Record stock-in and update inventory</p>
          </div>
        </div>
        <div className="relative flex items-center gap-3">
          {cart.length > 0 && (
            <div className="bg-white/20 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2 flex items-center gap-2">
              <ShoppingCart size={14} className="text-white" />
              <span className="text-white font-bold text-sm">{cart.length} items — ₹{grandTotal().toFixed(2)}</span>
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 bg-white text-emerald-700 px-4 py-2 rounded-xl text-sm font-bold shadow-sm">
              <CheckCircle2 size={16} />
              {success}
            </div>
          )}
        </div>
      </div>

      {/* Invoice header */}
      <Card title="Invoice Details" accent="blue">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Truck size={12} className="text-blue-400" /> Supplier *
            </label>
            <select value={supplierName} onChange={(e) => setSupplierName(e.target.value)}
              className="w-full border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-100 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 hover:border-slate-600 transition-colors">
              <option value="">— Select Supplier —</option>
              {suppliers.map((s) => <option key={s.supplier_id} value={s.name}>{s.name}</option>)}
            </select>
          </div>
          <Input label="Invoice No" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} placeholder="INV-001" accent="blue" />
          <Input label="Invoice Date (DD-MM-YYYY)" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} placeholder="DD-MM-YYYY" accent="blue" />
          {supplierName && (
            <div className="bg-blue-900/20 border border-blue-700/50 rounded-xl px-3 py-2.5 text-center">
              <p className="text-xs text-slate-400">Selected</p>
              <p className="text-blue-300 font-bold text-sm truncate">{supplierName}</p>
            </div>
          )}
        </div>
      </Card>

      {/* Add product row */}
      <Card title="Add Product to Purchase" accent="blue">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="col-span-2 md:col-span-1 lg:col-span-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1.5">Product</label>
            <input type="text" value={form.name} list="prod-list"
              onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setProductSearch(e.target.value); }}
              placeholder="Type to search products..."
              className="w-full border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-100 bg-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 hover:border-slate-600 transition-colors" />
            <datalist id="prod-list">
              {filteredProducts.map((p) => <option key={p.id} value={p.name} />)}
            </datalist>
          </div>
          <Input label="HSN Code" value={form.hsn} onChange={(e) => setForm((f) => ({ ...f, hsn: e.target.value }))} placeholder="1006" accent="blue" />
          <Input label="Purchase Rate ₹" value={form.rate} onChange={(e) => setForm((f) => ({ ...f, rate: e.target.value }))} type="number" placeholder="0.00" accent="blue" />
          <div>
            <label className="text-xs font-bold block mb-1.5">
              <span className="text-slate-300 uppercase tracking-wider">Selling Price ₹ </span>
              <span className="text-blue-400 normal-case font-normal">(auto +5%)</span>
            </label>
            <input type="number" value={form.selling} onChange={(e) => setForm((f) => ({ ...f, selling: e.target.value }))}
              className="w-full border-2 border-blue-700/60 bg-blue-900/20 rounded-xl px-3 py-2.5 text-sm font-bold text-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 hover:border-blue-600 transition-colors" />
          </div>
          <Input label="GST %" value={form.gst} onChange={(e) => setForm((f) => ({ ...f, gst: e.target.value }))} type="number" placeholder="12" accent="blue" />
          <Input label="Quantity" value={form.qty} onChange={(e) => setForm((f) => ({ ...f, qty: e.target.value }))} type="number" placeholder="1" accent="blue" />
        </div>

        {form.selling && form.qty && (
          <div className="mt-3 inline-flex items-center gap-2 bg-blue-900/30 border border-blue-700/60 text-blue-300 px-4 py-2 rounded-xl text-sm font-medium">
            <ShoppingCart size={14} />
            Total Selling Value: <strong className="text-blue-200">₹{sellTotal}</strong>
            <span className="text-blue-500 text-xs">({form.qty} × ₹{form.selling})</span>
          </div>
        )}

        <div className="mt-4">
          <Button variant="blue" onClick={handleAdd} icon={<Plus size={15} />}
            disabled={!form.name || !form.rate}>
            Add to Purchase
          </Button>
        </div>
      </Card>

      {/* Purchase cart */}
      {cart.length > 0 && (
        <Card title="Purchase Items" accent="blue" action={
          <span className="text-xs bg-blue-900/50 text-blue-300 border border-blue-800 px-2.5 py-1 rounded-full font-bold">
            {cart.length} item{cart.length > 1 ? "s" : ""}
          </span>
        } noPad>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-blue-950/80 to-slate-800 text-blue-100">
                  {["#", "Product", "HSN", "Qty", "Pur. Rate", "Sell Price", "GST%", "Amount", ""].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {cart.map((item, i) => (
                  <tr key={item.name} className={`${i % 2 === 0 ? "bg-slate-800/80" : "bg-slate-800/40"} hover:bg-slate-700/60 transition-colors duration-100`}>
                    <td className="px-4 py-3 text-slate-600 text-xs font-bold">{i + 1}</td>
                    <td className="px-4 py-3 font-semibold text-slate-100">{item.name}</td>
                    <td className="px-4 py-3 font-mono text-slate-500 text-xs">{item.hsn || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="bg-slate-700 text-slate-100 font-bold text-xs px-2.5 py-1 rounded-lg">{item.qty}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-300 font-mono text-xs">₹{item.purchase_rate.toFixed(2)}</td>
                    <td className="px-4 py-3 font-bold text-emerald-400">₹{item.selling_rate.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-blue-900/40 text-blue-300 border border-blue-800/50 px-1.5 py-0.5 rounded-full font-bold">{item.gst}%</span>
                    </td>
                    <td className="px-4 py-3 font-black text-blue-400">₹{(item.qty * item.purchase_rate * (1 + item.gst / 100)).toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => removeFromCart(item.name)}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-900/40 hover:text-red-300 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-5 flex justify-between items-end border-t border-slate-700/60 mt-0">
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 text-sm space-y-2 min-w-[220px]">
              <div className="flex justify-between text-slate-300">
                <span className="font-medium">Subtotal</span>
                <span className="font-semibold text-slate-100">₹{subtotal().toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span className="font-medium">GST</span>
                <span className="font-semibold text-amber-400">₹{totalGst().toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-700 pt-2 font-black text-base">
                <span className="text-slate-200">Grand Total</span>
                <span className="text-blue-400">₹{grandTotal().toFixed(2)}</span>
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={clearCart} icon={<RefreshCw size={14} />}>
                Clear
              </Button>
              <Button variant="blue" size="lg" onClick={handleSave}
                disabled={mutation.isPending || !supplierName}
                icon={<Save size={15} />}>
                {mutation.isPending ? "Saving…" : "Save & Update Stock"}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Empty cart hint */}
      {cart.length === 0 && (
        <div className="flex items-center gap-3 bg-blue-900/10 border border-blue-800/30 rounded-2xl px-5 py-4">
          <div className="p-2.5 bg-blue-900/30 rounded-xl"><Tag size={16} className="text-blue-400" /></div>
          <p className="text-slate-400 text-sm">Add products above to build the purchase order</p>
        </div>
      )}
    </div>
  );
}
