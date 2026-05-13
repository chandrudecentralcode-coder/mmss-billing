import { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
  accent?: "blue" | "green" | "amber";
}

const accentRing: Record<string, string> = {
  blue:  "focus:ring-blue-500/30 focus:border-blue-500",
  green: "focus:ring-emerald-500/30 focus:border-emerald-500",
  amber: "focus:ring-amber-500/30 focus:border-amber-500",
};

export default function Input({ label, className = "", icon, accent = "green", ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">{label}</label>
      )}
      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
            {icon}
          </span>
        )}
        <input
          className={`w-full border border-slate-700 rounded-xl ${icon ? "pl-9" : "px-3"} pr-3 py-2.5 text-sm text-slate-100 bg-slate-900
            placeholder:text-slate-500 focus:outline-none focus:ring-2 ${accentRing[accent]}
            hover:border-slate-600 transition-all duration-150 ${className}`}
          {...props}
        />
      </div>
    </div>
  );
}
