import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Lightbulb,
  Map,
  Save,
} from 'lucide-react';

import CultivationAreaForm from '../components/cultivation/CultivationAreaForm';
import CultivationImageUpload from '../components/cultivation/CultivationImageUpload';
import CultivationFormSummary from '../components/cultivation/CultivationFormSummary';

/* ── Initial state ── */
const INITIAL_FORM = {
  name: '',
  cropType: '',
  areaSize: '',
  areaUnit: 'ha',
  plantCount: '',
  location: '',
  coordinates: '',
  currentStage: '',
  startDate: '',
  expectedHarvestDate: '',
  waterSource: '',
  farmingMethod: '',
  note: '',
  imageFile: null,
};

/* ── Validation ── */
function validate(data) {
  const errs = {};
  if (!data.name.trim())         errs.name         = 'Tên khu canh tác là bắt buộc';
  if (!data.cropType)            errs.cropType      = 'Loại cây trồng là bắt buộc';
  if (!data.areaSize)            errs.areaSize      = 'Diện tích là bắt buộc';
  if (!data.location.trim())     errs.location      = 'Địa điểm là bắt buộc';
  if (!data.currentStage)        errs.currentStage  = 'Giai đoạn hiện tại là bắt buộc';
  return errs;
}

/* ── Tips panel ── */
const TIPS = [
  'Điền đầy đủ thông tin giúp quản lý hiệu quả hơn',
  'Tọa độ giúp bạn xem vị trí trên bản đồ',
  'Giai đoạn cây trồng giúp hệ thống gợi ý cảnh báo phù hợp',
  'Bạn có thể chỉnh sửa thông tin sau khi tạo',
];

export default function CultivationAreaCreatePage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  /* ── Field change handler ── */
  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear lỗi khi người dùng bắt đầu sửa
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  /* ── Submit ── */
  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate(formData);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      // Scroll lên phần lỗi đầu tiên
      const firstErrField = Object.keys(errs)[0];
      document.getElementById(`field-${firstErrField}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    // Mock submit – chưa gọi API
    console.log('[CultivationAreaCreatePage] Form data sẵn sàng:', {
      ...formData,
      imageFile: formData.imageFile ? formData.imageFile.name : null,
    });

    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
    alert('✅ Đã nhập hợp lệ. Sẵn sàng nối backend.');
  };

  /* ── Cancel ── */
  const handleCancel = () => navigate('/cultivation-areas');

  return (
    <div className="max-w-7xl mx-auto space-y-6">

      {/* ── Page Header ──────────────────────────────────────────── */}
      <div className="flex flex-col gap-1">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
          <button
            type="button"
            onClick={() => navigate('/cultivation-areas')}
            className="hover:text-emerald-600 transition-colors"
          >
            Khu canh tác
          </button>
          <ChevronRight size={13} />
          <span className="text-slate-700 font-medium">Thêm mới</span>
        </div>

        {/* Title row */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition shadow-sm shrink-0"
            title="Quay lại"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 leading-tight">
              Thêm khu canh tác mới
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Điền thông tin để quản lý khu canh tác hiệu quả hơn.
            </p>
          </div>
        </div>
      </div>

      {/* ── Main 2-column layout ─────────────────────────────────── */}
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col lg:flex-row gap-6 items-start">

          {/* ── Left: Form (65–70%) ─────────────────────────────── */}
          <div className="flex-1 min-w-0 space-y-6">
            <CultivationAreaForm
              formData={formData}
              onChange={handleChange}
              errors={errors}
            />
          </div>

          {/* ── Right: Tips + Upload + Summary (30–35%) ─────────── */}
          <div className="w-full lg:w-80 xl:w-96 space-y-5 shrink-0">

            {/* Tips card */}
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb size={16} className="text-emerald-600" />
                <h3 className="text-sm font-bold text-emerald-800">Mẹo điền thông tin</h3>
              </div>
              <ul className="space-y-2">
                {TIPS.map((tip) => (
                  <li key={tip} className="flex items-start gap-2 text-sm text-emerald-700">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>

            {/* Image upload card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Ảnh khu canh tác</h3>
              <CultivationImageUpload
                value={formData.imageFile}
                onChange={(file) => handleChange('imageFile', file)}
              />
            </div>

            {/* Summary card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Tóm tắt thông tin</h3>
              <CultivationFormSummary formData={formData} />
            </div>
          </div>
        </div>

        {/* ── Action bar ───────────────────────────────────────── */}
        <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={handleCancel}
            className="px-5 py-2.5 border border-slate-200 bg-white text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50 transition"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl shadow-sm transition"
          >
            <Map size={16} />
            Tạo khu canh tác
          </button>
        </div>
      </form>

    </div>
  );
}
