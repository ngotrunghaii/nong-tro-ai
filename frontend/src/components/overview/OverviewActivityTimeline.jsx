import React from 'react';
import { ArrowRight, Wallet, Wheat, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getVietnameseName, formatMoney } from '../../utils/formatUtils';

const MOCK_ACTIVITIES = [];

export default function OverviewActivityTimeline({ activities }) {
  let displayActivities = MOCK_ACTIVITIES;
  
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
        icon: isExpense ? <Wallet size={18} /> : isHarvest ? <Wheat size={18} /> : <Clock size={18} />,
        title: title,
        location: act.areaName || 'Chưa cập nhật vị trí',
        area: '',
        cost: isExpense && act.amount ? formatMoney(act.amount) : null,
        lineColor: isExpense ? 'bg-amber-300' : isHarvest ? 'bg-emerald-300' : 'bg-blue-300',
      };
    });
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
      <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
        <p className="text-xs font-black uppercase tracking-widest text-slate-700">Hoạt động gần đây</p>
        <Link to="/costs-harvests" className="text-[13px] font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors">
          Xem tất cả <ArrowRight size={14} />
        </Link>
      </div>

      <div className="px-6 py-4 space-y-0 divide-y divide-slate-50">
        {displayActivities.length > 0 ? (
          displayActivities.slice(0, 5).map((act) => (
            <div key={act.id} className="flex items-start gap-4 py-4 group hover:bg-slate-50/40 -mx-6 px-6 transition-colors">
              {/* Time col */}
              <div className="shrink-0 w-12 text-right mt-1">
                <p className="text-[13px] font-bold text-slate-700 leading-none">{act.time}</p>
                <p className="text-[11px] text-slate-400 mt-1">{act.date}</p>
              </div>

              {/* Timeline connector */}
              <div className="flex flex-col items-center shrink-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${act.iconBg} ${act.iconColor} border border-slate-100 shadow-sm`}>
                  {act.icon}
                </div>
                <div className={`w-0.5 flex-1 mt-1.5 ${act.lineColor} opacity-30 min-h-[20px]`}></div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 mt-0.5">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className={`text-[11px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide ${act.typeColor}`}>
                    {act.type}
                  </span>
                  <p className="text-[15px] font-bold text-slate-800">{act.title}</p>
                </div>
                <div className="flex items-center gap-2 text-[13px] text-slate-500">
                  <span>{act.location}</span>
                  {act.area && <span className="text-slate-300">•</span>}
                  {act.area && <span>{act.area}</span>}
                </div>
              </div>

              {/* Cost */}
              {act.cost && (
                <div className="shrink-0 text-sm font-extrabold text-slate-700 whitespace-nowrap">
                  {act.cost}
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-sm text-slate-500">
            Chưa có hoạt động nào được ghi nhận.
          </div>
        )}
      </div>
    </div>
  );
}
