"use client";

import { useState, useMemo } from "react";
import { Search, X, Plus, Minus, Package, EyeOff, Eye, Tag, Layers, ShoppingCart, Trash2 } from "lucide-react";
import type { Product } from "@/lib/types";
import { useBillingStore } from "@/lib/store";

interface Props {
  products: Product[];
  onClose: () => void;
}

interface Selection {
  product: Product;
  qty: number;
}

function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0)
    return <span className="text-xs bg-red-900/50 text-red-300 border border-red-800 px-2 py-0.5 rounded-full font-bold whitespace-nowrap">Out of stock</span>;
  if (stock <= 10)
    return <span className="text-xs bg-amber-900/50 text-amber-300 border border-amber-800 px-2 py-0.5 rounded-full font-bold whitespace-nowrap">{stock} left</span>;
  return <span className="text-xs bg-emerald-900/50 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full font-bold whitespace-nowrap">{stock} in stock</span>;
}

export default function ProductGridPopup({ products, onClose }: Props) {
  const [search, setSearch] = useState("");
  const [selections, setSelections] = useState<Map<number, Selection>>(new Map());
  const [hideOutOfStock, setHideOutOfStock] = useState(true);
  const addToCart = useBillingStore((s) => s.addToCart);

  const outOfStockCount = useMemo(() => products.filter((p) => p.stock <= 0).length, [products]);
  const lowStockCount  = useMemo(() => products.filter((p) => p.stock > 0 && p.stock <= 10).length, [products]);

  const filtered = useMemo(() => {
    let list = hideOutOfStock ? products.filter((p) => p.stock > 0) : products;
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q) || String(p.hsn ?? "").includes(q));
    return list;
  }, [search, products, hideOutOfStock]);

  const selectionList = useMemo(() => Array.from(selections.values()), [selections]);

  const grandTotal = useMemo(
    () => selectionList.reduce((s, { product, qty }) => s + product.price * qty * (1 + product.gst / 100), 0),
    [selectionList]
  );

  const toggleProduct = (p: Product) => {
    if (p.stock <= 0) return;
    setSelections((prev) => {
      const next = new Map(prev);
      if (next.has(p.id)) next.delete(p.id);
      else next.set(p.id, { product: p, qty: 1 });
      return next;
    });
  };

  const changeQty = (id: number, delta: number) => {
    setSelections((prev) => {
      const next = new Map(prev);
      const item = next.get(id);
      if (!item) return prev;
      const qty = Math.max(1, item.qty + delta);
      next.set(id, { ...item, qty });
      return next;
    });
  };

  const setQtyDirect = (id: number, val: number) => {
    setSelections((prev) => {
      const next = new Map(prev);
      const item = next.get(id);
      if (!item) return prev;
      next.set(id, { ...item, qty: Math.max(1, val || 1) });
      return next;
    });
  };

  const removeSelection = (id: number) => {
    setSelections((prev) => { const next = new Map(prev); next.delete(id); return next; });
  };

  const handleAddAll = () => {
    selectionList.forEach(({ product, qty }) =>
      addToCart({ name: product.name, hsn: product.hsn, qty, rate: product.price, gst: product.gst })
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-900 rounded-2xl shadow-2xl w-[960px] max-h-[94vh] flex flex-col border border-slate-700">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-green-700 via-green-600 to-emerald-500 rounded-t-2xl shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl"><Package size={20} className="text-white" /></div>
            <div>
              <h2 className="text-base font-bold text-white">Select Products</h2>
              <p className="text-green-100 text-xs mt-0.5">{filtered.length} shown — click cards to select multiple</p>
            </div>
          </div>
          <div className="flex items-center gap-2 mr-4">
            {selectionList.length > 0 && (
              <span className="flex items-center gap-1.5 text-xs bg-white/20 text-white border border-white/30 px-3 py-1 rounded-full font-bold">
                <ShoppingCart size={12} /> {selectionList.length} selected
              </span>
            )}
            {lowStockCount > 0 && (
              <span className="flex items-center gap-1 text-xs bg-amber-400/30 text-amber-100 border border-amber-400/40 px-2.5 py-1 rounded-full font-semibold">
                <Layers size={11} /> {lowStockCount} low
              </span>
            )}
            {outOfStockCount > 0 && (
              <span className="flex items-center gap-1 text-xs bg-red-400/30 text-red-100 border border-red-400/40 px-2.5 py-1 rounded-full font-semibold">
                <Tag size={11} /> {outOfStockCount} out
              </span>
            )}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* ── Search bar ── */}
        <div className="px-5 py-3 border-b border-slate-700 flex items-center gap-3 bg-slate-950 shrink-0">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input autoFocus type="text" placeholder="Search by product name or HSN code..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-slate-900 text-slate-100 placeholder:text-slate-500" />
          </div>
          <button onClick={() => setHideOutOfStock((v) => !v)}
            className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap ${
              hideOutOfStock ? "bg-red-900/30 border-red-700 text-red-300 hover:bg-red-900/50"
                             : "bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700"}`}>
            {hideOutOfStock ? <EyeOff size={13} /> : <Eye size={13} />}
            {hideOutOfStock ? `Hiding ${outOfStockCount} out-of-stock` : "Show all"}
          </button>
        </div>

        {/* ── Product grid ── */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Package size={40} className="text-slate-600" />
              <p className="text-sm font-semibold text-slate-400">No products found</p>
              {hideOutOfStock && outOfStockCount > 0 && (
                <button onClick={() => setHideOutOfStock(false)}
                  className="text-xs text-emerald-400 bg-emerald-900/30 border border-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-900/50 font-semibold transition-colors">
                  Show {outOfStockCount} out-of-stock item{outOfStockCount > 1 ? "s" : ""}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-3">
              {filtered.map((p) => {
                const isSelected = selections.has(p.id);
                const selQty = selections.get(p.id)?.qty ?? 0;
                const isOut = p.stock <= 0;
                const isLow = p.stock > 0 && p.stock <= 10;

                return (
                  <div key={p.id}
                    onClick={() => toggleProduct(p)}
                    style={{ cursor: isOut ? "not-allowed" : "pointer" }}
                    className={[
                      "rounded-xl border-2 transition-all duration-150 overflow-hidden select-none relative",
                      isSelected
                        ? "border-emerald-500 shadow-lg shadow-emerald-900/30 bg-emerald-900/30"
                        : isOut ? "border-slate-700 bg-slate-800/50 opacity-50"
                        : isLow ? "border-amber-700 bg-amber-900/20 hover:border-amber-600 hover:shadow-md"
                        : "border-slate-700 bg-slate-800 hover:bg-slate-700 hover:border-emerald-600 hover:shadow-md",
                    ].join(" ")}>

                    {/* Accent stripe */}
                    <div className={[
                      "h-1.5 w-full",
                      isSelected ? "bg-emerald-500" : isOut ? "bg-slate-600" : isLow ? "bg-amber-500" : "bg-emerald-500",
                    ].join(" ")} />

                    {/* Selected qty badge */}
                    {isSelected && (
                      <div style={{ position: "absolute", top: "10px", right: "8px", background: "#10b981", color: "#fff", borderRadius: "9999px", width: "22px", height: "22px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: 800, boxShadow: "0 2px 6px rgba(0,0,0,0.4)" }}>
                        {selQty}
                      </div>
                    )}

                    <div className="p-3">
                      {/* Name — inline style for extension immunity */}
                      <p style={{ color: "#f1f5f9", fontWeight: 700, fontSize: "0.8rem", lineHeight: "1.3", marginBottom: "0.4rem", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", minHeight: "2.1rem", paddingRight: isSelected ? "1.4rem" : "0" }}>
                        {p.name}
                      </p>
                      {/* Price — inline style for extension immunity */}
                      <p style={{ color: "#34d399", fontWeight: 800, fontSize: "1.05rem", lineHeight: 1, marginBottom: "0.4rem" }}>
                        ₹{p.price.toFixed(2)}
                      </p>
                      {/* Badges */}
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="text-xs bg-blue-900/50 text-blue-300 border border-blue-800 px-1.5 py-0.5 rounded-full font-bold shrink-0">
                          GST {p.gst}%
                        </span>
                        <StockBadge stock={p.stock} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Selection summary panel ── */}
        {selectionList.length > 0 ? (
          <div className="border-t-2 border-slate-700 bg-slate-900 rounded-b-2xl shrink-0 max-h-56 flex flex-col">
            {/* Summary header */}
            <div className="flex items-center justify-between px-5 py-2.5 border-b border-slate-700">
              <span style={{ color: "#6ee7b7", fontWeight: 700, fontSize: "0.85rem" }}>
                {selectionList.length} product{selectionList.length > 1 ? "s" : ""} selected
              </span>
              <span style={{ color: "#34d399", fontWeight: 800, fontSize: "1rem" }}>
                Total: ₹{grandTotal.toFixed(2)}
              </span>
            </div>

            {/* Selected items list */}
            <div className="overflow-y-auto flex-1 px-4 py-2 space-y-1.5">
              {selectionList.map(({ product, qty }) => {
                const lineTotal = product.price * qty * (1 + product.gst / 100);
                return (
                  <div key={product.id} className="flex items-center gap-3 bg-slate-800 rounded-xl px-3 py-2 border border-slate-700 shadow-sm">
                    {/* Name */}
                    <p style={{ color: "#f1f5f9", fontWeight: 600, fontSize: "0.8rem", flex: 1, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                      {product.name}
                    </p>
                    {/* Unit price */}
                    <span style={{ color: "#94a3b8", fontSize: "0.75rem", whiteSpace: "nowrap" }}>₹{product.price.toFixed(2)} each</span>
                    {/* Qty stepper */}
                    <div className="flex items-center border border-emerald-700 rounded-lg overflow-hidden bg-slate-900 shrink-0">
                      <button onClick={(e) => { e.stopPropagation(); changeQty(product.id, -1); }}
                        className="w-7 h-7 flex items-center justify-center text-emerald-400 hover:bg-emerald-900/40 transition-colors font-bold">
                        <Minus size={12} />
                      </button>
                      <input type="number" min={1} value={qty}
                        onChange={(e) => { e.stopPropagation(); setQtyDirect(product.id, parseInt(e.target.value)); }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-10 text-center text-xs font-extrabold focus:outline-none border-x border-emerald-700 bg-slate-900 py-1"
                        style={{ color: "#f1f5f9" }} />
                      <button onClick={(e) => { e.stopPropagation(); changeQty(product.id, 1); }}
                        className="w-7 h-7 flex items-center justify-center text-emerald-400 hover:bg-emerald-900/40 transition-colors font-bold">
                        <Plus size={12} />
                      </button>
                    </div>
                    {/* Line total */}
                    <span style={{ color: "#34d399", fontWeight: 700, fontSize: "0.85rem", minWidth: "5rem", textAlign: "right" }}>
                      ₹{lineTotal.toFixed(2)}
                    </span>
                    {/* Remove */}
                    <button onClick={(e) => { e.stopPropagation(); removeSelection(product.id); }}
                      className="text-red-400 hover:text-red-300 hover:bg-red-900/30 p-1 rounded-lg transition-colors shrink-0">
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Add to cart button */}
            <div className="px-5 py-3 flex items-center justify-between border-t border-slate-700">
              <button onClick={() => setSelections(new Map())}
                className="text-xs text-red-400 hover:text-red-300 font-semibold flex items-center gap-1 hover:bg-red-900/30 px-2 py-1 rounded-lg transition-colors">
                <X size={12} /> Clear all
              </button>
              <button onClick={handleAddAll}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white px-6 py-2.5 rounded-xl font-extrabold text-sm shadow-lg shadow-emerald-900/50 transition-all">
                <ShoppingCart size={15} />
                Add {selectionList.length} item{selectionList.length > 1 ? "s" : ""} to Cart — ₹{grandTotal.toFixed(2)}
              </button>
            </div>
          </div>
        ) : (
          <div className="px-5 py-3 border-t border-slate-700 text-center text-sm text-slate-400 font-medium rounded-b-2xl bg-slate-900/80 shrink-0">
            Click product cards to select them • Select multiple and add all at once
          </div>
        )}
      </div>
    </div>
  );
}
