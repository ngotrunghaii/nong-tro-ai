import React, { useState } from 'react';
import DateInput from '../ui/DateInput';
import { CROP_SUGGESTIONS, cropCodeToLabel } from '../../utils/cropTypes';
import { foldText } from '../../utils/searchText';
import {
  MapPin,
  LocateFixed,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Sliders,
  X,
  RefreshCw,
} from 'lucide-react';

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
  const Input = type === 'date' ? DateInput : 'input';
  return (
    <Input
      id={id}
      type={type}
      value={value ?? ''}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base md:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30 focus:border-emerald-500 transition min-h-[44px]"
      {...rest}
    />
  );
}

function FormSelect({ id, value, onChange, children }) {
  return (
    <select
      id={id}
      value={value ?? ''}
      onChange={onChange}
      className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base md:text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30 focus:border-emerald-500 transition appearance-none cursor-pointer min-h-[44px]"
    >
      {children}
    </select>
  );
}


/* ── Crop Type Combobox ──────────────────────────────────────────────── */

function CropTypeCombobox({ id, value, onChange }) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [isTyping, setIsTyping] = React.useState(false);
  const wrapperRef = React.useRef(null);

  // Close dropdown on outside click
  React.useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
        setIsTyping(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayVal = cropCodeToLabel(value);
  const inputValue = isTyping ? search : (displayVal || '');

  const filterQuery = isTyping ? search : '';
  const filtered = CROP_SUGGESTIONS.filter((s) => foldText(s).includes(foldText(filterQuery)));

  const handleInputChange = (e) => {
    const val = e.target.value;
    setIsTyping(true);
    setSearch(val);
    onChange(val);
    if (!open) setOpen(true);
  };

  const handleFocus = () => {
    setIsTyping(false);
    setSearch('');
    setOpen(true);
  };

  const handleClick = () => {
    if (!open) {
      setIsTyping(false);
      setSearch('');
      setOpen(true);
    }
  };

  const handleBlur = () => {
    // Delay to allow click on suggestion to fire first
    setTimeout(() => {
      setOpen(false);
      setIsTyping(false);
    }, 150);
  };

  const handleSelect = (suggestion) => {
    onChange(suggestion);
    setIsTyping(false);
    setSearch('');
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <input
        id={id}
        type="text"
        autoComplete="off"
        value={inputValue}
        onClick={handleClick}
        onChange={handleInputChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder="Gõ hoặc chọn loại cây trồng"
        className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition"
      />
      {open && filtered.length > 0 && (
        <ul className="absolute z-20 left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg py-1">
          {filtered.map((s) => (
            <li
              key={s}
              onMouseDown={() => handleSelect(s)}
              className={`px-3 py-2 text-sm cursor-pointer transition-colors ${
                displayVal === s
                  ? 'bg-emerald-50 text-emerald-700 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
    </div>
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
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState(null);
  const [showAdvancedCoords, setShowAdvancedCoords] = useState(false);

  const handle = (field) => (e) => onChange(field, e.target.value);

  // Xử lý lấy vị trí GPS tự động từ trình duyệt
  const handleGetCurrentLocation = () => {
    setGeoError(null);

    if (!navigator.geolocation) {
      setGeoError('Trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const lat = parseFloat(position.coords.latitude.toFixed(6));
        const lng = parseFloat(position.coords.longitude.toFixed(6));
        onChange('latitude', lat);
        onChange('longitude', lng);
      },
      (error) => {
        setIsLocating(false);
        console.warn('Lỗi định vị Geolocation:', error);
        if (error.code === 1) {
          setGeoError('Bạn chưa cấp quyền vị trí trên trình duyệt. Vui lòng cho phép quyền vị trí hoặc tiếp tục lưu bằng địa chỉ văn bản.');
        } else if (error.code === 2) {
          setGeoError('Tín hiệu định vị không khả dụng. Bạn có thể lưu bằng địa chỉ văn bản.');
        } else if (error.code === 3) {
          setGeoError('Quá thời gian lấy vị trí. Vui lòng bấm thử lại.');
        } else {
          setGeoError('Không thể lấy vị trí hiện tại. Vui lòng nhập địa chỉ bên dưới.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  // Xóa tọa độ GPS
  const handleClearLocation = () => {
    onChange('latitude', '');
    onChange('longitude', '');
    setGeoError(null);
  };

  const hasCoordinates =
    formData.latitude !== '' &&
    formData.latitude !== null &&
    formData.latitude !== undefined &&
    formData.longitude !== '' &&
    formData.longitude !== null &&
    formData.longitude !== undefined;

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
            <CropTypeCombobox
              id="field-cropType"
              value={formData.cropType}
              onChange={(val) => onChange('cropType', val)}
            />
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
              <option value="ha">ha (Hécta)</option>
              <option value="m2">m² (Mét vuông)</option>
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
              placeholder="Ví dụ: 120"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Dùng cho cây lâu năm (sầu riêng, mít...)
            </p>
          </div>
        </div>

        {/* Row: Địa điểm & Tích hợp GPS thông minh */}
        <div className="mb-5 space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label required>Địa điểm khu canh tác</Label>
              {/* Nút bấm dùng vị trí hiện tại */}
              <button
                type="button"
                onClick={handleGetCurrentLocation}
                disabled={isLocating}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 px-2.5 py-1 rounded-lg border border-emerald-200/80 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLocating ? (
                  <>
                    <Loader2 size={13} className="animate-spin text-emerald-600" />
                    <span>Đang dò GPS...</span>
                  </>
                ) : (
                  <>
                    <LocateFixed size={13} className="text-emerald-600" />
                    <span>Dùng vị trí hiện tại</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative">
              <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                id="field-location"
                type="text"
                value={formData.location}
                onChange={handle('location')}
                placeholder="Ví dụ: Ấp Tân Lợi, xã Tân Bình, huyện Tân Châu, tỉnh Tây Ninh"
                className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition"
              />
            </div>
            <ErrorMsg msg={errors.location} />
          </div>

          {/* Trạng thái đã lấy GPS thành công */}
          {hasCoordinates && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-emerald-900 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                <span>
                  Đã tự động định vị tọa độ GPS: <strong className="font-mono font-semibold">{formData.latitude}, {formData.longitude}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleGetCurrentLocation}
                  disabled={isLocating}
                  title="Định vị lại"
                  className="p-1 hover:bg-emerald-200/60 rounded text-emerald-700 transition"
                >
                  <RefreshCw size={13} />
                </button>
                <button
                  type="button"
                  onClick={handleClearLocation}
                  title="Xóa tọa độ"
                  className="p-1 hover:bg-rose-100 rounded text-rose-600 transition"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Thông báo lỗi GPS thân thiện */}
          {geoError && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              <AlertCircle size={15} className="text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span>{geoError}</span>
              </div>
              <button
                type="button"
                onClick={() => setGeoError(null)}
                className="text-amber-600 hover:text-amber-800 font-bold ml-1"
              >
                ✕
              </button>
            </div>
          )}

          {/* Tùy chọn nâng cao: Tọa độ GPS (Collapsible) */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvancedCoords(!showAdvancedCoords)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition py-1"
            >
              <Sliders size={13} className="text-slate-400" />
              <span>Tùy chọn nâng cao (Tọa độ tự động)</span>
              {showAdvancedCoords ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>

            {showAdvancedCoords && (
              <div className="mt-2.5 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
                <p className="text-xs text-slate-500 leading-relaxed">
                  Tọa độ địa lý giúp hệ thống cung cấp dữ liệu thời tiết và khuyến cáo canh tác chính xác hơn. Bạn không cần phải nhập thủ công nếu đã bấm nút <em>"Dùng vị trí hiện tại"</em>.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Vĩ độ (Latitude) - Tự động
                    </label>
                    <FormInput
                      id="field-latitude"
                      type="number"
                      step="any"
                      value={formData.latitude !== undefined && formData.latitude !== null ? formData.latitude : ''}
                      onChange={handle('latitude')}
                      placeholder="Tự động cập nhật qua GPS (VD: 11.31)"
                    />
                    <ErrorMsg msg={errors.latitude} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Kinh độ (Longitude) - Tự động
                    </label>
                    <FormInput
                      id="field-longitude"
                      type="number"
                      step="any"
                      value={formData.longitude !== undefined && formData.longitude !== null ? formData.longitude : ''}
                      onChange={handle('longitude')}
                      placeholder="Tự động cập nhật qua GPS (VD: 106.08)"
                    />
                    <ErrorMsg msg={errors.longitude} />
                  </div>
                </div>
              </div>
            )}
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
              <option value="planning">Chuẩn bị đất / giống</option>
              <option value="seedling">Ươm cây con</option>
              <option value="growing">Sinh trưởng mạnh</option>
              <option value="flowering">Ra hoa / Đậu trái</option>
              <option value="harvesting">Thu hoạch</option>
              <option value="completed">Kết thúc vụ mùa</option>
            </FormSelect>
            <ErrorMsg msg={errors.currentStage} />
          </div>

          <div>
            <Label>Ngày bắt đầu vụ</Label>
            <FormInput
              id="field-startDate"
              type="date"
              min="1970-01-01"
              max="2100-12-31"
              value={formData.startDate}
              onChange={handle('startDate')}
            />
            <ErrorMsg msg={errors?.startDate} />
          </div>

          <div>
            <Label>Ngày dự kiến thu hoạch</Label>
            <FormInput
              id="field-expectedHarvestDate"
              type="date"
              min="1970-01-01"
              max="2100-12-31"
              value={formData.expectedHarvestDate}
              onChange={handle('expectedHarvestDate')}
            />
            <ErrorMsg msg={errors?.expectedHarvestDate} />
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
            <Label>Nguồn nước tưới</Label>
            <FormSelect
              id="field-waterSource"
              value={formData.waterSource}
              onChange={handle('waterSource')}
            >
              <option value="">Chọn nguồn nước</option>
              <option value="rain">Nước mưa</option>
              <option value="well">Giếng khoan</option>
              <option value="canal">Kênh / mương</option>
              <option value="river">Sông / suối</option>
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
              <option value="vietgap">VietGAP / GlobalGAP</option>
              <option value="hydroponic">Thủy canh</option>
              <option value="greenhouse">Nhà màng / Nhà kính</option>
              <option value="other">Khác</option>
            </FormSelect>
          </div>
        </div>

        {/* Ghi chú */}
        <div>
          <Label>Ghi chú thêm</Label>
          <div className="relative">
            <textarea
              id="field-note"
              value={formData.note}
              onChange={handle('note')}
              rows={4}
              maxLength={500}
              placeholder="Ghi chú thêm về đặc điểm đất đai, giống cây, hệ thống tưới..."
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
