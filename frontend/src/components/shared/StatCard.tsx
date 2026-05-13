interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  color?: "green" | "blue" | "red" | "amber" | "purple" | "cyan";
  icon?: React.ReactNode;
  trend?: { value: string; up: boolean };
}

const themes = {
  green:  { wrap: "from-emerald-600/90 to-emerald-800/90 shadow-emerald-900/40", icon: "bg-white/15", sub: "text-emerald-200", bar: "bg-emerald-300/40" },
  blue:   { wrap: "from-blue-600/90 to-blue-800/90 shadow-blue-900/40",          icon: "bg-white/15", sub: "text-blue-200",    bar: "bg-blue-300/40" },
  red:    { wrap: "from-red-500/90 to-red-700/90 shadow-red-900/40",             icon: "bg-white/15", sub: "text-red-200",     bar: "bg-red-300/40" },
  amber:  { wrap: "from-amber-500/90 to-amber-700/90 shadow-amber-900/40",       icon: "bg-white/15", sub: "text-amber-200",   bar: "bg-amber-300/40" },
  purple: { wrap: "from-purple-600/90 to-purple-800/90 shadow-purple-900/40",    icon: "bg-white/15", sub: "text-purple-200",  bar: "bg-purple-300/40" },
  cyan:   { wrap: "from-cyan-600/90 to-cyan-800/90 shadow-cyan-900/40",          icon: "bg-white/15", sub: "text-cyan-200",    bar: "bg-cyan-300/40" },
};

export default function StatCard({ label, value, sub, color = "green", icon, trend }: StatCardProps) {
  const t = themes[color];
  return (
    <div className={`bg-gradient-to-br ${t.wrap} rounded-2xl p-5 text-white shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-200 overflow-hidden relative`}>
      {/* Decorative circle */}
      <div className="absolute -right-4 -top-4 w-20 h-20 rounded-full bg-white/5 pointer-events-none" />
      <div className="absolute -right-1 -bottom-6 w-14 h-14 rounded-full bg-white/5 pointer-events-none" />

      <div className="relative">
        <div className="flex items-start justify-between mb-3">
          <p className="text-xs font-semibold text-white/80 tracking-wider uppercase leading-tight">{label}</p>
          {icon && (
            <div className={`${t.icon} p-2 rounded-xl backdrop-blur-sm border border-white/10`}>
              {icon}
            </div>
          )}
        </div>
        <p className="text-3xl font-black tracking-tight leading-none">{value}</p>
        <div className="flex items-center justify-between mt-2">
          {sub && <p className={`text-xs ${t.sub} font-medium`}>{sub}</p>}
          {trend && (
            <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${trend.up ? "bg-white/20 text-white" : "bg-black/20 text-white/70"}`}>
              {trend.up ? "▲" : "▼"} {trend.value}
            </span>
          )}
        </div>
      </div>

      {/* Bottom accent bar */}
      <div className={`absolute bottom-0 left-0 right-0 h-1 ${t.bar}`} />
    </div>
  );
}
