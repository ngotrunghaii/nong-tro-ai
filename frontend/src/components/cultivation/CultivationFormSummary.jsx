import React from 'react';
import { MapPin, Sprout, Ruler, TreeDeciduous, Info, LocateFixed } from 'lucide-react';

const cropTypeOptions = [
  { label: "Sầu riêng", value: "durian" },
  { label: "Lúa", value: "rice" },
  { label: "Mì / sắn", value: "cassava" },
  { label: "Bắp", value: "corn" },
  { label: "Cà phê", value: "coffee" },
  { label: "Hồ tiêu", value: "pepper" },
  { label: "Rau màu", value: "vegetable" },
  { label: "Cây ăn trái khác", value: "fruit" },
  { label: "Cây trồng khác", value: "other" }
];

const stageOptions = [
  { label: "Chuẩn bị", value: "planning" },
  { label: "Ươm giống", value: "seedling" },
  { label: "Sinh trưởng", value: "growing" },
  { label: "Ra hoa", value: "flowering" },
  { label: "Thu hoạch", value: "harvesting" },
  { label: "Kết thúc vụ", value: "completed" }
];

function getOptionLabel(options, value, fallback = "Chưa chọn") {
  if (!value) return fallback;
  const option = options.find(opt => opt.value === value);
  return option ? option.label : fallback;
}

/**
 * CultivationFormSummary
 * Hiển thị tóm tắt realtime từ formData.
 */
export default function CultivationFormSummary({ formData }) {
  const { name, cropType, areaSize, areaUnit, currentStage, location, latitude, longitude } = formData;

  const displayName = name?.trim() || null;
  const displayCrop = getOptionLabel(cropTypeOptions, cropType, null);
  const displayArea = areaSize ? `${areaSize} ${areaUnit === 'm2' ? 'm²' : 'ha'}` : null;
  const displayStage = getOptionLabel(stageOptions, currentStage, null);
  const displayLocation = location?.trim() || null;

  const hasCoords =
    latitude !== '' && latitude !== null && latitude !== undefined &&
    longitude !== '' && longitude !== null && longitude !== undefined;

  const rows = [
    { label: 'Tên khu canh tác', value: displayName, empty: 'Chưa nhập', icon: TreeDeciduous },
    { label: 'Loại cây trồng',   value: displayCrop, empty: 'Chưa chọn', icon: Sprout },
    { label: 'Diện tích',        value: displayArea, empty: '0 ha',       icon: Ruler },
    { label: 'Giai đoạn',        value: displayStage, empty: 'Chưa chọn', icon: Sprout },
    { label: 'Địa điểm',         value: displayLocation, empty: 'Chưa nhập', icon: MapPin },
    {
      label: 'Định vị GPS',
      value: hasCoords ? '✓ Đã có tọa độ GPS' : 'Theo địa chỉ vườn',
      isHighlight: hasCoords,
      icon: LocateFixed
    },
  ];

  return (
    <div className="space-y-3">
      {rows.map(({ label, value, empty, isHighlight }) => (
        <div key={label} className="flex justify-between items-start gap-2 text-sm">
          <span className="text-slate-500 shrink-0">{label}</span>
          <span
            className={`font-medium text-right truncate max-w-[55%] ${
              isHighlight
                ? 'text-emerald-700 font-bold'
                : value
                ? 'text-slate-800'
                : 'text-slate-400'
            }`}
          >
            {value || empty}
          </span>
        </div>
      ))}

      {/* Note */}
      <div className="mt-3 pt-3 border-t border-slate-100">
        <div className="flex gap-2 items-start bg-emerald-50/70 border border-emerald-100 rounded-xl p-3">
          <Info size={14} className="text-emerald-600 mt-0.5 shrink-0" />
          <p className="text-xs text-emerald-800 leading-relaxed">
            Hệ thống sẽ tự động liên kết dữ liệu thời tiết và khuyến cáo canh tác theo vị trí này.
          </p>
        </div>
      </div>
    </div>
  );
}
