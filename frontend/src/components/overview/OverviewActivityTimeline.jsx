import React from 'react';
import { ArrowRight, Wallet, Wheat, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

const MOCK_ACTIVITIES = [
  {
    id: 1,
    time: '08:30',
    date: 'Hôm nay',
    type: 'Tưới nước',
    typeColor: 'bg-blue-100 text-blue-700',
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"/><line x1="8" y1="16" x2="8" y2="21"/><line x1="12" y1="19" x2="12" y2="21"/><line x1="16" y1="16" x2="16" y2="21"/></svg>
    ),
    title: 'Tưới nước vườn sầu riêng',
    location: 'Vườn sầu riêng chính',
    area: 'Khu 1',
    cost: null,
    lineColor: 'bg-blue-300',
  },
  {
    id: 2,
    time: '14:00',
    date: 'Hôm qua',
    type: 'Chi phí',
    typeColor: 'bg-emerald-100 text-emerald-700',
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
    ),
    title: 'Bón phân NPK cho ruộng lúa vụ hè thu',
    location: 'Ruộng lúa Số 3',
    area: 'Khu 2',
    cost: '2.500.000 đ',
    lineColor: 'bg-emerald-300',
  },
  {
    id: 3,
    time: '12/06',
    date: '2026',
    type: 'Chẩn đoán AI',
    typeColor: 'bg-red-100 text-red-700',
    iconBg: 'bg-red-100',
    iconColor: 'text-red-600',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
    ),
    title: 'Phát hiện sâu đục thân qua chẩn đoán AI',
    location: 'Ruộng lúa Số 2',
    area: 'Khu 2',
    cost: null,
    lineColor: 'bg-red-300',
  },
];

export default function OverviewActivityTimeline({ activities }) {
  let displayActivities = MOCK_ACTIVITIES;
  
  if (activities && activities.length > 0) {
    displayActivities = activities.map((act, idx) => {
      const dateObj = new Date(act.date);
      const isExpense = act.type === 'expense';
      const isHarvest = act.type === 'harvest';
      
      const translateType = (type) => {
        const t = (type || '').toLowerCase();
        switch (t) {
          case 'fertilizer': return 'Bón phân';
          case 'weeding': return 'Làm cỏ';
          case 'watering': return 'Tưới nước';
          case 'pest_control': return 'Phòng trừ sâu bệnh';
          case 'pesticide': return 'Phun thuốc';
          case 'pruning': return 'Cắt tỉa';
          case 'harvest': return 'Thu hoạch';
          case 'diagnosis': return 'Chẩn đoán AI';
          case 'expense': return 'Chi phí';
          case 'log': return 'Nhật ký';
          default: return 'Hoạt động canh tác';
        }
      };

      const translatedType = translateType(act.type);

      return {
        id: act._id || idx,
        time: dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        date: dateObj.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
        type: translatedType,
        typeColor: isExpense ? 'bg-amber-100 text-amber-700' : isHarvest ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700',
        iconBg: isExpense ? 'bg-amber-100' : isHarvest ? 'bg-emerald-100' : 'bg-blue-100',
        iconColor: isExpense ? 'text-amber-600' : isHarvest ? 'text-emerald-600' : 'text-blue-600',
        icon: isExpense ? <Wallet size={16} /> : isHarvest ? <Wheat size={16} /> : <Clock size={16} />,
        title: act.title,
        location: act.areaName || 'Chưa cập nhật vị trí',
        area: '',
        cost: isExpense && act.amount ? `${act.amount.toLocaleString('vi-VN')} đ` : null,
        lineColor: isExpense ? 'bg-amber-300' : isHarvest ? 'bg-emerald-300' : 'bg-blue-300',
      };
    });
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
      <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
        <p className="text-[11px] font-black uppercase tracking-widest text-slate-700">Hoạt động gần đây</p>
        <Link to="/costs-harvests" className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors">
          Xem tất cả <ArrowRight size={13} />
        </Link>
      </div>

      <div className="px-6 py-4 space-y-0 divide-y divide-slate-50">
        {displayActivities.length > 0 ? (
          displayActivities.slice(0, 5).map((act) => (
            <div key={act.id} className="flex items-start gap-4 py-4 group hover:bg-slate-50/40 -mx-6 px-6 transition-colors">
              {/* Time col */}
              <div className="shrink-0 w-12 text-right">
                <p className="text-xs font-bold text-slate-700 leading-none">{act.time}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{act.date}</p>
              </div>

              {/* Timeline connector */}
              <div className="flex flex-col items-center shrink-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${act.iconBg} ${act.iconColor} border border-slate-100 shadow-sm`}>
                  {act.icon}
                </div>
                <div className={`w-0.5 flex-1 mt-1.5 ${act.lineColor} opacity-30 min-h-[20px]`}></div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide ${act.typeColor}`}>
                    {act.type}
                  </span>
                  <p className="text-sm font-bold text-slate-800">{act.title}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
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
