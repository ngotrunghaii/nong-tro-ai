import React from 'react';
import { MapPin, MoreHorizontal, Eye, Edit, Trash2 } from 'lucide-react';
import { usePlantedDays } from '../../utils/cultivationDateUtils';

const CROP_ICON = {
  'Sầu riêng': { emoji: '🍈', bg: 'bg-emerald-100' },
  'Lúa':       { emoji: '🌾', bg: 'bg-blue-100'    },
  'Mì / sắn':  { emoji: '🌿', bg: 'bg-amber-100'   },
};

export default function CultivationAreaCard({ area, onView, onEdit, onDelete }) {
  const cropIcon = CROP_ICON[area.cropType] || { emoji: '🌱', bg: 'bg-slate-100' };
  const plantedInfo = usePlantedDays(area.startDateRaw || area.startDate);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 group flex flex-col">

      {/* ── Thumbnail ─────────────────────────────────────────── */}
      <div className="relative h-48 overflow-hidden rounded-t-2xl">
        <img
          src={area.image}
          alt={area.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Status badge */}
        <div className="absolute top-3 left-3">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold px-3 py-1 rounded-full bg-white/95 backdrop-blur-sm shadow-sm text-emerald-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
            {area.status}
          </span>
        </div>

        {/* Three-dot button */}
        <button
          className="absolute top-3 right-3 w-8 h-8 bg-white/80 hover:bg-white backdrop-blur-sm rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors shadow-sm"
          title="Thêm tùy chọn"
        >
          <MoreHorizontal size={16} />
        </button>
      </div>

      {/* ── Body ──────────────────────────────────────────────── */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Name row */}
        <div className="flex items-start gap-3 mb-2">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-xl ${cropIcon.bg}`}>
            {cropIcon.emoji}
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-extrabold text-slate-900 leading-snug group-hover:text-emerald-700 transition-colors truncate">
              {area.name}
            </h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
              <MapPin size={12} className="shrink-0 text-slate-400" />
              <span className="truncate">{area.location || 'Chưa cập nhật vị trí'}</span>
            </div>
          </div>
        </div>

        {/* 3-column data row */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">Diện tích</p>
            <p className="text-sm font-extrabold text-slate-800">{area.area || '---'}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">Cây trồng</p>
            <p className="text-sm font-extrabold text-slate-800">{area.cropType || 'Chưa cập nhật'}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">Giai đoạn</p>
            <p className="text-sm font-extrabold text-slate-800">{area.currentStage || '---'}</p>
          </div>
        </div>

        {/* Additional info row */}
        {(area.startDate || area.expectedHarvestDate || area.plantCount) && (
          <div className="flex flex-wrap gap-x-4 gap-y-2 mt-3 pt-3 border-t border-slate-50 text-xs text-slate-500">
            {area.startDate && <div><span className="font-medium text-slate-400">Bắt đầu:</span> {area.startDate}</div>}
            {plantedInfo && plantedInfo.type === 'planted' && (
              <div>
                <span className="font-medium text-slate-400">Đã trồng:</span> <span className="font-semibold text-emerald-700">{plantedInfo.days} ngày</span>
              </div>
            )}
            {plantedInfo && plantedInfo.type === 'future' && (
              <div>
                <span className="font-semibold text-amber-700">Còn {plantedInfo.days} ngày bắt đầu</span>
              </div>
            )}
            {plantedInfo && plantedInfo.type === 'invalid' && (
              <div>
                <span className="font-semibold text-rose-600">Ngày bắt đầu không hợp lệ</span>
              </div>
            )}
            {area.expectedHarvestDate && <div><span className="font-medium text-slate-400">Thu hoạch:</span> {area.expectedHarvestDate}</div>}
            {area.plantCount && <div><span className="font-medium text-slate-400">Số cây:</span> {area.plantCount}</div>}
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
          <button
            onClick={() => onView && onView(area)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
          >
            <Eye size={14} /> Xem chi tiết
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit && onEdit(area); }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
          >
            <Edit size={14} /> Sửa
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete && onDelete(area); }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors"
          >
            <Trash2 size={14} /> Xóa
          </button>
        </div>
      </div>
    </div>
  );
}
