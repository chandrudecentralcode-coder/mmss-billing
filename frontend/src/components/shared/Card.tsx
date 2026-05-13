interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  action?: React.ReactNode;
  accent?: "green" | "blue" | "amber" | "red" | "purple";
  noPad?: boolean;
}

const accentColors = {
  green:  "border-l-emerald-500",
  blue:   "border-l-blue-500",
  amber:  "border-l-amber-500",
  red:    "border-l-red-500",
  purple: "border-l-purple-500",
};

export default function Card({ children, className = "", title, action, accent, noPad }: CardProps) {
  return (
    <div className={`bg-slate-800 rounded-2xl border border-slate-700 shadow-sm hover:shadow-md hover:border-slate-600 transition-all duration-200 ${accent ? `border-l-2 ${accentColors[accent]}` : ""} ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-700/80">
          {title && (
            <h2 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              {accent && <span className={`w-1 h-4 rounded-full ${accent === "green" ? "bg-emerald-500" : accent === "blue" ? "bg-blue-500" : accent === "amber" ? "bg-amber-500" : accent === "red" ? "bg-red-500" : "bg-purple-500"}`} />}
              {title}
            </h2>
          )}
          {action && <div>{action}</div>}
        </div>
      )}
      <div className={noPad ? "" : "p-5"}>{children}</div>
    </div>
  );
}
