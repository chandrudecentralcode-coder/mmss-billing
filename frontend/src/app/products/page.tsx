"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, X, Check, Search, Package, ArrowUpDown } from "lucide-react";
import { getProducts, createProduct, updateProduct, deleteProduct } from "@/lib/api";
import Card from "@/components/shared/Card";
import Button from "@/components/shared/Button";
import Input from "@/components/shared/Input";
import type { Product } from "@/lib/types";

const EMPTY = { name: "", hsn: "", price: "", gst: "", stock: "" };
type SortKey = "name" | "price" | "stock" | "gst";
type StockFilter = "all" | "in" | "low" | "out";

function StockBar({ stock }: { stock: number }) {
  if (stock <= 0) return <div className="w-16 h-1.5 rounded-full bg-slate-700"><div className="h-full w-0 rounded-full bg-red-500" /></div>;
  const pct = Math.min(stock / 50, 1) * 100;
  const color = stock <= 10 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div className="w-16 h-1.5 rounded-full bg-slate-700">
      <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
    </div>
  );
}

const gstColors: Record<number, string> = {
  0:  "bg-slate-700/50 text-slate-300 border-slate-600",
  5:  "bg-emerald-900/50 text-emerald-300 border-emerald-800",
  12: "bg-blue-900/50 text-blue-300 border-blue-800",
  18: "bg-amber-900/50 text-amber-300 border-amber-800",
  28: "bg-red-900/50 text-red-300 border-red-800",
};

export default function ProductsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");

  const { data: products = [], isLoading } = useQuery({ queryKey: ["products"], queryFn: () => getProducts() });

  const counts = useMemo(() => ({
    all: products.length,
    in:  products.filter((p) => p.stock > 10).length,
    low: products.filter((p) => p.stock > 0 && p.stock <= 10).length,
    out: products.filter((p) => p.stock <= 0).length,
  }), [products]);

  const filtered = useMemo(() => {
    let list = products.filter(
      (p) => p.name.toLowerCase().includes(search.toLowerCase()) || String(p.hsn ?? "").includes(search)
    );
    if (stockFilter === "in")  list = list.filter((p) => p.stock > 10);
    if (stockFilter === "low") list = list.filter((p) => p.stock > 0 && p.stock <= 10);
    if (stockFilter === "out") list = list.filter((p) => p.stock <= 0);
    list = [...list].sort((a, b) => {
      const v = sortKey === "name"
        ? a.name.localeCompare(b.name)
        : (a[sortKey] as number) - (b[sortKey] as number);
      return sortAsc ? v : -v;
    });
    return list;
  }, [products, search, stockFilter, sortKey, sortAsc]);

  const addMut = useMutation({ mutationFn: createProduct,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["products"] }); setForm(EMPTY); } });
  const editMut = useMutation({
    mutationFn: ({ name, data }: { name: string; data: Parameters<typeof updateProduct>[1] }) =>
      updateProduct(name, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["products"] }); setEditing(null); setForm(EMPTY); },
  });
  const delMut = useMutation({ mutationFn: deleteProduct,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }) });

  const startEdit = (p: Product) => {
    setEditing(p.name);
    setForm({ name: p.name, hsn: String(p.hsn ?? ""), price: String(p.price), gst: String(p.gst), stock: String(p.stock) });
  };

  const handleSubmit = () => {
    const payload = { hsn: form.hsn ? parseInt(form.hsn) : undefined, price: parseFloat(form.price), gst: parseFloat(form.gst), stock: parseInt(form.stock) || 0 };
    if (editing) editMut.mutate({ name: editing, data: { new_name: form.name, ...payload } });
    else addMut.mutate({ name: form.name, ...payload });
  };

  const f = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((v) => ({ ...v, [k]: e.target.value }));

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  const SortBtn = ({ k, label }: { k: SortKey; label: string }) => (
    <button onClick={() => toggleSort(k)}
      className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg transition-colors ${sortKey === k ? "bg-emerald-900/50 text-emerald-300" : "text-slate-400 hover:text-slate-200 hover:bg-slate-700"}`}>
      {label}
      <ArrowUpDown size={10} className={sortKey === k ? "text-emerald-400" : "text-slate-500"} />
      {sortKey === k && <span className="text-[9px]">{sortAsc ? "↑" : "↓"}</span>}
    </button>
  );

  const stockBadge = (stock: number) => {
    if (stock <= 0) return <span className="text-xs bg-red-900/50 text-red-300 border border-red-800 px-2 py-0.5 rounded-full font-bold">Out</span>;
    if (stock <= 10) return <span className="text-xs bg-amber-900/50 text-amber-300 border border-amber-800 px-2 py-0.5 rounded-full font-bold">{stock} ⚠</span>;
    return <span className="text-xs bg-emerald-900/50 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full font-semibold">{stock}</span>;
  };

  const filterTabs: { key: StockFilter; label: string; color: string }[] = [
    { key: "all", label: `All (${counts.all})`,       color: "bg-slate-700 text-slate-100" },
    { key: "in",  label: `In Stock (${counts.in})`,   color: "bg-emerald-900/70 text-emerald-300 border border-emerald-700" },
    { key: "low", label: `Low (${counts.low})`,       color: "bg-amber-900/70 text-amber-300 border border-amber-700" },
    { key: "out", label: `Out (${counts.out})`,       color: "bg-red-900/70 text-red-300 border border-red-700" },
  ];

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <div className="bg-gradient-to-r from-violet-700 via-purple-600 to-fuchsia-600 rounded-2xl px-6 py-5 flex items-center justify-between shadow-xl shadow-purple-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-40 h-full opacity-10 pointer-events-none">
          <div className="absolute right-8 top-2 w-20 h-20 rounded-full bg-white" />
          <div className="absolute right-2 bottom-2 w-14 h-14 rounded-full bg-white" />
        </div>
        <div className="flex items-center gap-4 relative">
          <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm border border-white/20">
            <Package size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tight">Products</h1>
            <p className="text-purple-100 text-xs mt-0.5">Manage catalog, prices, and inventory</p>
          </div>
        </div>
        <div className="relative flex items-center gap-2">
          <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2 text-center">
            <p className="text-white/60 text-xs">Total</p>
            <p className="text-white font-black text-lg leading-tight">{counts.all}</p>
          </div>
          {counts.low > 0 && (
            <div className="bg-amber-500/30 backdrop-blur-sm border border-amber-400/30 rounded-xl px-3 py-2 text-center">
              <p className="text-amber-100/70 text-xs">Low</p>
              <p className="text-amber-200 font-black text-lg leading-tight">{counts.low}</p>
            </div>
          )}
          {counts.out > 0 && (
            <div className="bg-red-500/30 backdrop-blur-sm border border-red-400/30 rounded-xl px-3 py-2 text-center">
              <p className="text-red-100/70 text-xs">Out</p>
              <p className="text-red-200 font-black text-lg leading-tight">{counts.out}</p>
            </div>
          )}
        </div>
      </div>

      {/* Form */}
      <Card title={editing ? "Edit Product" : "Add New Product"} accent={editing ? "blue" : "green"}
        action={editing ? (
          <Button variant="ghost" size="sm" onClick={() => { setEditing(null); setForm(EMPTY); }} icon={<X size={14} />}>
            Cancel
          </Button>
        ) : undefined}>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Input label="Product Name *" value={form.name} onChange={f("name")} placeholder="e.g. Rice 1kg" />
          <Input label="HSN Code" value={form.hsn} onChange={f("hsn")} placeholder="1006" type="number" />
          <Input label="Selling Price ₹ *" value={form.price} onChange={f("price")} placeholder="0.00" type="number" />
          <Input label="GST %" value={form.gst} onChange={f("gst")} placeholder="5 / 12 / 18" type="number" />
          <Input label="Stock" value={form.stock} onChange={f("stock")} placeholder="0" type="number" />
        </div>
        <div className="flex gap-2 mt-4">
          <Button onClick={handleSubmit} variant={editing ? "blue" : "gradient"}
            icon={editing ? <Check size={14} /> : <Plus size={14} />}
            disabled={addMut.isPending || editMut.isPending || !form.name || !form.price}>
            {editing ? "Update Product" : "Add Product"}
          </Button>
        </div>
      </Card>

      {/* Table */}
      <Card title="Product Catalog" accent="green" noPad>
        {/* Toolbar */}
        <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-700/80 flex-wrap">
          {/* Stock filter tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {filterTabs.map(({ key, label, color }) => (
              <button key={key} onClick={() => setStockFilter(key)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all duration-150 ${
                  stockFilter === key ? color + " scale-105 shadow-sm" : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                }`}>
                {label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            {/* Sort controls */}
            <div className="flex items-center gap-1 border border-slate-700 rounded-xl px-2 py-1">
              <span className="text-[10px] text-slate-500 font-semibold mr-1 uppercase">Sort:</span>
              <SortBtn k="name" label="Name" />
              <SortBtn k="price" label="Price" />
              <SortBtn k="stock" label="Stock" />
              <SortBtn k="gst" label="GST" />
            </div>
            {/* Search */}
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or HSN..."
                className="pl-8 pr-3 py-2 text-sm border border-slate-700 rounded-xl bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 hover:border-slate-600 w-48" />
            </div>
            <span className="text-xs bg-slate-700 text-slate-300 px-2.5 py-1 rounded-full font-semibold whitespace-nowrap">{filtered.length}</span>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-emerald-950/80 to-slate-800 text-emerald-100">
                  <th className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">#</th>
                  <th className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">Product Name</th>
                  <th className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">HSN</th>
                  <th className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">Selling Price</th>
                  <th className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">GST</th>
                  <th className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">Stock</th>
                  <th className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">Level</th>
                  <th className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-14 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-4 bg-slate-800 rounded-2xl border border-slate-700">
                        <Package size={28} className="text-slate-600" />
                      </div>
                      <p className="text-slate-400 font-medium">No products match the filter</p>
                      {stockFilter !== "all" && (
                        <button onClick={() => setStockFilter("all")}
                          className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold">
                          Clear filter
                        </button>
                      )}
                    </div>
                  </td></tr>
                ) : filtered.map((p, i) => (
                  <tr key={p.id}
                    className={`${i % 2 === 0 ? "bg-slate-800/80" : "bg-slate-800/40"} hover:bg-slate-700/60 transition-colors duration-100 ${p.stock <= 0 ? "opacity-60" : ""}`}>
                    <td className="px-4 py-3 text-slate-600 text-xs font-semibold">{i + 1}</td>
                    <td className="px-4 py-3 font-semibold text-slate-100 max-w-xs">{p.name}</td>
                    <td className="px-4 py-3 font-mono text-slate-500 text-xs">{p.hsn || "—"}</td>
                    <td className="px-4 py-3 font-bold text-emerald-400">₹{p.price.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs border px-2 py-0.5 rounded-full font-bold ${gstColors[p.gst] ?? "bg-slate-700/50 text-slate-300 border-slate-600"}`}>
                        {p.gst}%
                      </span>
                    </td>
                    <td className="px-4 py-3">{stockBadge(p.stock)}</td>
                    <td className="px-4 py-3"><StockBar stock={p.stock} /></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => startEdit(p)}
                          className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-900/40 hover:text-blue-300 transition-colors" title="Edit">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => { if (confirm(`Delete "${p.name}"?`)) delMut.mutate(p.name); }}
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-900/40 hover:text-red-300 transition-colors" title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
