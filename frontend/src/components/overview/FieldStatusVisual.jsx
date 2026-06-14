import React from 'react';

// Geometric field grid visual — minimal, professional, no cartoons
export default function FieldStatusVisual() {
  const fields = [
    { label: 'Sầu riêng', color: '#10b981', pct: 68, stage: 'Ra hoa' },
    { label: 'Lúa',       color: '#3b82f6', pct: 85, stage: 'Làm đòng' },
    { label: 'Mì',        color: '#f59e0b', pct: 45, stage: 'Phát triển' },
  ];

  return (
    <div className="bg-slate-800 rounded-xl p-5 h-full flex flex-col justify-between min-h-[140px]">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Trạng thái khu vực</p>
      <div className="flex flex-col gap-3 flex-1 justify-center">
        {fields.map((f) => (
          <div key={f.label}>
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-semibold text-slate-200">{f.label}</span>
              <span className="text-[10px] text-slate-400">{f.stage} · {f.pct}%</span>
            </div>
            <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${f.pct}%`, backgroundColor: f.color }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 pt-3 border-t border-slate-700 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block"></span>
        <span className="text-[10px] font-semibold text-slate-400 tracking-wide">HỆ THỐNG HOẠT ĐỘNG</span>
      </div>
    </div>
  );
}
