import React from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatArea, getVietnameseName } from '../../utils/formatUtils';

const MOCK_CROPS = [
  {
    name: 'Sầu riêng',
    stage: 'Ra hoa',
    pct: 68,
    barColor: '#10b981',
    bgColor: '#d1fae5',
    avatarGrad: 'from-emerald-600 to-emerald-400',
    emoji: '🌳',
    areaText: 'DT: 10.000 m²',
  },
  {
    name: 'Lúa',
    stage: 'Làm đòng',
    pct: 85,
    barColor: '#3b82f6',
    bgColor: '#dbeafe',
    avatarGrad: 'from-blue-500 to-cyan-400',
    emoji: '🌾',
    areaText: 'DT: 5.000 m²',
  },
  {
    name: 'Mì / Sắn',
    stage: 'Phát triển ổn định',
    pct: 45,
    barColor: '#f59e0b',
    bgColor: '#fef3c7',
    avatarGrad: 'from-amber-500 to-yellow-400',
    emoji: '🍠',
    areaText: null,
  },
];

export default function OverviewCropStatus({ areas }) {
  let displayCrops = MOCK_CROPS;

  const translateCropType = (type) => {
    if (!type) return 'Chưa cập nhật';
    const t = type.toLowerCase();
    if (t.includes('rice') || t.includes('lúa')) return 'Lúa';
    if (t.includes('cassava') || t.includes('mì') || t.includes('sắn')) return 'Mì / Sắn';
    if (t.includes('corn') || t.includes('maize') || t.includes('bắp')) return 'Bắp';
    if (t.includes('vegetable') || t.includes('rau')) return 'Rau màu';
    if (t.includes('fruit') || t.includes('trái')) return 'Cây ăn trái';
    return type; // Fallback to original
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

      // Handle Area Size
      let areaText = null;
      if (area.areaSize) {
        areaText = `DT: ${formatArea(area.areaSize, area.areaUnit || 'm2')}`;
      } else if (area.area && typeof area.area === 'string') {
        areaText = `DT: ${area.area}`;
      }

      let stageText = 'Đang theo dõi';
      let fakePct = 40;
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
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col">
      <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center shrink-0">
        <p className="text-[11px] font-black uppercase tracking-widest text-slate-700">Tình hình cây trồng</p>
        <Link to="/cultivation-areas" className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors">
          Xem chi tiết <ArrowRight size={13} />
        </Link>
      </div>
      <div className="px-6 py-5 space-y-6 flex-1 overflow-y-auto">
        {displayCrops.length > 0 ? (
          displayCrops.slice(0, 4).map((crop) => (
            <div key={crop.id || crop.name} className="flex gap-4">
              {/* Circular avatar */}
              <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${crop.avatarGrad} flex items-center justify-center shrink-0 shadow-sm text-lg mt-0.5`}>
                {crop.emoji}
              </div>

              {/* Info + progress */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-1.5">
                  <div>
                    <span className="text-sm font-extrabold text-slate-800 line-clamp-1">{crop.name}</span>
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
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 mb-2">
                    <MapPin size={10} />
                    <span className="line-clamp-1">{crop.location}</span>
                  </div>
                )}
                
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: crop.bgColor }}>
                    <div
                      className="h-full rounded-full transition-all duration-700 opacity-70"
                      style={{ width: `${crop.pct}%`, backgroundColor: crop.barColor }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-500 w-auto shrink-0">{crop.stage}</span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-sm text-slate-500">
            Chưa có khu canh tác nào.
          </div>
        )}
      </div>
    </div>
  );
}
