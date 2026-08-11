import React from 'react';
import { ArrowRight } from 'lucide-react';

const ACTIONS = [
  {
    label: 'Ghi nhật ký',
    description: 'Ghi lại hoạt động canh tác',
    accent: 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100',
    iconBg: 'bg-emerald-100 text-emerald-600',
    arrowColor: 'text-emerald-500',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
    ),
  },
  {
    label: 'Thêm chi phí',
    description: 'Nhập khoản chi mới vào mùa vụ',
    accent: 'bg-amber-50 border-amber-200 hover:bg-amber-100',
    iconBg: 'bg-amber-100 text-amber-600',
    arrowColor: 'text-amber-500',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
    ),
  },
  {
    label: 'Xem thời tiết',
    description: 'Dự báo 7 ngày tới',
    accent: 'bg-blue-50 border-blue-200 hover:bg-blue-100',
    iconBg: 'bg-blue-100 text-blue-600',
    arrowColor: 'text-blue-500',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/></svg>
    ),
  },
  {
    label: 'Chẩn đoán AI',
    description: 'Phân tích ảnh cây trồng',
    accent: 'bg-purple-50 border-purple-200 hover:bg-purple-100',
    iconBg: 'bg-purple-100 text-purple-600',
    arrowColor: 'text-purple-500',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
    ),
  },
];

export default function OverviewQuickActions() {
  return (
    <div>
      <p className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-4 px-0.5">Thao tác nhanh</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {ACTIONS.map((action) => (
          <button
            key={action.label}
            className={`group w-full text-left rounded-2xl border p-4 sm:p-5 transition-all shadow-sm hover:shadow-md cursor-pointer ${action.accent}`}
          >
            <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center mb-3 sm:mb-4 ${action.iconBg} transition-transform group-hover:scale-110`}>
              {action.icon}
            </div>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-800 mb-0.5">{action.label}</p>
                <p className="text-[11px] text-slate-500 leading-snug hidden sm:block">{action.description}</p>
              </div>
              <ArrowRight size={16} className={`shrink-0 mt-0.5 ${action.arrowColor} opacity-60 group-hover:translate-x-0.5 transition-transform`} />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
