import React from 'react';
import { ArrowRight, Wallet, Wheat, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getVietnameseName, formatMoney } from '../../utils/formatUtils';

export default function OverviewActivityTimeline({ activities }) {
  let displayActivities = [];
  
  if (activities && activities.length > 0) {
    displayActivities = activities.map((act, idx) => {
      const dateObj = new Date(act.date);
      const isExpense = act.type === 'expense';
      const isHarvest = act.type === 'harvest';
      
      const translateType = (type) => {
        return getVietnameseName(type) || type;
      };

      const translatedType = translateType(act.type);

      let title = act.title;
      if (act.type === 'expense' && title.includes('Chi phí:')) {
        const cat = title.split('Chi phí:')[1].trim();
        title = `Thêm chi phí ${getVietnameseName(cat).toLowerCase()}`;
      } else if (act.type === 'log') {
        title = `${getVietnameseName(act.title)} cho ${act.areaName || 'khu canh tác'}`;
      } else if (act.type === 'harvest') {
        title = `Ghi nhận thu hoạch ${act.areaName || ''}`;
      }

      return {
        id: act._id || idx,
        time: dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        date: dateObj.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
        type: translatedType,
        typeColor: isExpense ? 'bg-amber-100 text-amber-700' : isHarvest ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700',
        iconBg: isExpense ? 'bg-amber-100' : isHarvest ? 'bg-emerald-100' : 'bg-blue-100',
        iconColor: isExpense ? 'text-amber-600' : isHarvest ? 'text-emerald-600' : 'text-blue-600',
        icon: isExpense ? <Wallet size={16} /> : isHarvest ? <Wheat size={16} /> : <Clock size={16} />,
        title: title,
        location: act.areaName || 'Chưa cập nhật vị trí',
        area: '',
        cost: isExpense && act.amount ? formatMoney(act.amount) : null,
        lineColor: isExpense ? 'bg-amber-300' : isHarvest ? 'bg-emerald-300' : 'bg-blue-300',
      };
    });
  }

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs overflow-hidden h-full">
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex justify-between items-center">
        <p className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-slate-700">Hoạt động gần đây</p>
        <Link to="/costs-harvests" className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors min-h-[36px]">
          Xem tất cả <ArrowRight size={13} />
        </Link>
      </div>

      <div className="px-3.5 sm:px-6 py-2 space-y-0 divide-y divide-slate-50">
        {displayActivities.length > 0 ? (
          displayActivities.slice(0, 5).map((act) => (
            <div key={act.id} className="flex items-start gap-2.5 sm:gap-4 py-3 sm:py-4 group hover:bg-slate-50/40 -mx-3.5 px-3.5 sm:-mx-6 sm:px-6 transition-colors">
              {/* Time col */}
              <div className="shrink-0 w-10 sm:w-12 text-right mt-0.5">
                <p className="text-xs sm:text-[13px] font-bold text-slate-700 leading-none">{act.time}</p>
                <p className="text-[10px] sm:text-[11px] text-slate-400 mt-1">{act.date}</p>
              </div>

              {/* Timeline icon */}
              <div className="flex flex-col items-center shrink-0">
                <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center ${act.iconBg} ${act.iconColor} border border-slate-100 shadow-2xs`}>
                  {act.icon}
                </div>
                <div className={`w-0.5 flex-1 mt-1 ${act.lineColor} opacity-30 min-h-[16px]`}></div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wide ${act.typeColor}`}>
                    {act.type}
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-slate-800 line-clamp-1">{act.title}</p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-500">
                  <span className="truncate">{act.location}</span>
                </div>
              </div>

              {/* Cost */}
              {act.cost && (
                <div className="shrink-0 text-xs sm:text-sm font-extrabold text-slate-700 whitespace-nowrap pl-1">
                  {act.cost}
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-xs sm:text-sm text-slate-400">
            Chưa có hoạt động gần đây
          </div>
        )}
      </div>
    </div>
  );
}
