import React from 'react';
import { CloudRain, Wallet, Microscope, ArrowRight } from 'lucide-react';

const ACTIVITIES = [
  {
    id: 1,
    type: 'Tưới nước',
    color: 'blue',
    title: 'Tưới nước vườn sầu riêng',
    detail: 'Vườn sầu riêng chính — Tây Ninh',
    time: '08:30 hôm nay',
    cost: null,
    Icon: CloudRain,
  },
  {
    id: 2,
    type: 'Chi phí',
    color: 'emerald',
    title: 'Bón phân NPK ruộng lúa vụ hè thu',
    detail: 'Ruộng lúa vụ hè thu — 50kg NPK',
    time: 'Hôm qua, 14:00',
    cost: '2.500.000 ₫',
    Icon: Wallet,
  },
  {
    id: 3,
    type: 'Chẩn đoán AI',
    color: 'red',
    title: 'Phát hiện sâu đục thân',
    detail: 'Ruộng lúa vụ hè thu — kết quả AI lưu lại',
    time: '12/06/2026',
    cost: null,
    Icon: Microscope,
  },
];

const COLOR = {
  blue:    { dot: 'bg-blue-500',    badge: 'bg-blue-100 text-blue-700',    icon: 'bg-blue-50 text-blue-600 border border-blue-100'    },
  emerald: { dot: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-700', icon: 'bg-emerald-50 text-emerald-600 border border-emerald-100' },
  red:     { dot: 'bg-red-500',     badge: 'bg-red-100 text-red-700',      icon: 'bg-red-50 text-red-600 border border-red-100'       },
};

export default function RecentActivityTimeline() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">NHẬT KÝ</p>
          <h2 className="text-base font-extrabold text-slate-800">Hoạt động gần đây</h2>
        </div>
        <button className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors">
          Xem tất cả <ArrowRight size={13} />
        </button>
      </div>

      <div className="px-6 py-4">
        <div className="relative">
          {/* Vertical connecting line */}
          <div className="absolute left-[19px] top-4 bottom-4 w-px bg-slate-100"></div>

          <div className="space-y-5">
            {ACTIVITIES.map((act, idx) => {
              const { dot, badge, icon: iconStyle } = COLOR[act.color] || COLOR.blue;
              return (
                <div key={act.id} className="flex items-start gap-4 group">
                  {/* Timeline node */}
                  <div className="relative z-10 shrink-0 flex flex-col items-center mt-1">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconStyle} shadow-sm`}>
                      <act.Icon size={18} />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 pb-5 border-b border-slate-50 last:border-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3 mb-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide ${badge}`}>
                          {act.type}
                        </span>
                        <p className="text-sm font-bold text-slate-800 leading-tight">{act.title}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0 mt-0.5">{act.time}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{act.detail}</p>
                    {act.cost && (
                      <div className="mt-1.5 inline-flex items-center gap-1 bg-slate-50 text-slate-700 text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-100">
                        {act.cost}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
