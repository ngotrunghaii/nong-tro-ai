import React from 'react';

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
      className="bg-white overflow-hidden flex flex-col rounded-2xl border border-slate-200/80 shadow-xs transition-all hover:shadow-sm"
      style={{ borderLeftWidth: 3, borderLeftColor: cfg.sparkColor }}
    >
      <div className="p-3 sm:p-4 md:p-5 flex-1 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2 mb-2 sm:mb-3">
          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 truncate">
            {title}
          </p>
          <div className={`w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-xl flex items-center justify-center ${cfg.icon} shrink-0`}>
            <Icon size={16} />
          </div>
        </div>

        <div>
          <p className="text-base sm:text-xl md:text-2xl font-black text-slate-900 leading-tight tracking-tight truncate" title={value}>
            {value}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-400 mt-1 truncate">
            {subtext}
          </p>
        </div>

        {trend && (
          <p className={`mt-1.5 text-[11px] font-bold flex items-center gap-1 ${trend.positive ? 'text-emerald-600' : 'text-red-500'}`}>
            <span>{trend.positive ? '↑' : '↓'}</span>
            {trend.text}
          </p>
        )}
      </div>

      {/* Sparkline at bottom */}
      <div className="px-1 opacity-70 mt-auto">
        <Sparkline color={cfg.sparkColor} positive={cfg.positive} />
      </div>
    </div>
  );
}
