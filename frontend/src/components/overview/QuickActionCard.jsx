import React from 'react';

const ACCENT = {
  emerald: 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100 text-emerald-700',
  amber:   'bg-amber-50 border-amber-200 hover:bg-amber-100 text-amber-700',
  blue:    'bg-blue-50 border-blue-200 hover:bg-blue-100 text-blue-700',
  purple:  'bg-purple-50 border-purple-200 hover:bg-purple-100 text-purple-700',
};

const ICON_BG = {
  emerald: 'bg-emerald-100 text-emerald-600',
  amber:   'bg-amber-100 text-amber-600',
  blue:    'bg-blue-100 text-blue-600',
  purple:  'bg-purple-100 text-purple-600',
};

export default function QuickActionCard({ icon: Icon, label, description, accent = 'emerald' }) {
  return (
    <button
      className={`group w-full text-left rounded-2xl border p-5 transition-all shadow-sm hover:shadow-md cursor-pointer ${ACCENT[accent] || ACCENT.emerald}`}
    >
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 ${ICON_BG[accent] || ICON_BG.emerald}`}>
        <Icon size={22} />
      </div>
      <p className="text-sm font-bold text-slate-800 mb-1 group-hover:text-slate-900">{label}</p>
      {description && (
        <p className="text-xs text-slate-500 leading-snug">{description}</p>
      )}
    </button>
  );
}
