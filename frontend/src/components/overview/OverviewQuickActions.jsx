import React from 'react';
import { ArrowRight, BookOpen, Wallet, CloudSun, Camera } from 'lucide-react';
import { Link } from 'react-router-dom';

const ACTIONS = [
  {
    label: 'Ghi nhật ký',
    description: 'Ghi lại hoạt động canh tác',
    path: '/farming-logs',
    accent: 'bg-emerald-50/80 border-emerald-200/90 hover:bg-emerald-100',
    iconBg: 'bg-emerald-100 text-emerald-700',
    arrowColor: 'text-emerald-600',
    icon: BookOpen,
  },
  {
    label: 'Thêm chi phí',
    description: 'Nhập khoản chi mới vào mùa vụ',
    path: '/costs-harvests',
    accent: 'bg-amber-50/80 border-amber-200/90 hover:bg-amber-100',
    iconBg: 'bg-amber-100 text-amber-700',
    arrowColor: 'text-amber-600',
    icon: Wallet,
  },
  {
    label: 'Xem thời tiết',
    description: 'Dự báo và cảnh báo canh tác',
    path: '/weather',
    accent: 'bg-blue-50/80 border-blue-200/90 hover:bg-blue-100',
    iconBg: 'bg-blue-100 text-blue-700',
    arrowColor: 'text-blue-600',
    icon: CloudSun,
  },
  {
    label: 'Chẩn đoán AI',
    description: 'Phân tích ảnh sâu bệnh hại',
    path: '/diagnosis',
    accent: 'bg-purple-50/80 border-purple-200/90 hover:bg-purple-100',
    iconBg: 'bg-purple-100 text-purple-700',
    arrowColor: 'text-purple-600',
    icon: Camera,
  },
];

export default function OverviewQuickActions() {
  return (
    <div>
      <p className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-slate-500 mb-2.5 sm:mb-3 px-0.5">
        Thao tác nhanh
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              to={action.path}
              className={`group w-full text-left rounded-2xl border p-3 sm:p-4 transition-all shadow-2xs hover:shadow-sm cursor-pointer flex flex-col justify-between min-h-[96px] sm:min-h-[110px] ${action.accent}`}
            >
              <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center mb-2 ${action.iconBg} transition-transform group-hover:scale-105 shrink-0`}>
                <Icon size={18} />
              </div>
              <div className="flex items-end justify-between gap-1.5">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-slate-800 leading-tight">{action.label}</p>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 leading-snug hidden sm:block mt-0.5 truncate">{action.description}</p>
                </div>
                <ArrowRight size={14} className={`shrink-0 ${action.arrowColor} opacity-70 group-hover:translate-x-0.5 transition-transform`} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
