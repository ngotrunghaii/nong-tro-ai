import React from 'react';
import { MapPin, Eye, Edit, Trash2 } from 'lucide-react';
import { usePlantedDays } from '../../utils/cultivationDateUtils';

const CROP_ICON = {
  'Sầu riêng': { emoji: '🍈', bg: 'bg-emerald-100' },
  'Lúa':       { emoji: '🌾', bg: 'bg-blue-100'    },
  'Mì / Sắn':  { emoji: '🌿', bg: 'bg-amber-100'   },
};

export default function CultivationAreaCard({ area, onView, onEdit, onDelete }) {
  const cropIcon = CROP_ICON[area.cropType] || { emoji: '🌱', bg: 'bg-slate-100' };
  const plantedInfo = usePlantedDays(area.startDateRaw || area.startDate);

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col w-full">

      {/* ── Thumbnail ─────────────────────────────────────────── */}
      <div className="relative h-40 sm:h-44 md:h-48 overflow-hidden rounded-t-2xl sm:rounded-t-3xl bg-slate-100 shrink-0">
        <img
          src={area.image}
          alt={area.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Status badge */}
        <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3">
          <span className={`inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-white/95 backdrop-blur-xs shadow-xs ${area.statusCode === 'paused' ? 'text-amber-700' : 'text-emerald-700'}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current inline-block"></span>
            {area.status}
          </span>
        </div>
      </div>

      {/* ── Body ──────────────────────────────────────────────── */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Name row */}
          <div className="flex items-start gap-2.5 sm:gap-3 mb-2">
            <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 text-lg sm:text-xl ${cropIcon.bg}`}>
              {cropIcon.emoji}
            </div>
            <div className="min-w-0 flex-1">
              <h3
                className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug group-hover:text-emerald-700 transition-colors line-clamp-2"
                title={area.name}
              >
                {area.name}
              </h3>
              <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                <MapPin size={12} className="shrink-0 text-slate-400" />
                <span className="truncate">{area.location || 'Chưa cập nhật vị trí'}</span>
              </div>
            </div>
          </div>

          {/* 3-column data row */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 mt-3 pt-3 border-t border-slate-100 text-left">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5 truncate">Diện tích</p>
              <p className="text-xs sm:text-sm font-extrabold text-slate-800 truncate" title={area.area}>{area.area || '---'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5 truncate">Cây trồng</p>
              <p className="text-xs sm:text-sm font-extrabold text-slate-800 truncate">{area.cropType || 'Chưa cập nhật'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5 truncate">Giai đoạn</p>
              <p className="text-xs sm:text-sm font-extrabold text-slate-800 truncate">{area.currentStage || '---'}</p>
            </div>
          </div>

          {/* Additional info row */}
          {(area.startDate || area.expectedHarvestDate || area.plantCount || plantedInfo) && (
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-3 pt-3 border-t border-slate-50 text-[11px] sm:text-xs text-slate-600">
              {area.startDate && (
                <div className="bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                  <span className="font-medium text-slate-400">Bắt đầu:</span> {area.startDate}
                </div>
              )}
              {plantedInfo && plantedInfo.type === 'planted' && (
                <div className="bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-md border border-emerald-200/60">
                  {plantedInfo.text}
                </div>
              )}
              {plantedInfo && plantedInfo.type === 'future' && (
                <div className="bg-amber-50 text-amber-800 font-bold px-2 py-0.5 rounded-md border border-amber-200/60">
                  {plantedInfo.text}
                </div>
              )}
              {plantedInfo && plantedInfo.type === 'invalid' && (
                <div className="bg-rose-50 text-rose-700 font-bold px-2 py-0.5 rounded-md border border-rose-200/60">
                  {plantedInfo.text}
                </div>
              )}
              {area.expectedHarvestDate && (
                <div className="bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                  <span className="font-medium text-slate-400">Thu hoạch:</span> {area.expectedHarvestDate}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action buttons (min 44x44px touch targets) */}
        <div className="flex items-center gap-1.5 sm:gap-2 mt-4 pt-3 border-t border-slate-100">
          <button
            onClick={() => onView && onView(area)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors min-h-[44px]"
            title="Xem chi tiết"
          >
            <Eye size={15} />
            <span>Xem chi tiết</span>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit && onEdit(area); }}
            className="flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors min-h-[44px] min-w-[44px]"
            title="Sửa khu canh tác"
            aria-label="Sửa"
          >
            <Edit size={15} />
            <span className="hidden sm:inline">Sửa</span>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete && onDelete(area); }}
            className="flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors min-h-[44px] min-w-[44px]"
            title="Xóa khu canh tác"
            aria-label="Xóa"
          >
            <Trash2 size={15} />
            <span className="hidden sm:inline">Xóa</span>
          </button>
        </div>
      </div>
    </div>
  );
}
