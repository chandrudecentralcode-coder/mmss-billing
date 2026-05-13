"use client";

import { Trash2, ShoppingCart, Plus, Minus } from "lucide-react";
import { useBillingStore } from "@/lib/store";

export default function BillingCart() {
  const { cart, subtotal, totalGst, grandTotal, updateQty, removeFromCart } = useBillingStore();

  if (cart.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-500 py-14 border-2 border-dashed border-slate-700 rounded-2xl gap-3">
        <div className="p-4 bg-slate-800/60 rounded-2xl border border-slate-700">
          <ShoppingCart size={28} className="text-slate-600" />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold text-slate-400">Cart is empty</p>
          <p className="text-xs text-slate-500 mt-1">Click &ldquo;Add Products&rdquo; to start billing</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 flex-1 overflow-y-auto">
      <div className="overflow-x-auto rounded-xl border border-slate-700">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-gradient-to-r from-emerald-950/80 to-slate-800 text-emerald-100">
              {["#", "Product", "Qty", "Rate", "GST%", "Total", ""].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/60">
            {cart.map((item, i) => {
              const itemTotal = item.qty * item.rate * (1 + item.gst / 100);
              const isHighValue = itemTotal > 1000;
              return (
                <tr key={item.name}
                  className={`${i % 2 === 0 ? "bg-slate-800/80" : "bg-slate-800/40"} hover:bg-slate-700/60 transition-colors duration-100 ${isHighValue ? "border-l-2 border-l-emerald-500/50" : ""}`}>
                  <td className="px-4 py-3 text-slate-600 text-xs font-bold">{i + 1}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-100 leading-tight">{item.name}</p>
                    {item.hsn && <p className="text-[10px] text-slate-500 font-mono mt-0.5">HSN: {item.hsn}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center border border-emerald-800/60 rounded-lg overflow-hidden bg-slate-900 w-fit">
                      <button
                        onClick={() => updateQty(item.name, Math.max(1, item.qty - 1))}
                        className="w-7 h-7 flex items-center justify-center text-emerald-400 hover:bg-emerald-900/50 transition-colors">
                        <Minus size={11} />
                      </button>
                      <input
                        type="number" min={1} value={item.qty}
                        onChange={(e) => updateQty(item.name, parseInt(e.target.value) || 1)}
                        className="w-10 text-center text-xs font-extrabold focus:outline-none border-x border-emerald-800/60 bg-slate-900 text-slate-100 py-1"
                      />
                      <button
                        onClick={() => updateQty(item.name, item.qty + 1)}
                        className="w-7 h-7 flex items-center justify-center text-emerald-400 hover:bg-emerald-900/50 transition-colors">
                        <Plus size={11} />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-300 font-mono text-xs">₹{item.rate.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-blue-900/40 text-blue-300 border border-blue-800/50 px-1.5 py-0.5 rounded-full font-bold">{item.gst}%</span>
                  </td>
                  <td className="px-4 py-3 font-black text-emerald-400 text-base">₹{itemTotal.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => removeFromCart(item.name)}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-900/40 hover:text-red-300 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800/80 rounded-xl p-4 border border-slate-700 text-sm space-y-2">
        <div className="flex justify-between text-slate-300">
          <span className="font-medium">Subtotal</span>
          <span className="font-semibold text-slate-100">₹{subtotal().toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span className="font-medium">GST</span>
          <span className="font-semibold text-amber-400">₹{totalGst().toFixed(2)}</span>
        </div>
        <div className="flex justify-between border-t border-slate-700 pt-2 font-black text-lg">
          <span className="text-slate-200">Grand Total</span>
          <span className="text-emerald-400">₹{grandTotal().toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
