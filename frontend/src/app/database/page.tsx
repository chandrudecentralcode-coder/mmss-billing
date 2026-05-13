"use client";

import { useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Database, Download, Upload, FileJson, HardDrive, RefreshCw,
  CheckCircle2, AlertTriangle, Package, Receipt, ShoppingBag,
  Users, FileText, Layers, ShieldCheck, Info,
} from "lucide-react";
import { getDbStats, getDbExportSqliteUrl, getDbExportJsonUrl, importDbSqlite, importDbJson } from "@/lib/api";
import Card from "@/components/shared/Card";
import Button from "@/components/shared/Button";

interface MsgEntry { type: "success" | "error" | "info"; text: string }

const TABLE_ICONS: Record<string, React.ReactNode> = {
  products:      <Package size={14} className="text-emerald-400" />,
  bills:         <Receipt size={14} className="text-blue-400" />,
  bill_items:    <FileText size={14} className="text-blue-300" />,
  purchases:     <ShoppingBag size={14} className="text-purple-400" />,
  purchase_items:<Layers size={14} className="text-purple-300" />,
  suppliers:     <Users size={14} className="text-amber-400" />,
};

const TABLE_COLORS: Record<string, string> = {
  products:      "from-emerald-900/60 border-emerald-800/50 text-emerald-300",
  bills:         "from-blue-900/60 border-blue-800/50 text-blue-300",
  bill_items:    "from-blue-900/40 border-blue-800/30 text-blue-300",
  purchases:     "from-purple-900/60 border-purple-800/50 text-purple-300",
  purchase_items:"from-purple-900/40 border-purple-800/30 text-purple-300",
  suppliers:     "from-amber-900/60 border-amber-800/50 text-amber-300",
};

export default function DatabasePage() {
  const qc = useQueryClient();
  const sqliteRef = useRef<HTMLInputElement>(null);
  const jsonRef   = useRef<HTMLInputElement>(null);

  const [importing, setImporting] = useState(false);
  const [msg, setMsg] = useState<MsgEntry | null>(null);
  const [confirmPending, setConfirmPending] = useState<File | null>(null);

  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ["db-stats"],
    queryFn: getDbStats,
    staleTime: 10_000,
  });

  const showMsg = (type: MsgEntry["type"], text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 6000);
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>, mode: "sqlite" | "json") => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (mode === "sqlite") {
      setConfirmPending(file);
    } else {
      doImportJson(file);
    }
    e.target.value = "";
  };

  const doImportSqlite = async () => {
    if (!confirmPending) return;
    setImporting(true);
    try {
      const res = await importDbSqlite(confirmPending);
      showMsg("success", `${res.message} Backup: ${res.backup_file}`);
      qc.invalidateQueries();
      refetch();
    } catch {
      showMsg("error", "Import failed. Check the file and try again.");
    } finally {
      setImporting(false);
      setConfirmPending(null);
    }
  };

  const doImportJson = async (file: File) => {
    setImporting(true);
    try {
      const res = await importDbJson(file);
      showMsg("success", `${res.message} Inserted: ${res.inserted.products ?? 0} products, ${res.inserted.suppliers ?? 0} suppliers.`);
      qc.invalidateQueries();
      refetch();
    } catch {
      showMsg("error", "JSON import failed. Make sure it's a valid MMSS export file.");
    } finally {
      setImporting(false);
    }
  };

  const totalRecords = stats ? Object.values(stats.records).reduce((a, b) => a + b, 0) : 0;

  return (
    <div className="space-y-6">

      {/* Header banner */}
      <div className="bg-gradient-to-r from-indigo-700 via-violet-700 to-purple-700 rounded-2xl px-6 py-5 flex items-center justify-between shadow-xl shadow-purple-900/50 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-48 h-full opacity-10 pointer-events-none">
          <div className="absolute right-10 top-2 w-28 h-28 rounded-full bg-white" />
          <div className="absolute right-0 bottom-0 w-20 h-20 rounded-full bg-white" />
        </div>
        <div className="flex items-center gap-4 relative">
          <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm border border-white/20">
            <Database size={26} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tight">Database Management</h1>
            <p className="text-purple-100 text-xs mt-0.5">Backup, export, and restore your billing database</p>
          </div>
        </div>
        <div className="relative flex items-center gap-3">
          {stats && (
            <div className="text-right">
              <p className="text-white/60 text-xs">Database size</p>
              <p className="text-white font-black text-lg">{stats.file_size_kb} KB</p>
            </div>
          )}
          <button onClick={() => refetch()}
            className="p-2 bg-white/15 hover:bg-white/25 rounded-xl border border-white/20 transition-colors">
            <RefreshCw size={16} className="text-white" />
          </button>
        </div>
      </div>

      {/* Status message */}
      {msg && (
        <div className={`flex items-start gap-3 px-5 py-4 rounded-2xl border font-medium text-sm ${
          msg.type === "success" ? "bg-emerald-900/30 border-emerald-700 text-emerald-300" :
          msg.type === "error"   ? "bg-red-900/30 border-red-700 text-red-300" :
          "bg-blue-900/30 border-blue-700 text-blue-300"
        }`}>
          {msg.type === "success" ? <CheckCircle2 size={18} className="shrink-0 mt-0.5" /> :
           msg.type === "error"   ? <AlertTriangle size={18} className="shrink-0 mt-0.5" /> :
           <Info size={18} className="shrink-0 mt-0.5" />}
          {msg.text}
        </div>
      )}

      {/* DB stats */}
      <Card title="Database Overview" accent="purple">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : stats ? (
          <div className="space-y-4">
            {/* Meta info */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-gradient-to-br from-purple-900/50 to-slate-800 border border-purple-700/40 rounded-xl p-4">
                <p className="text-xs text-slate-400 font-medium mb-1">File Size</p>
                <p className="text-purple-300 font-black text-2xl">{stats.file_size_kb} <span className="text-sm font-semibold">KB</span></p>
                <p className="text-xs text-slate-500 mt-1">{stats.file_size_bytes.toLocaleString()} bytes</p>
              </div>
              <div className="bg-gradient-to-br from-indigo-900/50 to-slate-800 border border-indigo-700/40 rounded-xl p-4">
                <p className="text-xs text-slate-400 font-medium mb-1">Total Records</p>
                <p className="text-indigo-300 font-black text-2xl">{totalRecords.toLocaleString()}</p>
                <p className="text-xs text-slate-500 mt-1">across all tables</p>
              </div>
              <div className="bg-gradient-to-br from-violet-900/50 to-slate-800 border border-violet-700/40 rounded-xl p-4">
                <p className="text-xs text-slate-400 font-medium mb-1">Last Modified</p>
                <p className="text-violet-300 font-bold text-sm leading-snug">{stats.last_modified}</p>
                <p className="text-xs text-slate-500 mt-1">local server time</p>
              </div>
            </div>

            {/* Table record counts */}
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">Table Record Counts</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {Object.entries(stats.records).map(([table, count]) => (
                  <div key={table}
                    className={`bg-gradient-to-br ${TABLE_COLORS[table] ?? "from-slate-800 border-slate-700 text-slate-300"} to-slate-800 border rounded-xl px-4 py-3 flex items-center gap-3`}>
                    <div className="p-1.5 bg-slate-900/50 rounded-lg">
                      {TABLE_ICONS[table] ?? <Database size={14} className="text-slate-400" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-300 capitalize">{table.replace(/_/g, " ")}</p>
                      <p className="font-black text-lg leading-tight">{count.toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-slate-400 text-sm py-4">Could not load database stats.</p>
        )}
      </Card>

      {/* Export */}
      <Card title="Export / Backup" accent="green">
        <div className="grid grid-cols-2 gap-4">
          {/* SQLite export */}
          <div className="bg-gradient-to-br from-emerald-900/30 to-slate-800 border border-emerald-700/40 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 bg-emerald-500/20 rounded-xl">
                <HardDrive size={20} className="text-emerald-400" />
              </div>
              <div>
                <p className="font-bold text-slate-100 text-sm">SQLite Database</p>
                <p className="text-xs text-slate-400">Full backup — all tables included</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Downloads the raw <code className="bg-slate-700 px-1 py-0.5 rounded text-emerald-300">.db</code> file.
              Use this to fully restore on any machine or as a complete snapshot backup.
            </p>
            <a href={getDbExportSqliteUrl()} download
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 shadow-md shadow-emerald-900/50 w-full justify-center">
              <Download size={15} /> Download .db Backup
            </a>
          </div>

          {/* JSON export */}
          <div className="bg-gradient-to-br from-blue-900/30 to-slate-800 border border-blue-700/40 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 bg-blue-500/20 rounded-xl">
                <FileJson size={20} className="text-blue-400" />
              </div>
              <div>
                <p className="font-bold text-slate-100 text-sm">JSON Data Export</p>
                <p className="text-xs text-slate-400">Human-readable — open in any editor</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Exports all data as a structured <code className="bg-slate-700 px-1 py-0.5 rounded text-blue-300">.json</code> file.
              Great for inspection, migration to another system, or selective restore.
            </p>
            <a href={getDbExportJsonUrl()} download
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 shadow-md shadow-blue-900/50 w-full justify-center">
              <Download size={15} /> Download .json Export
            </a>
          </div>
        </div>
      </Card>

      {/* Import / Restore */}
      <Card title="Import / Restore" accent="amber">
        <div className="flex items-start gap-3 mb-4 bg-amber-900/20 border border-amber-700/40 rounded-xl px-4 py-3">
          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-300 leading-relaxed">
            <strong>SQLite import</strong> replaces the entire database — a automatic backup is created first.
            <strong> JSON import</strong> only adds new products and suppliers; existing records and all history are preserved.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* SQLite import */}
          <div className="bg-gradient-to-br from-red-900/20 to-slate-800 border border-red-700/40 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 bg-red-500/20 rounded-xl">
                <HardDrive size={20} className="text-red-400" />
              </div>
              <div>
                <p className="font-bold text-slate-100 text-sm">Restore from .db</p>
                <p className="text-xs text-red-400 font-semibold">Replaces all data</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Upload a previously exported <code className="bg-slate-700 px-1 py-0.5 rounded text-red-300">.db</code> file
              to fully restore the database. Current DB is backed up automatically before replacement.
            </p>
            <input ref={sqliteRef} type="file" accept=".db" className="hidden"
              onChange={(e) => handleFileSelected(e, "sqlite")} />
            <button onClick={() => sqliteRef.current?.click()}
              className="inline-flex items-center gap-2 bg-red-900/50 hover:bg-red-900/80 border border-red-700 text-red-300 hover:text-red-200 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 w-full justify-center">
              <Upload size={15} /> Upload .db File
            </button>
          </div>

          {/* JSON import */}
          <div className="bg-gradient-to-br from-purple-900/20 to-slate-800 border border-purple-700/40 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 bg-purple-500/20 rounded-xl">
                <FileJson size={20} className="text-purple-400" />
              </div>
              <div>
                <p className="font-bold text-slate-100 text-sm">Import from JSON</p>
                <p className="text-xs text-emerald-400 font-semibold">Safe merge — no data lost</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Upload a previously exported <code className="bg-slate-700 px-1 py-0.5 rounded text-purple-300">.json</code> file.
              New products and suppliers are added; existing records and all bill/purchase history are untouched.
            </p>
            <input ref={jsonRef} type="file" accept=".json" className="hidden"
              onChange={(e) => handleFileSelected(e, "json")} disabled={importing} />
            <button onClick={() => jsonRef.current?.click()} disabled={importing}
              className="inline-flex items-center gap-2 bg-purple-900/50 hover:bg-purple-900/80 border border-purple-700 text-purple-300 hover:text-purple-200 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 w-full justify-center disabled:opacity-50 disabled:cursor-not-allowed">
              {importing ? <><RefreshCw size={15} className="animate-spin" /> Importing…</> : <><Upload size={15} /> Upload .json File</>}
            </button>
          </div>
        </div>
      </Card>

      {/* SQLite restore confirmation dialog */}
      {confirmPending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-red-700/60 rounded-2xl shadow-2xl w-[420px] p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-500/20 rounded-xl">
                <AlertTriangle size={22} className="text-red-400" />
              </div>
              <div>
                <h2 className="font-black text-white text-base">Confirm Database Restore</h2>
                <p className="text-xs text-red-400 mt-0.5">This will replace ALL current data</p>
              </div>
            </div>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-sm text-slate-300 space-y-1.5">
              <p><span className="text-slate-400">File:</span> <span className="font-semibold text-slate-100">{confirmPending.name}</span></p>
              <p><span className="text-slate-400">Size:</span> <span className="font-semibold">{(confirmPending.size / 1024).toFixed(1)} KB</span></p>
            </div>
            <div className="flex items-center gap-2 bg-amber-900/20 border border-amber-700/40 rounded-xl px-3 py-2.5">
              <ShieldCheck size={14} className="text-amber-400 shrink-0" />
              <p className="text-xs text-amber-300">A backup of the current database will be saved automatically before replacing.</p>
            </div>
            <div className="flex gap-3 pt-1">
              <button onClick={() => { setConfirmPending(null); }}
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-100 text-sm font-semibold transition-colors">
                Cancel
              </button>
              <button onClick={doImportSqlite} disabled={importing}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
                {importing ? "Restoring…" : "Yes, Restore Database"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info footer */}
      <div className="flex items-start gap-3 bg-slate-800/60 border border-slate-700/60 rounded-2xl px-5 py-4">
        <Info size={15} className="text-slate-500 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-500 leading-relaxed">
          Database backups are stored in <code className="bg-slate-700 px-1 rounded text-slate-300">db_backups/</code> on the server.
          The SQLite file is located at the project root as <code className="bg-slate-700 px-1 rounded text-slate-300">billing_software.db</code>.
          Run a regular .db export to keep an off-site copy.
        </p>
      </div>
    </div>
  );
}
