// Simple sparkline SVG
function Sparkline({ color, positive = true }) {
  const points = positive
    ? '0,24 20,20 40,22 60,16 80,18 100,12 120,10 140,8 160,6'
    : '0,6 20,10 40,8 60,14 80,12 100,16 120,18 140,22 160,24';

  const fillPoints = `${points} 160,32 0,32`;

  return (
    <svg viewBox="0 0 160 32" fill="none" className="w-full h-5 sm:h-6" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`sparkFill-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon points={fillPoints} fill={`url(#sparkFill-${color})`} />
      <polyline points={points} stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const ACCENT_CONFIG = {
  emerald: { border: 'border-l-emerald-500', icon: 'bg-emerald-50 text-emerald-600', sparkColor: '#10b981', positive: true },
  blue:    { border: 'border-l-blue-500',    icon: 'bg-blue-50 text-blue-600',       sparkColor: '#3b82f6', positive: true },
  amber:   { border: 'border-l-amber-500',   icon: 'bg-amber-50 text-amber-600',     sparkColor: '#f59e0b', positive: false },
  red:     { border: 'border-l-red-500',     icon: 'bg-red-50 text-red-600',         sparkColor: '#ef4444', positive: false },
};

export default function OverviewStatCard({ title, value, subtext, icon: Icon, accent = 'emerald', trend }) {
  const cfg = ACCENT_CONFIG[accent] || ACCENT_CONFIG.emerald;

  return (
    <div
      className="bg-white overflow-hidden flex flex-col justify-between rounded-2xl border border-slate-200/80 shadow-xs transition-all hover:shadow-sm min-h-[120px] sm:min-h-[135px]"
      style={{ borderLeftWidth: 3, borderLeftColor: cfg.sparkColor }}
    >
      <div className="p-2.5 sm:p-3.5 md:p-4 flex-1 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-2">
          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 truncate">
            {title}
          </p>
          <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl flex items-center justify-center ${cfg.icon} shrink-0`}>
            <Icon size={14} className="sm:w-4 sm:h-4" />
          </div>
        </div>

        <div>
          <p className="text-sm sm:text-lg md:text-xl font-black text-slate-900 leading-tight tracking-tight truncate" title={value}>
            {value}
          </p>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 sm:mt-1 truncate">
            {subtext}
          </p>
        </div>

        {trend && (
          <p className={`mt-1 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 ${trend.positive ? 'text-emerald-600' : 'text-red-500'}`}>
            <span>{trend.positive ? '↑' : '↓'}</span>
            {trend.text}
          </p>
        )}
      </div>

      {/* Sparkline at bottom */}
      <div className="px-1 opacity-60 mt-auto shrink-0">
        <Sparkline color={cfg.sparkColor} positive={cfg.positive} />
      </div>
    </div>
  );
}
