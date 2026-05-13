import { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "blue" | "amber" | "purple" | "gradient";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
}

const variants: Record<Variant, string> = {
  primary:   "bg-emerald-500 hover:bg-emerald-400 text-white shadow-sm shadow-emerald-900/60 disabled:bg-emerald-900/50 disabled:text-emerald-700",
  gradient:  "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white shadow-md shadow-emerald-900/50 disabled:opacity-50",
  blue:      "bg-blue-500 hover:bg-blue-400 text-white shadow-sm shadow-blue-900/60 disabled:bg-blue-900/50 disabled:text-blue-700",
  amber:     "bg-amber-500 hover:bg-amber-400 text-white shadow-sm shadow-amber-900/60 disabled:bg-amber-900/50 disabled:text-amber-700",
  purple:    "bg-purple-500 hover:bg-purple-400 text-white shadow-sm shadow-purple-900/60 disabled:bg-purple-900/50 disabled:text-purple-700",
  secondary: "bg-slate-700 hover:bg-slate-600 text-slate-100 border border-slate-600 hover:border-slate-500",
  danger:    "bg-red-900/30 hover:bg-red-900/60 text-red-400 border border-red-800 hover:text-red-300",
  ghost:     "bg-transparent hover:bg-slate-700 text-slate-300 hover:text-slate-100",
};

const sizes = {
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-6 py-3 text-sm rounded-xl gap-2 font-bold",
};

export default function Button({
  variant = "primary",
  size = "md",
  icon,
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center font-semibold transition-all duration-150
        active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100
        ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </button>
  );
}
