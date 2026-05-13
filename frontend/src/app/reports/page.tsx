"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Eye, TrendingUp, ShoppingBag, BarChart3, Filter, RotateCcw, FileSpreadsheet } from "lucide-react";
import { getFinancialYears, previewReport, getReportUrl } from "@/lib/api";
import Card from "@/components/shared/Card";
import Button from "@/components/shared/Button";
import Input from "@/components/shared/Input";

const REPORT_TYPES = [
  {
    key: "sales",
    label: "Sales Report",
    desc: "All sales bills with customer and tax details",
    icon: <TrendingUp size={20} />,
    accent: "green" as const,
    headerGrad: "from-emerald-950/80 to-slate-800",
    badge: "bg-emerald-900/50 text-emerald-300 border-emerald-800",
  },
  {
    key: "purchase",
    label: "Purchase Report",
    desc: "All purchase invoices and stock-in records",
    icon: <ShoppingBag size={20} />,
    accent: "blue" as const,
    headerGrad: "from-blue-950/80 to-slate-800",
    badge: "bg-blue-900/50 text-blue-300 border-blue-800",
  },
  {
    key: "pl",
    label: "Profit & Loss",
    desc: "Monthly P&L with GST reconciliation",
    icon: <BarChart3 size={20} />,
    accent: "amber" as const,
    headerGrad: "from-amber-950/80 to-slate-800",
    badge: "bg-amber-900/50 text-amber-300 border-amber-800",
  },
] as const;

const DATE_PRESETS = [
  { label: "This Month", getRange: () => {
    const now = new Date();
    const from = `01-${String(now.getMonth()+1).padStart(2,"0")}-${now.getFullYear()}`;
    const to = `${String(now.getDate()).padStart(2,"0")}-${String(now.getMonth()+1).padStart(2,"0")}-${now.getFullYear()}`;
    return { from, to };
  }},
  { label: "Last 3 Months", getRange: () => {
    const now = new Date();
    const past = new Date(now); past.setMonth(now.getMonth() - 3);
    const from = `${String(past.getDate()).padStart(2,"0")}-${String(past.getMonth()+1).padStart(2,"0")}-${past.getFullYear()}`;
    const to = `${String(now.getDate()).padStart(2,"0")}-${String(now.getMonth()+1).padStart(2,"0")}-${now.getFullYear()}`;
    return { from, to };
  }},
];

const cols: Record<string, string[]> = {
  sales: ["bill_no", "financial_year", "date", "customer", "subtotal", "gst", "total"],
  purchase: ["purchase_no", "date", "supplier", "product_name", "qty", "purchase_rate", "selling_rate", "gst_pct", "item_total"],
  pl: ["month", "sales", "purchases", "gross_profit", "gst_collected", "gst_paid", "net_gst"],
};

export default function ReportsPage() {
  const [fy, setFy] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [activeReport, setActiveReport] = useState<"sales" | "purchase" | "pl" | null>(null);
  const [filter, setFilter] = useState<{ fy?: string; date_from?: string; date_to?: string }>({});

  const { data: years = [] } = useQuery({ queryKey: ["years"], queryFn: () => getFinancialYears() });

  const { data: previewData, isLoading: previewLoading } = useQuery({
    queryKey: ["report-preview", activeReport, filter],
    queryFn: () => (activeReport ? previewReport(activeReport, filter) : null),
    enabled: !!activeReport,
  });

  const applyAndPreview = (type: "sales" | "purchase" | "pl") => {
    setFilter({ fy: fy || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined });
    setActiveReport(type);
  };

  const activeInfo = REPORT_TYPES.find((r) => r.key === activeReport);

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <div className="bg-gradient-to-r from-cyan-700 via-teal-600 to-emerald-600 rounded-2xl px-6 py-5 flex items-center justify-between shadow-xl shadow-teal-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-40 h-full opacity-10 pointer-events-none">
          <div className="absolute right-8 top-2 w-20 h-20 rounded-full bg-white" />
          <div className="absolute right-2 bottom-2 w-14 h-14 rounded-full bg-white" />
        </div>
        <div className="flex items-center gap-4 relative">
          <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm border border-white/20">
            <BarChart3 size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tight">Reports</h1>
            <p className="text-teal-100 text-xs mt-0.5">Preview and export financial reports to Excel</p>
          </div>
        </div>
        <div className="relative flex items-center gap-2">
          <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2">
            <p className="text-white/60 text-xs">Available</p>
            <p className="text-white font-black text-sm">3 Report Types</p>
          </div>
        </div>
      </div>

      {/* Filter card */}
      <Card accent="amber">
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1.5">Financial Year</label>
            <select value={fy} onChange={(e) => setFy(e.target.value)}
              className="border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-100 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 hover:border-slate-600 transition-colors">
              <option value="">All Years</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <Input label="From (DD-MM-YYYY)" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} placeholder="DD-MM-YYYY" className="w-36" accent="amber" />
          <Input label="To (DD-MM-YYYY)" value={dateTo} onChange={(e) => setDateTo(e.target.value)} placeholder="DD-MM-YYYY" className="w-36" accent="amber" />
          <div className="flex gap-2 pb-0.5">
            {DATE_PRESETS.map(({ label, getRange }) => (
              <button key={label} onClick={() => { const r = getRange(); setDateFrom(r.from); setDateTo(r.to); }}
                className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-slate-100 px-3 py-2 rounded-xl font-semibold transition-colors border border-slate-600 hover:border-slate-500 whitespace-nowrap">
                {label}
              </button>
            ))}
            <Button variant="secondary" onClick={() => { setFy(""); setDateFrom(""); setDateTo(""); }} icon={<RotateCcw size={13} />} size="sm">
              Clear
            </Button>
          </div>
        </div>
      </Card>

      {/* Report type cards */}
      <div className="grid grid-cols-3 gap-4">
        {REPORT_TYPES.map(({ key, label, desc, icon, accent, badge }) => (
          <Card key={key} accent={accent}>
            <div className="flex items-start gap-3 mb-4">
              <div className={`p-2.5 rounded-xl border text-sm font-semibold ${badge} border-current`}>
                {icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-100 text-sm">{label}</p>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{desc}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={activeReport === key ? (accent === "green" ? "primary" : accent === "blue" ? "blue" : "amber") : "secondary"}
                size="sm" onClick={() => applyAndPreview(key)} icon={<Eye size={13} />}>
                Preview
              </Button>
              <a href={getReportUrl(key, { fy: fy || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined })}
                className="inline-flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all active:scale-95">
                <FileSpreadsheet size={13} className="text-emerald-400" /> Excel
              </a>
              <a href={getReportUrl(key, { fy: fy || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined })}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 shadow-sm shadow-emerald-900/50">
                <Download size={13} /> Export
              </a>
            </div>
          </Card>
        ))}
      </div>

      {/* Preview table */}
      {activeReport && (
        <Card title={`Preview — ${activeInfo?.label}`} accent={activeInfo?.accent} noPad>
          <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-700/80">
            <span className="text-xs text-slate-400">
              {previewData?.length ?? 0} row{previewData?.length !== 1 ? "s" : ""} returned
            </span>
            {Object.values(filter).some(Boolean) && (
              <span className="text-xs bg-amber-900/40 text-amber-300 border border-amber-700/50 px-2 py-0.5 rounded-full font-semibold">
                <Filter size={9} className="inline mr-1" />Filtered
              </span>
            )}
          </div>
          {previewLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !previewData?.length ? (
            <div className="flex flex-col items-center gap-3 py-14">
              <div className="p-4 bg-slate-800 rounded-2xl border border-slate-700">
                <BarChart3 size={28} className="text-slate-600" />
              </div>
              <p className="text-slate-400 font-medium">No data for selected filter</p>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-96">
              <table className="min-w-full text-xs">
                <thead className={`bg-gradient-to-r ${activeInfo?.headerGrad} text-slate-100 sticky top-0`}>
                  <tr>
                    {(cols[activeReport] ?? []).map((c) => (
                      <th key={c} className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase whitespace-nowrap">
                        {c.replace(/_/g, " ")}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/60">
                  {(previewData ?? []).map((row: Record<string, unknown>, i: number) => (
                    <tr key={i} className={`${i % 2 === 0 ? "bg-slate-800/80" : "bg-slate-800/40"} hover:bg-slate-700/60 transition-colors duration-100`}>
                      {(cols[activeReport] ?? []).map((c) => (
                        <td key={c} className="px-4 py-2.5 text-slate-200">
                          {typeof row[c] === "number"
                            ? <span className="font-semibold text-emerald-400">₹{Number(row[c]).toFixed(2)}</span>
                            : String(row[c] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
