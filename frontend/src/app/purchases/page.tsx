"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Search, ShoppingBag, BadgeIndianRupee, TrendingDown, Filter, RotateCcw } from "lucide-react";
import { getPurchases, getFinancialYears } from "@/lib/api";
import Card from "@/components/shared/Card";
import Button from "@/components/shared/Button";
import Input from "@/components/shared/Input";
import type { Purchase } from "@/lib/types";

export default function PurchaseHistoryPage() {
  const [fy, setFy] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filter, setFilter] = useState<{ fy?: string; date_from?: string; date_to?: string }>({});
  const [search, setSearch] = useState("");

  const { data: years = [] } = useQuery({ queryKey: ["years"], queryFn: () => getFinancialYears() });
  const { data: purchases = [], isLoading } = useQuery({
    queryKey: ["purchases", filter],
    queryFn: () => getPurchases(filter),
  });

  const apply = () =>
    setFilter({ fy: fy || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined });
  const reset = () => { setFy(""); setDateFrom(""); setDateTo(""); setFilter({}); setSearch(""); };

  const filtered = useMemo(() => {
    if (!search.trim()) return purchases;
    const q = search.toLowerCase();
    return purchases.filter((p) =>
      (p.supplier_name || "").toLowerCase().includes(q) ||
      (p.invoice_no || "").toLowerCase().includes(q) ||
      String(p.fy_purchase_number ?? p.purchase_id).includes(q)
    );
  }, [purchases, search]);

  const stats = useMemo(() => {
    const total = purchases.reduce((s, p) => s + p.total_amount + p.total_tax, 0);
    const avg = purchases.length ? total / purchases.length : 0;
    const gst = purchases.reduce((s, p) => s + p.total_tax, 0);
    return { total, avg, gst };
  }, [purchases]);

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
            <ClipboardList size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tight">Purchase History</h1>
            <p className="text-blue-100 text-xs mt-0.5">All purchase invoices and stock-in records</p>
          </div>
        </div>
        {purchases.length > 0 && (
          <div className="relative flex items-center gap-2">
            <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2 text-center">
              <p className="text-white/60 text-xs">Total</p>
              <p className="text-white font-black text-lg leading-tight">₹{(stats.total / 1000).toFixed(1)}K</p>
            </div>
            <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2 text-center">
              <p className="text-white/60 text-xs">Invoices</p>
              <p className="text-white font-black text-lg leading-tight">{purchases.length}</p>
            </div>
          </div>
        )}
      </div>

      <Card accent="blue">
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1.5">Financial Year</label>
            <select value={fy} onChange={(e) => setFy(e.target.value)}
              className="border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-100 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 hover:border-slate-600 transition-colors">
              <option value="">All Years</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <Input label="From" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} placeholder="DD-MM-YYYY" className="w-36" accent="blue" />
          <Input label="To" value={dateTo} onChange={(e) => setDateTo(e.target.value)} placeholder="DD-MM-YYYY" className="w-36" accent="blue" />
          <div className="flex gap-2 pb-0.5">
            <Button variant="blue" onClick={apply} icon={<Filter size={13} />}>Apply</Button>
            <Button variant="secondary" onClick={reset} icon={<RotateCcw size={13} />}>Reset</Button>
          </div>
          <div className="ml-auto pb-0.5">
            <span className="flex items-center gap-1.5 text-xs bg-blue-900/50 text-blue-300 border border-blue-800 px-3 py-1.5 rounded-full font-bold">
              <ClipboardList size={12} /> {purchases.length} records
            </span>
          </div>
        </div>
      </Card>

      {purchases.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-gradient-to-br from-blue-900/60 to-slate-800 border border-blue-800/50 rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg"><ShoppingBag size={16} className="text-blue-400" /></div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Total Purchases</p>
              <p className="text-blue-400 font-black text-base">₹{stats.total.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</p>
            </div>
          </div>
          <div className="bg-gradient-to-br from-purple-900/60 to-slate-800 border border-purple-800/50 rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="p-2 bg-purple-500/20 rounded-lg"><TrendingDown size={16} className="text-purple-400" /></div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Avg Invoice Value</p>
              <p className="text-purple-400 font-black text-base">₹{stats.avg.toFixed(2)}</p>
            </div>
          </div>
          <div className="bg-gradient-to-br from-amber-900/60 to-slate-800 border border-amber-800/50 rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 rounded-lg"><BadgeIndianRupee size={16} className="text-amber-400" /></div>
            <div>
              <p className="text-xs text-slate-400 font-medium">GST Paid</p>
              <p className="text-amber-400 font-black text-base">₹{stats.gst.toFixed(2)}</p>
            </div>
          </div>
        </div>
      )}

      <Card accent="blue" noPad>
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-700/80">
          <div className="relative flex-1 max-w-xs">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search supplier or invoice no..."
              className="w-full pl-8 pr-3 py-2 text-sm border border-slate-700 rounded-xl bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 hover:border-slate-600" />
          </div>
          <span className="text-xs text-slate-400 font-medium ml-auto">{filtered.length} of {purchases.length}</span>
        </div>
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-14">
            <div className="p-4 bg-slate-800 rounded-2xl border border-slate-700">
              <ClipboardList size={28} className="text-slate-600" />
            </div>
            <p className="text-slate-400 font-medium">No purchases found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-blue-950/80 to-slate-800 text-blue-100">
                  {["FY", "Pur. No", "Supplier", "Invoice No", "Date", "Subtotal", "GST", "Grand Total"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {filtered.map((r: Purchase, i: number) => (
                  <tr key={r.purchase_id}
                    className={`${i % 2 === 0 ? "bg-slate-800/80" : "bg-slate-800/40"} hover:bg-slate-700/60 transition-colors duration-100`}>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-blue-900/50 text-blue-300 border border-blue-800 px-2 py-0.5 rounded-full font-medium">{r.financial_year ?? "—"}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono font-black text-blue-400 bg-blue-900/20 px-2 py-0.5 rounded-lg text-xs">
                        #{String(r.fy_purchase_number ?? r.purchase_id).padStart(3,"0")}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-100">{r.supplier_name || "—"}</td>
                    <td className="px-4 py-3 font-mono text-slate-400 text-xs">{r.invoice_no || "—"}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs font-mono">{r.invoice_date}</td>
                    <td className="px-4 py-3 text-slate-300 font-mono text-xs">₹{r.total_amount.toFixed(2)}</td>
                    <td className="px-4 py-3"><span className="text-amber-400 font-semibold">₹{r.total_tax.toFixed(2)}</span></td>
                    <td className="px-4 py-3"><span className="font-black text-blue-400 text-base">₹{(r.total_amount + r.total_tax).toFixed(2)}</span></td>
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
