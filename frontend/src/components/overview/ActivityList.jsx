import React from 'react';
import { CloudRain, Wallet, Bug, ArrowRight } from 'lucide-react';

const ACTIVITIES = [
  {
    id: 1,
    type: 'Tưới nước',
    typeVariant: 'blue',
    title: 'Tưới nước vườn sầu riêng',
    location: 'Vườn sầu riêng chính',
    time: '08:30 hôm nay',
    cost: null,
    icon: CloudRain,
  },
  {
    id: 2,
    type: 'Chi phí',
    typeVariant: 'emerald',
    title: 'Mua phân bón NPK',
    location: 'Ruộng lúa vụ hè thu',
    time: 'Hôm qua, 14:00',
    cost: '2.500.000 ₫',
    icon: Wallet,
  },
  {
    id: 3,
    type: 'Chẩn đoán',
    typeVariant: 'red',
    title: 'Phát hiện sâu đục thân',
    location: 'Ruộng lúa vụ hè thu',
    time: '12/06/2026',
    cost: null,
    icon: Bug,
  },
];

const BADGE_STYLES = {
  blue:    'bg-blue-100 text-blue-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  red:     'bg-red-100 text-red-700',
  default: 'bg-slate-100 text-slate-600',
};

export default function ActivityList() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
        <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Hoạt động gần đây</h2>
        <button className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center transition-colors">
          Xem tất cả <ArrowRight size={14} className="ml-1" />
        </button>
      </div>
      <div className="divide-y divide-slate-100">
        {ACTIVITIES.map((act) => {
          const Icon = act.icon;
          const badgeStyle = BADGE_STYLES[act.typeVariant] || BADGE_STYLES.default;
          return (
            <div key={act.id} className="flex items-start gap-4 px-6 py-4 hover:bg-slate-50/60 transition-colors group">
              {/* Timeline dot + icon */}
              <div className="flex flex-col items-center shrink-0 mt-0.5">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                  act.typeVariant === 'red' ? 'bg-red-50 border-red-100 text-red-500' :
                  act.typeVariant === 'blue' ? 'bg-blue-50 border-blue-100 text-blue-500' :
                  'bg-emerald-50 border-emerald-100 text-emerald-500'
                }`}>
                  <Icon size={16} />
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${badgeStyle}`}>
                    {act.type}
                  </span>
                  <p className="text-sm font-semibold text-slate-800 truncate">{act.title}</p>
                </div>
                <p className="text-xs text-slate-500">{act.location}</p>
              </div>

              {/* Right metadata */}
              <div className="shrink-0 text-right">
                <p className="text-[11px] text-slate-400 whitespace-nowrap">{act.time}</p>
                {act.cost && (
                  <p className="text-xs font-semibold text-slate-700 mt-1">{act.cost}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
