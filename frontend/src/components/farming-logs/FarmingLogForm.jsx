import React, { useState } from 'react';
import { Upload, ChevronDown } from 'lucide-react';

// ─── Activity type options ──────────────────────────────────────────────────
const ACTIVITY_TYPES = [
  'Bón phân',
  'Tưới nước',
  'Phun thuốc',
  'Kiểm tra sâu bệnh',
  'Làm cỏ',
  'Thu hoạch',
  'Ghi chú',
  'Khác',
];

// ─── Color map for activity type buttons (inactive) ─────────────────────────
const ACTIVITY_COLORS = {
  'Bón phân':          'border-green-200 text-green-700 bg-white hover:bg-green-50 hover:border-green-300',
  'Tưới nước':         'border-blue-200 text-blue-700 bg-white hover:bg-blue-50 hover:border-blue-300',
  'Phun thuốc':        'border-orange-200 text-orange-700 bg-white hover:bg-orange-50 hover:border-orange-300',
  'Kiểm tra sâu bệnh': 'border-red-200 text-red-600 bg-white hover:bg-red-50 hover:border-red-300',
  'Làm cỏ':            'border-purple-200 text-purple-700 bg-white hover:bg-purple-50 hover:border-purple-300',
  'Thu hoạch':         'border-emerald-200 text-emerald-700 bg-white hover:bg-emerald-50 hover:border-emerald-300',
  'Ghi chú':           'border-slate-200 text-slate-500 bg-white hover:bg-slate-50 hover:border-slate-300',
  'Khác':              'border-slate-200 text-slate-500 bg-white hover:bg-slate-50 hover:border-slate-300',
};

// ─── Color map for activity type buttons (active) ────────────────────────────
const ACTIVITY_COLORS_ACTIVE = {
  'Bón phân':          'border-green-500 text-green-800 bg-green-100 shadow-sm ring-1 ring-green-300',
  'Tưới nước':         'border-blue-500 text-blue-800 bg-blue-100 shadow-sm ring-1 ring-blue-300',
  'Phun thuốc':        'border-orange-500 text-orange-800 bg-orange-100 shadow-sm ring-1 ring-orange-300',
  'Kiểm tra sâu bệnh': 'border-red-500 text-red-700 bg-red-100 shadow-sm ring-1 ring-red-300',
  'Làm cỏ':            'border-purple-500 text-purple-800 bg-purple-100 shadow-sm ring-1 ring-purple-300',
  'Thu hoạch':         'border-emerald-500 text-emerald-800 bg-emerald-100 shadow-sm ring-1 ring-emerald-300',
  'Ghi chú':           'border-slate-400 text-slate-700 bg-slate-100 shadow-sm ring-1 ring-slate-300',
  'Khác':              'border-slate-400 text-slate-700 bg-slate-100 shadow-sm ring-1 ring-slate-300',
};

// ─── Sample areas ───────────────────────────────────────────────────────────
const SAMPLE_AREAS = [
  { value: 'vuon-mi',   label: 'Vườn mì (1.2 ha)' },
  { value: 'ruong-lua', label: 'Ruộng lúa (0.8 ha)' },
  { value: 'vuon-cam',  label: 'Vườn cam (0.5 ha)' },
];

const DEFAULT_FORM = {
  areaId: 'vuon-mi',
  activityType: '',
  date: new Date().toISOString().split('T')[0],
  content: '',
  performer: 'Nguyễn Văn A',
  note: '',
};

// ─── Shared field wrapper ────────────────────────────────────────────────────
function Field({ label, required, error, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-700">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

// ─── Shared input class ──────────────────────────────────────────────────────
const inputClass = (hasError) =>
  `w-full px-3 py-2.5 bg-white border rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition placeholder-slate-400 ${
    hasError ? 'border-red-400 bg-red-50/30' : 'border-slate-200'
  }`;

export default function FarmingLogForm({ onCancel, onSave }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [dragOver, setDragOver] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!form.areaId)          errs.areaId       = 'Vui lòng chọn khu canh tác.';
    if (!form.activityType)    errs.activityType  = 'Vui lòng chọn loại hoạt động.';
    if (!form.date)            errs.date          = 'Vui lòng chọn ngày thực hiện.';
    if (!form.content.trim())  errs.content       = 'Vui lòng nhập nội dung công việc.';
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    console.log('[FarmingLogForm] Lưu nhật ký (demo):', form);
    if (onSave) onSave(form);
    setForm(DEFAULT_FORM);
    setErrors({});
  };

  const handleCancel = () => {
    setForm(DEFAULT_FORM);
    setErrors({});
    if (onCancel) onCancel();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white shrink-0">
        <h2 className="text-sm font-extrabold text-slate-900">Ghi nhật ký canh tác</h2>
        <p className="text-xs text-slate-500 mt-0.5">Ghi lại hoạt động canh tác trong ngày</p>
      </div>

      {/* ── Scrollable body ─────────────────────────────────────────────────── */}
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {/* Khu canh tác */}
          <Field label="Khu canh tác" required error={errors.areaId}>
            <div className="relative">
              <select
                id="farminglog-area"
                value={form.areaId}
                onChange={(e) => handleChange('areaId', e.target.value)}
                className={`${inputClass(errors.areaId)} appearance-none pr-8`}
              >
                <option value="">-- Chọn khu canh tác --</option>
                {SAMPLE_AREAS.map((a) => (
                  <option key={a.value} value={a.value}>{a.label}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </Field>

          {/* Loại hoạt động */}
          <Field label="Loại hoạt động" required error={errors.activityType}>
            <div className="grid grid-cols-2 gap-2">
              {ACTIVITY_TYPES.map((type) => {
                const isActive = form.activityType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleChange('activityType', type)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all text-center cursor-pointer ${
                      isActive ? ACTIVITY_COLORS_ACTIVE[type] : ACTIVITY_COLORS[type]
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </Field>

          {/* Ngày thực hiện */}
          <Field label="Ngày thực hiện" required error={errors.date}>
            <input
              id="farminglog-date"
              type="date"
              value={form.date}
              onChange={(e) => handleChange('date', e.target.value)}
              className={inputClass(errors.date)}
            />
          </Field>

          {/* Nội dung công việc */}
          <Field label="Nội dung công việc" required error={errors.content}>
            <textarea
              id="farminglog-content"
              rows={3}
              placeholder="Mô tả chi tiết hoạt động canh tác..."
              value={form.content}
              onChange={(e) => handleChange('content', e.target.value)}
              className={`${inputClass(errors.content)} resize-none`}
            />
          </Field>

          {/* Người thực hiện */}
          <Field label="Người thực hiện">
            <input
              id="farminglog-performer"
              type="text"
              placeholder="Tên người thực hiện"
              value={form.performer}
              onChange={(e) => handleChange('performer', e.target.value)}
              className={inputClass(false)}
            />
          </Field>

          {/* Hình ảnh minh chứng */}
          <Field label="Hình ảnh minh chứng">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                console.log('[Demo] Drop files:', e.dataTransfer.files);
              }}
              className={`border-2 border-dashed rounded-xl py-5 px-4 text-center cursor-pointer transition-colors ${
                dragOver
                  ? 'border-emerald-400 bg-emerald-50'
                  : 'border-slate-200 bg-slate-50 hover:border-emerald-300 hover:bg-emerald-50/40'
              }`}
            >
              <Upload size={18} className="mx-auto text-slate-300 mb-1.5" />
              <p className="text-xs text-slate-500 font-medium">Kéo thả ảnh vào đây</p>
              <p className="text-xs text-slate-400 mt-0.5">JPG, PNG — tối đa 5MB</p>
              <span className="inline-block mt-2 text-xs font-semibold text-slate-400 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">
                Chưa hỗ trợ upload thật
              </span>
            </div>
          </Field>

          {/* Ghi chú thêm */}
          <Field label="Ghi chú thêm">
            <textarea
              id="farminglog-note"
              rows={2}
              placeholder="Thông tin bổ sung (nếu có)..."
              value={form.note}
              onChange={(e) => handleChange('note', e.target.value)}
              className={`${inputClass(false)} resize-none`}
            />
          </Field>

        </div>

        {/* ── Footer cố định ──────────────────────────────────────────────── */}
        <div className="shrink-0 px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-colors"
          >
            Hủy
          </button>
          <button
            type="submit"
            id="farminglog-submit"
            className="flex-1 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 active:bg-emerald-800 transition-colors shadow-sm"
          >
            Lưu nhật ký
          </button>
        </div>
      </form>
    </div>
  );
}
