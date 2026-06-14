import React from 'react';
import { MapPin, Sprout, Tag, Activity, FileText, Eye, Edit, Trash2 } from 'lucide-react';
import FieldCardIllustration from '../../assets/illustrations/field-card.svg';

export default function CultivationAreaCard({ area }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-emerald-200 transition-all group flex flex-col h-full">
      
      {/* Decorative Top with Illustration */}
      <div className="h-20 w-full bg-emerald-50 relative overflow-hidden border-b border-emerald-100/50 flex items-center justify-center">
        <img src={FieldCardIllustration} alt="Field" className="absolute opacity-40 w-full h-full object-cover mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-t from-emerald-50/90 to-transparent"></div>
        <div className="z-10 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm text-xs font-bold text-emerald-700 border border-emerald-100 inline-flex items-center">
          <Sprout size={14} className="mr-1" /> {area.cropType}
        </div>
      </div>

      {/* Header section */}
      <div className="px-5 pt-4 pb-2 flex justify-between items-start gap-2 relative">
        <h3 className="text-lg font-bold text-slate-800 leading-tight group-hover:text-emerald-700 transition-colors">{area.name}</h3>
        <div className={`shrink-0 px-2.5 py-1 text-[11px] font-bold rounded-full border ${
          area.status === 'Đang theo dõi' ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'
        }`}>
          {area.status}
        </div>
      </div>

      {/* Details section */}
      <div className="px-5 py-3 space-y-3 flex-1">
        <div className="flex items-start text-sm text-slate-600">
          <MapPin size={16} className="text-slate-400 mr-2.5 shrink-0 mt-0.5" />
          <span className="line-clamp-1">{area.location}</span>
        </div>
        
        <div className="flex items-start text-sm text-slate-600">
          <Tag size={16} className="text-slate-400 mr-2.5 shrink-0 mt-0.5" />
          <span>
            Quy mô: <span className="font-semibold text-slate-800">{area.area}</span>
            {area.trees && <span className="text-slate-500"> • {area.trees}</span>}
          </span>
        </div>

        <div className="flex items-start text-sm text-slate-600">
          <Activity size={16} className="text-slate-400 mr-2.5 shrink-0 mt-0.5" />
          <span>
            Giai đoạn: <span className="font-semibold text-slate-800">{area.stage}</span>
          </span>
        </div>

        {area.latestLog && (
          <div className="bg-slate-50 rounded-lg p-3 mt-3 border border-slate-100 flex items-start gap-2">
            <FileText size={14} className="text-emerald-500 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <span className="text-slate-700 text-xs leading-relaxed italic line-clamp-2">{area.latestLog}</span>
            </div>
          </div>
        )}
      </div>

      {/* Actions section */}
      <div className="p-4 border-t border-slate-100 grid grid-cols-3 gap-2 bg-white">
        <button className="flex items-center justify-center py-2 px-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors border border-transparent hover:border-emerald-100">
          <Eye size={14} className="mr-1.5" /> Xem
        </button>
        <button className="flex items-center justify-center py-2 px-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-blue-700 hover:bg-blue-50 transition-colors border border-transparent hover:border-blue-100">
          <Edit size={14} className="mr-1.5" /> Sửa
        </button>
        <button className="flex items-center justify-center py-2 px-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors border border-transparent hover:border-red-100">
          <Trash2 size={14} className="mr-1.5" /> Xóa
        </button>
      </div>
    </div>
  );
}
