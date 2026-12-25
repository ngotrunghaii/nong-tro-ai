import { longNumberClass } from '../../utils/formatUtils';

const ACCENT_CONFIG = {
  emerald: { icon: 'bg-emerald-50 text-emerald-600', color: '#10b981' },
  blue:    { icon: 'bg-blue-50 text-blue-600', color: '#3b82f6' },
  amber:   { icon: 'bg-amber-50 text-amber-600', color: '#f59e0b' },
  red:     { icon: 'bg-red-50 text-red-600', color: '#ef4444' },
};

export default function OverviewStatCard({ title, value, subtext, icon: Icon, accent = 'emerald', trend }) {
  const cfg = ACCENT_CONFIG[accent] || ACCENT_CONFIG.emerald;

  return (
    <div
      className="overview-stat min-w-0 bg-white flex flex-col justify-between rounded-2xl border border-slate-200/80 shadow-xs transition-all hover:shadow-sm min-h-[120px] sm:min-h-[135px]"
      style={{ borderLeftWidth: 3, borderLeftColor: cfg.color }}
    >
      <div className="p-3 sm:p-3.5 md:p-4 flex-1 flex flex-col justify-between">
        <div className="flex items-center gap-2 mb-2">
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${cfg.icon} shrink-0`}>
            <Icon size={18} />
          </div>
          <p className="min-w-0 text-xs font-semibold text-slate-600 leading-snug">
            {title}
          </p>
        </div>

        <div>
          <p className={`overview-stat-value ${longNumberClass(value, 'text-lg md:text-xl')} font-extrabold text-slate-900 leading-snug tracking-tight tabular-nums [overflow-wrap:anywhere]`} title={value}>
            {value}
          </p>
          <p className="text-xs text-slate-500 mt-1 [overflow-wrap:anywhere]">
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

    </div>
  );
}
