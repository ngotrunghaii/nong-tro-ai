import React from 'react';

export default function ActionCard({ icon: Icon, label, description, accentColor = 'emerald' }) {
  const colorMap = {
    emerald: { bg: 'hover:border-emerald-300 hover:bg-emerald-50', icon: 'bg-emerald-100 text-emerald-600', text: 'group-hover:text-emerald-700' },
    blue:    { bg: 'hover:border-blue-300 hover:bg-blue-50',       icon: 'bg-blue-100 text-blue-600',       text: 'group-hover:text-blue-700'    },
    amber:   { bg: 'hover:border-amber-300 hover:bg-amber-50',     icon: 'bg-amber-100 text-amber-600',     text: 'group-hover:text-amber-700'   },
    purple:  { bg: 'hover:border-purple-300 hover:bg-purple-50',   icon: 'bg-purple-100 text-purple-600',   text: 'group-hover:text-purple-700'  },
  };

  const styles = colorMap[accentColor] || colorMap.emerald;

  return (
    <button className={`group bg-white border border-slate-200 rounded-xl p-4 text-left transition-all shadow-sm ${styles.bg} cursor-pointer w-full`}>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${styles.icon}`}>
        <Icon size={20} />
      </div>
      <p className={`text-sm font-bold text-slate-800 transition-colors ${styles.text}`}>{label}</p>
      {description && (
        <p className="text-xs text-slate-500 mt-0.5 leading-snug">{description}</p>
      )}
    </button>
  );
}
