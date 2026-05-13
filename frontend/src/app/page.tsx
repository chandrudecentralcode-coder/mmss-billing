"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  TrendingUp, TrendingDown, ShoppingBag, AlertTriangle, BadgeIndianRupee,
  Receipt, ArrowUpRight, RotateCcw, Zap, FileText, ShoppingCart, Package,
  BarChart3, Filter,
} from "lucide-react";
import Link from "next/link";
import { getDashboard, getFinancialYears } from "@/lib/api";
import StatCard from "@/components/shared/StatCard";
import DataTable from "@/components/shared/DataTable";
import Card from "@/components/shared/Card";
import Button from "@/components/shared/Button";
import Input from "@/components/shared/Input";
import type { Bill, Purchase } from "@/lib/types";

const fmt = (n: number) =>
  n >= 1_00_000
    ? `₹${(n / 1_00_000).toFixed(2)}L`
    : `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const quickActions = [
  { href: "/billing",  label: "New Bill",     icon: <Receipt size={18} />,     color: "bg-gradient-to-br from-emerald-600 to-emerald-700", glow: "shadow-emerald-900/60" },
  { href: "/purchase", label: "Purchase Entry", icon: <ShoppingCart size={18} />, color: "bg-gradient-to-br from-blue-600 to-blue-700",    glow: "shadow-blue-900/60" },
  { href: "/products", label: "Products",     icon: <Package size={18} />,      color: "bg-gradient-to-br from-purple-600 to-purple-700",  glow: "shadow-purple-900/60" },
  { href: "/reports",  label: "Reports",      icon: <BarChart3 size={18} />,    color: "bg-gradient-to-br from-amber-600 to-amber-700",    glow: "shadow-amber-900/60" },
];

export default function DashboardPage() {
  const [fy, setFy] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filter, setFilter] = useState<{ fy?: string; date_from?: string; date_to?: string }>({});

  const { data: years = [] } = useQuery({ queryKey: ["years"], queryFn: () => getFinancialYears() });
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", filter],
    queryFn: () => getDashboard(filter),
  });

  const apply = () =>
    setFilter({ fy: fy || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined });
  const reset = () => { setFy(""); setDateFrom(""); setDateTo(""); setFilter({}); };

  const billCols = [
    { key: "fy_bill_number", label: "Bill No",
      render: (r: Bill) => (
        <span className="font-mono font-bold text-emerald-400 bg-emerald-900/30 px-2 py-0.5 rounded-lg text-xs">
          #{String(r.fy_bill_number ?? r.bill_id).padStart(3, "0")}
        </span>
      )},
    { key: "customer_name", label: "Customer",
      render: (r: Bill) => <span className="font-medium text-slate-100">{r.customer_name || "Guest"}</span> },
    { key: "bill_date", label: "Date",
      render: (r: Bill) => <span className="text-slate-400 text-xs">{r.bill_date.split(" ")[0]}</span> },
    { key: "grand", label: "Amount",
      render: (r: Bill) => (
        <span className="font-bold text-emerald-400">₹{(r.total_amount + r.total_tax).toFixed(2)}</span>
      )},
  ];

  const purCols = [
    { key: "supplier_name", label: "Supplier",
      render: (r: Purchase) => <span className="font-medium text-slate-100">{r.supplier_name || "—"}</span> },
    { key: "invoice_date", label: "Date",
      render: (r: Purchase) => <span className="text-slate-400 text-xs">{r.invoice_date}</span> },
    { key: "grand", label: "Amount",
      render: (r: Purchase) => (
        <span className="font-bold text-blue-400">₹{(r.total_amount + r.total_tax).toFixed(2)}</span>
      )},
  ];

  return (
    <div className="space-y-6">

      {/* Header banner */}
      <div className="bg-gradient-to-r from-slate-800 via-slate-800 to-slate-900 rounded-2xl px-6 py-5 border border-slate-700 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 text-xs font-semibold tracking-widest uppercase">Live Dashboard</span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">Business Overview</h1>
          <p className="text-sm text-slate-400 mt-0.5">Track sales, purchases, inventory and GST in real time</p>
        </div>
        <div className="flex items-center gap-2">
          {Object.keys(filter).length > 0 && (
            <span className="flex items-center gap-1.5 text-xs bg-amber-900/40 text-amber-300 border border-amber-700/50 px-3 py-1.5 rounded-full font-semibold">
              <Filter size={11} /> Filter active
            </span>
          )}
          <Link href="/billing">
            <Button variant="gradient" icon={<Zap size={15} />} size="lg">
              New Bill
            </Button>
          </Link>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-4 gap-3">
        {quickActions.map(({ href, label, icon, color, glow }) => (
          <Link key={href} href={href}>
            <div className={`${color} shadow-lg ${glow} rounded-2xl p-4 text-white hover:-translate-y-1 hover:shadow-xl transition-all duration-200 cursor-pointer`}>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/15 rounded-xl">{icon}</div>
                <span className="font-bold text-sm">{label}</span>
                <ArrowUpRight size={14} className="ml-auto opacity-60" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Filter */}
      <Card accent="green">
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1.5">Financial Year</label>
            <select value={fy} onChange={(e) => setFy(e.target.value)}
              className="border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-100 bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 hover:border-slate-600 transition-colors">
              <option value="">All Years</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <Input label="From" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} placeholder="01-04-2026" className="w-36" />
          <Input label="To" value={dateTo} onChange={(e) => setDateTo(e.target.value)} placeholder="31-03-2027" className="w-36" />
          <div className="flex gap-2 pb-0.5">
            <Button onClick={apply} icon={<Filter size={13} />}>Apply Filter</Button>
            <Button variant="secondary" onClick={reset} icon={<RotateCcw size={13} />}>Reset</Button>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center py-24">
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-12 h-12 border-3 border-slate-700 rounded-full" />
              <div className="absolute inset-0 w-12 h-12 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="text-slate-400 text-sm font-medium">Loading dashboard data…</p>
          </div>
        </div>
      ) : data ? (
        <>
          {/* Main stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Sales" value={fmt(data.total_sales)}
              sub={`${data.total_bills} bills issued`} color="green"
              icon={<TrendingUp size={16} className="text-white" />} />
            <StatCard label="Total Purchases" value={fmt(data.total_purchases)}
              sub={`${data.total_purchase_invoices} invoices`} color="blue"
              icon={<ShoppingBag size={16} className="text-white" />} />
            <StatCard label="Net Profit / Loss" value={fmt(data.net_profit)}
              sub={data.net_profit >= 0 ? "Profitable period" : "Net loss period"}
              color={data.net_profit >= 0 ? "green" : "red"}
              icon={data.net_profit >= 0
                ? <TrendingUp size={16} className="text-white" />
                : <TrendingDown size={16} className="text-white" />} />
            <StatCard label="Low Stock Items" value={String(data.low_stock_count)}
              sub="Products ≤ 10 units" color="amber"
              icon={<AlertTriangle size={16} className="text-white" />} />
          </div>

          {/* GST cards */}
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="GST Collected" value={fmt(data.total_gst_collected)}
              sub="From sales" color="green"
              icon={<BadgeIndianRupee size={16} className="text-white" />} />
            <StatCard label="GST Paid" value={fmt(data.total_gst_paid)}
              sub="On purchases" color="blue"
              icon={<Receipt size={16} className="text-white" />} />
            <StatCard label="Net GST Payable" value={fmt(data.net_gst)}
              sub="Collected minus paid" color="purple"
              icon={<BadgeIndianRupee size={16} className="text-white" />} />
          </div>

          {/* Recent tables */}
          <div className="grid grid-cols-2 gap-5">
            <Card title="Recent Sales" accent="green" action={
              <div className="flex items-center gap-2">
                <span className="text-xs bg-emerald-900/50 text-emerald-300 border border-emerald-800 px-2.5 py-1 rounded-full font-semibold">
                  {data.recent_sales.length} records
                </span>
                <Link href="/bills">
                  <span className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1">
                    View all <ArrowUpRight size={11} />
                  </span>
                </Link>
              </div>
            }>
              <DataTable columns={billCols as never} rows={data.recent_sales as never} />
            </Card>
            <Card title="Recent Purchases" accent="blue" action={
              <div className="flex items-center gap-2">
                <span className="text-xs bg-blue-900/50 text-blue-300 border border-blue-800 px-2.5 py-1 rounded-full font-semibold">
                  {data.recent_purchases.length} records
                </span>
                <Link href="/purchases">
                  <span className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1">
                    View all <ArrowUpRight size={11} />
                  </span>
                </Link>
              </div>
            }>
              <DataTable columns={purCols as never} rows={data.recent_purchases as never} />
            </Card>
          </div>

          {/* Low stock alert */}
          {data.low_stock_count > 0 && (
            <div className="flex items-center justify-between bg-amber-900/20 border border-amber-700/50 rounded-2xl px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-500/20 rounded-xl">
                  <AlertTriangle size={18} className="text-amber-400" />
                </div>
                <div>
                  <p className="text-amber-300 font-bold text-sm">{data.low_stock_count} products running low on stock</p>
                  <p className="text-amber-500 text-xs mt-0.5">Review your inventory and reorder soon</p>
                </div>
              </div>
              <Link href="/products">
                <Button variant="amber" size="sm" icon={<Package size={13} />}>
                  View Products
                </Button>
              </Link>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="p-4 bg-slate-800 rounded-2xl border border-slate-700">
            <FileText size={32} className="text-slate-600" />
          </div>
          <p className="text-slate-400 font-medium">No data available. Start by creating a bill or purchase.</p>
          <Link href="/billing">
            <Button variant="gradient" icon={<Receipt size={15} />}>Create First Bill</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
