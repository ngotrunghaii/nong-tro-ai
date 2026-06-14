import React from 'react';
import { ArrowRight } from 'lucide-react';

const CROPS = [
  { name: 'Sầu riêng',  stage: 'Chuẩn bị ra hoa', pct: 68, color: '#10b981', track: '#d1fae5', label: 'emerald' },
  { name: 'Lúa hè thu', stage: 'Làm đòng',         pct: 85, color: '#3b82f6', track: '#dbeafe', label: 'blue'    },
  { name: 'Mì / sắn',   stage: 'Đang phát triển',  pct: 45, color: '#f59e0b', track: '#fef3c7', label: 'amber'   },
];

export default function CropProgressPanel() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">MÙA VỤ</p>
          <h2 className="text-base font-extrabold text-slate-800">Tình hình cây trồng</h2>
        </div>
        <button className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors">
          Chi tiết <ArrowRight size={13} />
        </button>
      </div>
      <div className="px-6 py-5 space-y-5">
        {CROPS.map((crop) => (
          <div key={crop.name}>
            <div className="flex justify-between items-baseline mb-2">
              <div>
                <span className="text-sm font-bold text-slate-800">{crop.name}</span>
                <span className="ml-2 text-[11px] text-slate-500">{crop.stage}</span>
              </div>
              <span className="text-sm font-extrabold text-slate-700">{crop.pct}%</span>
            </div>
            {/* Custom progress bar */}
            <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: crop.track }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${crop.pct}%`, backgroundColor: crop.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
