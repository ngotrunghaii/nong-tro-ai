import React from 'react';
import { MapPin, Sprout, Ruler, TreeDeciduous, Info } from 'lucide-react';

const cropTypeOptions = [
  { label: "Sầu riêng", value: "durian" },
  { label: "Lúa", value: "rice" },
  { label: "Mì / sắn", value: "cassava" },
  { label: "Bắp", value: "corn" }
];

const stageOptions = [
  { label: "Chuẩn bị", value: "planning" },
  { label: "Ươm giống", value: "seedling" },
  { label: "Sinh trưởng", value: "growing" },
  { label: "Ra hoa", value: "flowering" },
  { label: "Thu hoạch", value: "harvesting" },
  { label: "Kết thúc vụ", value: "completed" }
];

const waterSourceOptions = [
  { label: "Nước mưa", value: "rain" },
  { label: "Giếng khoan", value: "well" },
  { label: "Kênh / mương", value: "canal" },
  { label: "Sông", value: "river" },
  { label: "Nước máy", value: "tap" },
  { label: "Khác", value: "other" }
];

const farmingMethodOptions = [
  { label: "Truyền thống", value: "traditional" },
  { label: "Hữu cơ", value: "organic" },
  { label: "VietGAP", value: "vietgap" },
  { label: "Thủy canh", value: "hydroponic" },
  { label: "Nhà kính", value: "greenhouse" },
  { label: "Khác", value: "other" }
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
  const { name, cropType, areaSize, areaUnit, currentStage, location } = formData;

  const displayName = name?.trim() || null;
  const displayCrop = getOptionLabel(cropTypeOptions, cropType, null);
  const displayArea = areaSize ? `${areaSize} ${areaUnit || 'ha'}` : null;
  const displayStage = getOptionLabel(stageOptions, currentStage, null);
  const displayLocation = location?.trim() || null;

  const rows = [
    { label: 'Tên khu canh tác', value: displayName, empty: 'Chưa nhập', icon: TreeDeciduous },
    { label: 'Loại cây trồng',   value: displayCrop, empty: 'Chưa chọn', icon: Sprout },
    { label: 'Diện tích',        value: displayArea, empty: '0 ha',       icon: Ruler },
    { label: 'Giai đoạn',        value: displayStage, empty: 'Chưa chọn', icon: Sprout },
    { label: 'Địa điểm',         value: displayLocation, empty: 'Chưa nhập', icon: MapPin },
  ];

  return (
    <div className="space-y-3">
      {rows.map(({ label, value, empty, icon: Icon }) => (
        <div key={label} className="flex justify-between items-start gap-2 text-sm">
          <span className="text-slate-500 shrink-0">{label}</span>
          <span
            className={`font-medium text-right truncate max-w-[55%] ${
              value ? 'text-slate-800' : 'text-slate-400'
            }`}
          >
            {value || empty}
          </span>
        </div>
      ))}

      {/* Note */}
      <div className="mt-3 pt-3 border-t border-slate-100">
        <div className="flex gap-2 items-start bg-blue-50 border border-blue-100 rounded-lg p-3">
          <Info size={14} className="text-blue-500 mt-0.5 shrink-0" />
          <p className="text-xs text-blue-700 leading-relaxed">
            Lưu ý: Bạn có thể cập nhật thông tin chi tiết khác sau khi tạo khu canh tác.
          </p>
        </div>
      </div>
    </div>
  );
}
