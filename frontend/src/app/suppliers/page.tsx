"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, X, Check, Search, Users, Phone, MapPin, BadgeIndianRupee, Building2, Truck } from "lucide-react";
import { getSuppliers, createSupplier, updateSupplier, deleteSupplier } from "@/lib/api";
import Card from "@/components/shared/Card";
import Button from "@/components/shared/Button";
import Input from "@/components/shared/Input";
import type { Supplier } from "@/lib/types";

const EMPTY = { name: "", gstin: "", phone: "", address: "" };

export default function SuppliersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState<number | null>(null);

  const { data: suppliers = [], isLoading } = useQuery({ queryKey: ["suppliers"], queryFn: () => getSuppliers() });

  const filtered = suppliers.filter(
    (s) => [s.name, s.phone, s.gstin].some((v) => (v || "").toLowerCase().includes(search.toLowerCase()))
  );

  const withGstin = suppliers.filter((s) => s.gstin).length;
  const withPhone = suppliers.filter((s) => s.phone).length;

  const addMut = useMutation({
    mutationFn: createSupplier,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["suppliers"] }); setForm(EMPTY); },
  });
  const editMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: typeof EMPTY }) => updateSupplier(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["suppliers"] }); setEditing(null); setForm(EMPTY); },
  });
  const delMut = useMutation({
    mutationFn: deleteSupplier,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["suppliers"] }),
  });

  const startEdit = (s: Supplier) => {
    setEditing(s.supplier_id);
    setForm({ name: s.name, gstin: s.gstin, phone: s.phone, address: s.address });
  };

  const handleSubmit = () => {
    if (editing !== null) editMut.mutate({ id: editing, data: form });
    else addMut.mutate(form);
  };

  const f = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((v) => ({ ...v, [k]: e.target.value }));

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 rounded-2xl px-6 py-5 flex items-center justify-between shadow-xl shadow-orange-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-40 h-full opacity-10 pointer-events-none">
          <div className="absolute right-8 top-2 w-20 h-20 rounded-full bg-white" />
          <div className="absolute right-2 bottom-2 w-14 h-14 rounded-full bg-white" />
        </div>
        <div className="flex items-center gap-4 relative">
          <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm border border-white/20">
            <Truck size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tight">Suppliers</h1>
            <p className="text-orange-100 text-xs mt-0.5">Manage supplier contacts and GSTIN details</p>
          </div>
        </div>
        <div className="relative flex items-center gap-2">
          <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2 text-center">
            <p className="text-white/60 text-xs">Total</p>
            <p className="text-white font-black text-lg leading-tight">{suppliers.length}</p>
          </div>
          <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2 text-center">
            <p className="text-white/60 text-xs">GSTIN</p>
            <p className="text-white font-black text-lg leading-tight">{withGstin}</p>
          </div>
          <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2 text-center">
            <p className="text-white/60 text-xs">Phone</p>
            <p className="text-white font-black text-lg leading-tight">{withPhone}</p>
          </div>
        </div>
      </div>

      {/* Form */}
      <Card title={editing !== null ? "Edit Supplier" : "Add New Supplier"} accent={editing !== null ? "blue" : "purple"}
        action={editing !== null ? (
          <Button variant="ghost" size="sm" onClick={() => { setEditing(null); setForm(EMPTY); }} icon={<X size={14} />}>
            Cancel
          </Button>
        ) : undefined}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Input label="Supplier Name *" value={form.name} onChange={f("name")} placeholder="Supplier name" icon={<Building2 size={14} />} />
          <Input label="GSTIN" value={form.gstin} onChange={f("gstin")} placeholder="33XXXXXXXXX" icon={<BadgeIndianRupee size={14} />} />
          <Input label="Phone" value={form.phone} onChange={f("phone")} placeholder="9999999999" icon={<Phone size={14} />} />
          <Input label="Address" value={form.address} onChange={f("address")} placeholder="Full address" icon={<MapPin size={14} />} />
        </div>
        <div className="flex gap-2 mt-4">
          <Button onClick={handleSubmit} variant={editing !== null ? "blue" : "purple"}
            icon={editing !== null ? <Check size={14} /> : <Plus size={14} />}
            disabled={addMut.isPending || editMut.isPending || !form.name}>
            {editing !== null ? "Update Supplier" : "Add Supplier"}
          </Button>
        </div>
      </Card>

      {/* Table */}
      <Card title="Supplier Directory" accent="purple" noPad>
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-700/80">
          <div className="relative flex-1 max-w-sm">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, GSTIN..."
              className="w-full pl-8 pr-3 py-2 text-sm border border-slate-700 rounded-xl bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 hover:border-slate-600" />
          </div>
          <span className="text-xs bg-purple-900/50 text-purple-300 border border-purple-800 px-2.5 py-1 rounded-full font-bold ml-auto whitespace-nowrap">
            <Users size={11} className="inline mr-1" />{filtered.length} suppliers
          </span>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-purple-950/80 to-slate-800 text-purple-100">
                  {["#", "Supplier Name", "GSTIN", "Phone", "Address", "Actions"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold tracking-wider uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-14 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-4 bg-slate-800 rounded-2xl border border-slate-700">
                        <Users size={28} className="text-slate-600" />
                      </div>
                      <p className="text-slate-400 font-medium">No suppliers found</p>
                    </div>
                  </td></tr>
                ) : filtered.map((s, i) => (
                  <tr key={s.supplier_id}
                    className={`${i % 2 === 0 ? "bg-slate-800/80" : "bg-slate-800/40"} hover:bg-slate-700/60 transition-colors duration-100`}>
                    <td className="px-4 py-3 text-slate-600 text-xs font-bold">{i + 1}</td>
                    <td className="px-4 py-3 font-semibold text-slate-100">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-purple-800 flex items-center justify-center shrink-0 shadow-sm">
                          <span className="text-white font-black text-[10px]">{s.name[0]?.toUpperCase()}</span>
                        </div>
                        {s.name}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {s.gstin
                        ? <span className="text-xs bg-purple-900/50 text-purple-300 border border-purple-800 px-2 py-0.5 rounded-full font-mono font-medium">{s.gstin}</span>
                        : <span className="text-slate-600 text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-400 font-mono text-xs">{s.phone || "—"}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs max-w-xs truncate">{s.address || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => startEdit(s)}
                          className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-900/40 hover:text-blue-300 transition-colors" title="Edit">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => { if (confirm(`Delete "${s.name}"?`)) delMut.mutate(s.supplier_id); }}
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
