import React from 'react';

// Simple sparkline SVG — no extra chart library
function Sparkline({ color, positive = true }) {
  const points = positive
    ? '0,28 20,24 40,26 60,20 80,22 100,16 120,14 140,10 160,8'
    : '0,8 20,12 40,10 60,16 80,14 100,20 120,22 140,26 160,28';

  const fillPoints = `${points} 160,40 0,40`;

  return (
    <svg viewBox="0 0 160 40" fill="none" className="w-full h-8" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`sparkFill-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25"/>
          <stop offset="100%" stopColor={color} stopOpacity="0.02"/>
        </linearGradient>
      </defs>
      <polygon points={fillPoints} fill={`url(#sparkFill-${color})`}/>
      <polyline points={points} stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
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
  const cfg = ACCENT_CONFIG[accent];

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 border-l-4 ${cfg.border} shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col`}>
      <div className="px-5 pt-5 pb-3 flex-1">
        <div className="flex items-start justify-between mb-3">
          <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">{title}</p>
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${cfg.icon} shrink-0`}>
            <Icon size={18} />
          </div>
        </div>
        <p className="text-3xl font-black text-slate-900 leading-none tracking-tight mb-1.5">{value}</p>
        <p className="text-xs text-slate-500">{subtext}</p>
        {trend && (
          <p className={`mt-2 text-xs font-bold flex items-center gap-1 ${trend.positive ? 'text-emerald-600' : 'text-red-500'}`}>
            <span>{trend.positive ? '↑' : '↑'}</span>
            {trend.text}
          </p>
        )}
      </div>
      {/* Sparkline at bottom */}
      <div className="px-2 pb-0 mt-auto opacity-80">
        <Sparkline color={cfg.sparkColor} positive={cfg.positive} />
      </div>
    </div>
  );
}
