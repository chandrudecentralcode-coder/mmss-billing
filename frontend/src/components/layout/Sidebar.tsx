"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard, Receipt, ShoppingCart, History, Package,
  Truck, BarChart3, ClipboardList, Store, AlertTriangle, Zap, Database,
} from "lucide-react";
import { getDashboard } from "@/lib/api";

const sections = [
  {
    label: "MAIN",
    items: [
      { href: "/",        label: "Dashboard",  icon: LayoutDashboard },
      { href: "/billing", label: "Billing",    icon: Receipt },
    ],
  },
  {
    label: "RECORDS",
    items: [
      { href: "/bills",     label: "Bill History",      icon: History },
      { href: "/purchases", label: "Purchase History",  icon: ClipboardList },
    ],
  },
  {
    label: "MANAGE",
    items: [
      { href: "/purchase",  label: "Purchase Entry", icon: ShoppingCart },
      { href: "/products",  label: "Products",       icon: Package, badge: "stock" as const },
      { href: "/suppliers", label: "Suppliers",      icon: Truck },
    ],
  },
  {
    label: "SYSTEM",
    items: [
      { href: "/reports",  label: "Reports",   icon: BarChart3 },
      { href: "/database", label: "Database",  icon: Database },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data } = useQuery({ queryKey: ["dashboard", {}], queryFn: () => getDashboard({}), staleTime: 60_000 });
  const lowStock = data?.low_stock_count ?? 0;

  return (
    <aside className="w-60 min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex flex-col shrink-0 border-r border-slate-800/80">
      {/* Brand */}
      <div className="px-4 py-5 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-900/60 shrink-0">
            <Store size={18} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-white font-bold text-sm tracking-wide leading-tight">MURUGAN</p>
            <p className="text-emerald-400 text-[10px] tracking-widest font-semibold">SUPER STORE</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2.5 overflow-y-auto space-y-4">
        {sections.map(({ label, items }) => (
          <div key={label}>
            <p className="text-[9px] font-bold text-slate-600 tracking-widest px-2 mb-1.5 uppercase">{label}</p>
            <div className="space-y-0.5">
              {items.map(({ href, label: itemLabel, icon: Icon, badge }) => {
                const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
                const showBadge = badge === "stock" && lowStock > 0;
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`group relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                      active
                        ? "bg-emerald-500/15 text-emerald-300 shadow-sm"
                        : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100"
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-emerald-400 rounded-r-full" />
                    )}
                    <Icon
                      size={16}
                      className={`shrink-0 transition-all duration-150 ${
                        active ? "text-emerald-400" : "group-hover:scale-110 group-hover:text-emerald-400"
                      }`}
                    />
                    <span className="flex-1 truncate">{itemLabel}</span>
                    {showBadge && (
                      <span className="flex items-center gap-0.5 bg-amber-500/20 text-amber-300 border border-amber-600/40 text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0">
                        <AlertTriangle size={9} />
                        {lowStock}
                      </span>
                    )}
                    {active && !showBadge && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/60 shrink-0" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-slate-800/80 space-y-2">
        <div className="flex items-center gap-2 bg-emerald-900/20 border border-emerald-800/40 rounded-xl px-3 py-2">
          <Zap size={11} className="text-emerald-400 shrink-0" />
          <p className="text-emerald-400 text-[10px] font-semibold tracking-wide">MMSS Billing v2.0</p>
          <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
        </div>
      </div>
    </aside>
  );
}
