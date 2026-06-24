import React from 'react';
import { MapPin, Navigation } from 'lucide-react';

/* ── Reusable form primitives ────────────────────────────────────────── */

function Label({ children, required }) {
  return (
    <label className="block text-sm font-medium text-slate-700 mb-1.5">
      {children}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}

function ErrorMsg({ msg }) {
  if (!msg) return null;
  return <p className="mt-1 text-xs text-red-500">{msg}</p>;
}

function FormInput({ id, value, onChange, placeholder, type = 'text', ...rest }) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition"
      {...rest}
    />
  );
}

function FormSelect({ id, value, onChange, children }) {
  return (
    <select
      id={id}
      value={value}
      onChange={onChange}
      className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition appearance-none cursor-pointer"
    >
      {children}
    </select>
  );
}

/* ── Main Form Component ─────────────────────────────────────────────── */

/**
 * CultivationAreaForm
 * Props:
 *   formData   – form state object
 *   onChange   – (field, value) => void
 *   errors     – { field: errorString }
 */
export default function CultivationAreaForm({ formData, onChange, errors }) {
  const handle = (field) => (e) => onChange(field, e.target.value);

  return (
    <div className="space-y-6">

      {/* ── Card 1: Thông tin cơ bản ─────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-base font-bold text-slate-800 mb-5 pb-3 border-b border-slate-100">
          Thông tin cơ bản
        </h2>

        {/* Row: Tên + Loại cây */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
          <div>
            <Label required>Tên khu canh tác</Label>
            <FormInput
              id="field-name"
              value={formData.name}
              onChange={handle('name')}
              placeholder="Ví dụ: Vườn sầu riêng chính"
            />
            <ErrorMsg msg={errors.name} />
          </div>

          <div>
            <Label required>Loại cây trồng</Label>
            <FormSelect
              id="field-cropType"
              value={formData.cropType}
              onChange={handle('cropType')}
            >
              <option value="">Chọn loại cây trồng</option>
              <option value="durian">Sầu riêng</option>
              <option value="rice">Lúa</option>
              <option value="cassava">Mì / sắn</option>
              <option value="corn">Bắp</option>
            </FormSelect>
            <ErrorMsg msg={errors.cropType} />
          </div>
        </div>

        {/* Row: Diện tích + Đơn vị + Số cây */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-5">
          <div>
            <Label required>Diện tích</Label>
            <FormInput
              id="field-areaSize"
              type="number"
              min="0"
              step="0.01"
              value={formData.areaSize}
              onChange={handle('areaSize')}
              placeholder="Nhập diện tích"
            />
            <ErrorMsg msg={errors.areaSize} />
          </div>

          <div>
            <Label required>Đơn vị</Label>
            <FormSelect
              id="field-areaUnit"
              value={formData.areaUnit}
              onChange={handle('areaUnit')}
            >
              <option value="ha">ha</option>
              <option value="m2">m²</option>
            </FormSelect>
          </div>

          <div>
            <Label>Số cây</Label>
            <FormInput
              id="field-plantCount"
              type="number"
              min="0"
              value={formData.plantCount}
              onChange={handle('plantCount')}
              placeholder="Nhập số lượng cây nếu có"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Dùng cho cây lâu năm như sầu riêng
            </p>
          </div>
        </div>

        {/* Row: Địa điểm + Tọa độ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
          <div>
            <Label required>Địa điểm</Label>
            <div className="relative">
              <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                id="field-location"
                type="text"
                value={formData.location}
                onChange={handle('location')}
                placeholder="Ví dụ: Ấp Tân Lợi, xã Tân Bình, huyện..."
                className="w-full border border-slate-200 rounded-lg pl-9 pr-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition"
              />
            </div>
            <ErrorMsg msg={errors.location} />
          </div>

          <div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Vĩ độ</Label>
                <FormInput
                  id="field-latitude"
                  type="number"
                  step="any"
                  value={formData.latitude !== undefined && formData.latitude !== null ? formData.latitude : ''}
                  onChange={handle('latitude')}
                  placeholder="Ví dụ: 11.31"
                />
                <ErrorMsg msg={errors.latitude} />
              </div>
              <div>
                <Label>Kinh độ</Label>
                <div className="flex gap-2">
                  <FormInput
                    id="field-longitude"
                    type="number"
                    step="any"
                    value={formData.longitude !== undefined && formData.longitude !== null ? formData.longitude : ''}
                    onChange={handle('longitude')}
                    placeholder="Ví dụ: 106.08"
                  />
                  <button
                    type="button"
                    title="Lấy vị trí hiện tại (chỉ UI)"
                    className="shrink-0 w-10 h-10 flex items-center justify-center border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 hover:text-emerald-600 transition"
                  >
                    <Navigation size={16} />
                  </button>
                </div>
                <ErrorMsg msg={errors.longitude} />
              </div>
            </div>
          </div>
        </div>

        {/* Row: Giai đoạn + Ngày bắt đầu + Ngày thu hoạch */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <Label required>Giai đoạn hiện tại</Label>
            <FormSelect
              id="field-currentStage"
              value={formData.currentStage}
              onChange={handle('currentStage')}
            >
              <option value="">Chọn giai đoạn</option>
              <option value="planning">Chuẩn bị</option>
              <option value="seedling">Ươm giống</option>
              <option value="growing">Sinh trưởng</option>
              <option value="flowering">Ra hoa</option>
              <option value="harvesting">Thu hoạch</option>
              <option value="completed">Kết thúc vụ</option>
            </FormSelect>
            <ErrorMsg msg={errors.currentStage} />
          </div>

          <div>
            <Label>Ngày bắt đầu</Label>
            <FormInput
              id="field-startDate"
              type="date"
              value={formData.startDate}
              onChange={handle('startDate')}
            />
          </div>

          <div>
            <Label>Ngày dự kiến thu hoạch</Label>
            <FormInput
              id="field-expectedHarvestDate"
              type="date"
              value={formData.expectedHarvestDate}
              onChange={handle('expectedHarvestDate')}
            />
          </div>
        </div>
      </div>

      {/* ── Card 2: Thông tin bổ sung ─────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-base font-bold text-slate-800 mb-5 pb-3 border-b border-slate-100">
          Thông tin bổ sung
        </h2>

        {/* Row: Nguồn nước + Phương pháp */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
          <div>
            <Label>Nguồn nước</Label>
            <FormSelect
              id="field-waterSource"
              value={formData.waterSource}
              onChange={handle('waterSource')}
            >
              <option value="">Chọn nguồn nước</option>
              <option value="rain">Nước mưa</option>
              <option value="well">Giếng khoan</option>
              <option value="canal">Kênh / mương</option>
              <option value="river">Sông</option>
              <option value="tap">Nước máy</option>
              <option value="other">Khác</option>
            </FormSelect>
          </div>

          <div>
            <Label>Phương pháp canh tác</Label>
            <FormSelect
              id="field-farmingMethod"
              value={formData.farmingMethod}
              onChange={handle('farmingMethod')}
            >
              <option value="">Chọn phương pháp</option>
              <option value="traditional">Truyền thống</option>
              <option value="organic">Hữu cơ</option>
              <option value="vietgap">VietGAP</option>
              <option value="hydroponic">Thủy canh</option>
              <option value="greenhouse">Nhà kính</option>
              <option value="other">Khác</option>
            </FormSelect>
          </div>
        </div>

        {/* Ghi chú */}
        <div>
          <Label>Ghi chú</Label>
          <div className="relative">
            <textarea
              id="field-note"
              value={formData.note}
              onChange={handle('note')}
              rows={4}
              maxLength={500}
              placeholder="Ghi chú thêm về khu canh tác, đặc điểm đất, lưu ý..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition resize-none"
            />
            <span className="absolute bottom-2 right-3 text-[11px] text-slate-400 select-none">
              {(formData.note || '').length}/500
            </span>
          </div>
        </div>
      </div>

    </div>
  );
}
