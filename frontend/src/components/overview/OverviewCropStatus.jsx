import React from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatArea } from '../../utils/formatUtils';
import { cropCodeToLabel, cropLabelToCode } from '../../utils/cropTypes';
import { STAGE_LABELS } from '../../utils/labels';

export default function OverviewCropStatus({ areas }) {
  let displayCrops = [];

  if (areas && areas.length > 0) {
    displayCrops = areas.map((area) => {
      let emoji = '🌱';
      let avatarGrad = 'from-emerald-500 to-emerald-400';
      let bgColor = '#d1fae5';

      const crop = cropLabelToCode(area.cropType);
      if (crop === 'durian') {
        emoji = '🌳';
      } else if (crop === 'rice') {
        emoji = '🌾';
        avatarGrad = 'from-blue-500 to-cyan-400';
        bgColor = '#dbeafe';
      } else if (crop === 'cassava') {
        emoji = '🍠';
        avatarGrad = 'from-amber-500 to-yellow-400';
        bgColor = '#fef3c7';
      } else if (crop === 'corn') {
        emoji = '🌽';
        avatarGrad = 'from-yellow-400 to-amber-500';
        bgColor = '#fef08a';
      }

      let areaText = null;
      if (area.areaSize) {
        areaText = `DT: ${formatArea(area.areaSize, area.areaUnit || 'm2')}`;
      } else if (area.area && typeof area.area === 'string') {
        areaText = `DT: ${area.area}`;
      }

      return {
        id: area._id,
        name: area.name || 'Khu canh tác',
        cropType: cropCodeToLabel(area.cropType) || 'Chưa cập nhật',
        stage: STAGE_LABELS[area.currentStage] || 'Chưa cập nhật',
        isPaused: area.status === 'paused',
        bgColor,
        avatarGrad,
        emoji,
        areaText,
        location: area.location || 'Chưa cập nhật vị trí'
      };
    });
  }

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs overflow-hidden h-full flex flex-col">
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex justify-between items-center shrink-0">
        <p className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-slate-700">Tình hình cây trồng</p>
        <Link to="/cultivation-areas" className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors min-h-[36px]">
          Xem chi tiết <ArrowRight size={13} />
        </Link>
      </div>
      <div className="p-4 sm:p-5 space-y-4 flex-1 overflow-y-auto">
        {displayCrops.length > 0 ? (
          displayCrops.slice(0, 4).map((crop) => (
            <div key={crop.id || crop.name} className="flex items-start gap-3">
              {/* Circular avatar */}
              <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br ${crop.avatarGrad} flex items-center justify-center shrink-0 shadow-2xs text-base sm:text-lg mt-0.5`}>
                {crop.emoji}
              </div>

              {/* Info + stage */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <span className="text-xs sm:text-sm font-extrabold text-slate-800 line-clamp-1">{crop.name}</span>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span className="font-medium text-slate-600">{crop.cropType || crop.name}</span>
                      {crop.areaText && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span>{crop.areaText}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                
                {crop.location && crop.location !== 'Chưa cập nhật vị trí' && (
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 mb-1.5">
                    <MapPin size={10} />
                    <span className="truncate">{crop.location}</span>
                  </div>
                )}
                
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
                  <span className="text-slate-500">Giai đoạn:</span>
                  <span className="px-2 py-0.5 rounded-full font-bold text-slate-700" style={{ backgroundColor: crop.bgColor }}>{crop.stage}</span>
                  {crop.isPaused && (
                    <span className="px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-700">Tạm dừng</span>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-xs sm:text-sm text-slate-400">
            Chưa có dữ liệu mùa vụ
          </div>
        )}
      </div>
    </div>
  );
}
