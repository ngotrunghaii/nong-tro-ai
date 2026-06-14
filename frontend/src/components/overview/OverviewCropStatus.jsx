import React from 'react';
import { ArrowRight } from 'lucide-react';

const CROPS = [
  {
    name: 'Sầu riêng',
    stage: 'Ra hoa',
    pct: 68,
    barColor: '#10b981',
    bgColor: '#d1fae5',
    // Gradient circle representing durian tree canopy
    avatarGrad: 'from-emerald-600 to-emerald-400',
    emoji: '🌳',
  },
  {
    name: 'Lúa',
    stage: 'Làm đòng',
    pct: 85,
    barColor: '#3b82f6',
    bgColor: '#dbeafe',
    avatarGrad: 'from-blue-500 to-cyan-400',
    emoji: '🌾',
  },
  {
    name: 'Mì / Sắn',
    stage: 'Phát triển',
    pct: 45,
    barColor: '#f59e0b',
    bgColor: '#fef3c7',
    avatarGrad: 'from-amber-500 to-yellow-400',
    emoji: '🌿',
  },
];

export default function OverviewCropStatus() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
        <p className="text-[11px] font-black uppercase tracking-widest text-slate-700">Tình hình cây trồng</p>
        <button className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors">
          Xem chi tiết <ArrowRight size={13} />
        </button>
      </div>
      <div className="px-6 py-5 space-y-5">
        {CROPS.map((crop) => (
          <div key={crop.name} className="flex items-center gap-4">
            {/* Circular avatar */}
            <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${crop.avatarGrad} flex items-center justify-center shrink-0 shadow-sm text-lg`}>
              {crop.emoji}
            </div>

            {/* Info + progress */}
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-1.5">
                <div>
                  <span className="text-sm font-extrabold text-slate-800">{crop.name}</span>
                  <span className="text-[11px] text-slate-500 ml-2">{crop.stage}</span>
                </div>
                <span className="text-sm font-black text-slate-700 ml-2">{crop.pct}%</span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: crop.bgColor }}>
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${crop.pct}%`, backgroundColor: crop.barColor }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
