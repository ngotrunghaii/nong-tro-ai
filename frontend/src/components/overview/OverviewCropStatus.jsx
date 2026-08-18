import React from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatArea, getVietnameseName } from '../../utils/formatUtils';

export default function OverviewCropStatus({ areas }) {
  let displayCrops = [];

  const translateCropType = (type) => {
    if (!type) return 'Chưa cập nhật';
    const t = type.toLowerCase();
    if (t.includes('rice') || t.includes('lúa')) return 'Lúa';
    if (t.includes('cassava') || t.includes('mì') || t.includes('sắn')) return 'Mì / Sắn';
    if (t.includes('corn') || t.includes('maize') || t.includes('bắp')) return 'Bắp';
    if (t.includes('vegetable') || t.includes('rau')) return 'Rau màu';
    if (t.includes('fruit') || t.includes('trái')) return 'Cây ăn trái';
    return type;
  };

  if (areas && areas.length > 0) {
    displayCrops = areas.map((area) => {
      let emoji = '🌱';
      let avatarGrad = 'from-emerald-500 to-emerald-400';
      let barColor = '#10b981';
      let bgColor = '#d1fae5';

      const typeStr = (area.cropType || '').toLowerCase();
      if (typeStr.includes('sầu riêng')) {
        emoji = '🌳';
      } else if (typeStr.includes('lúa') || typeStr.includes('rice')) {
        emoji = '🌾';
        avatarGrad = 'from-blue-500 to-cyan-400';
        barColor = '#3b82f6';
        bgColor = '#dbeafe';
      } else if (typeStr.includes('mì') || typeStr.includes('sắn') || typeStr.includes('cassava')) {
        emoji = '🍠';
        avatarGrad = 'from-amber-500 to-yellow-400';
        barColor = '#f59e0b';
        bgColor = '#fef3c7';
      } else if (typeStr.includes('bắp') || typeStr.includes('corn')) {
        emoji = '🌽';
        avatarGrad = 'from-yellow-400 to-amber-500';
        barColor = '#eab308';
        bgColor = '#fef08a';
      }

      let areaText = null;
      if (area.areaSize) {
        areaText = `DT: ${formatArea(area.areaSize, area.areaUnit || 'm2')}`;
      } else if (area.area && typeof area.area === 'string') {
        areaText = `DT: ${area.area}`;
      }

      let stageText;
      let fakePct;
      if (area.status === 'warning') {
        stageText = 'Cần cập nhật nhật ký';
        fakePct = 50;
      } else if (area.status === 'completed') {
        stageText = 'Đã thu hoạch';
        fakePct = 100;
      } else {
        stageText = 'Phát triển ổn định';
        fakePct = 75;
      }

      return {
        id: area._id,
        name: area.name || 'Khu canh tác',
        cropType: getVietnameseName(area.cropType) || translateCropType(area.cropType),
        stage: stageText,
        pct: fakePct,
        barColor,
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

              {/* Info + progress */}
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
                
                <div className="flex items-center gap-2 mt-1.5">
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: crop.bgColor }}>
                    <div
                      className="h-full rounded-full transition-all duration-700 opacity-80"
                      style={{ width: `${crop.pct}%`, backgroundColor: crop.barColor }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-500 shrink-0">{crop.stage}</span>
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
