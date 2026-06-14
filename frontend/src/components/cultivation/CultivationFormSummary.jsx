import React from 'react';
import { MapPin, Sprout, Ruler, TreeDeciduous, Info } from 'lucide-react';

const CROP_LABELS = {
  'sau-rieng': 'Sầu riêng',
  'lua': 'Lúa',
  'mi-san': 'Mì / sắn',
  'bap': 'Bắp',
};

const STAGE_LABELS = {
  'chuan-bi-dat': 'Chuẩn bị đất',
  'xuong-giong': 'Xuống giống',
  'phat-trien': 'Phát triển',
  'ra-hoa': 'Ra hoa',
  'lam-dong': 'Làm đòng',
  'thu-hoach': 'Thu hoạch',
};

/**
 * CultivationFormSummary
 * Hiển thị tóm tắt realtime từ formData.
 */
export default function CultivationFormSummary({ formData }) {
  const { name, cropType, areaSize, areaUnit, currentStage, location } = formData;

  const displayName = name?.trim() || null;
  const displayCrop = CROP_LABELS[cropType] || null;
  const displayArea = areaSize ? `${areaSize} ${areaUnit || 'ha'}` : null;
  const displayStage = STAGE_LABELS[currentStage] || null;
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
