import React, { useState } from 'react';
import { Upload, ChevronDown, Loader2 } from 'lucide-react';
import apiClient from '../../services/apiClient';

// ─── Activity type: label → API enum ────────────────────────────────────────
const ACTIVITY_TYPE_ENUM = {
  'Bón phân':          'fertilizer',
  'Tưới nước':         'watering',
  'Phun thuốc':        'pesticide',
  'Kiểm tra sâu bệnh': 'pest_check',
  'Làm cỏ':            'weeding',
  'Thu hoạch':         'harvest',
  'Ghi chú':           'note',
  'Khác':              'other',
};

const ACTIVITY_TYPES = Object.keys(ACTIVITY_TYPE_ENUM);

// ─── Color maps ──────────────────────────────────────────────────────────────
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

// ─── Build default form using the first real area if available ───────────────
const buildDefault = (areas, defaultAreaId) => ({
  areaId:       defaultAreaId || (areas.length > 0 ? (areas[0].id || areas[0]._id) : ''),
  activityType: '',
  date:         new Date().toISOString().split('T')[0],
  content:      '',
  performer:    '',
  note:         '',
});

// ─── Component ───────────────────────────────────────────────────────────────

/**
 * Props:
 *   areas          — array of cultivation area objects from API
 *   defaultAreaId  — pre-selected area id (currently selected in filter)
 *   onCancel       — called when user clicks Hủy
 *   onSave         — called after successful API save (no args needed; page reloads list)
 */
export default function FarmingLogForm({ areas = [], defaultAreaId = '', onCancel, onSave }) {
  const [form, setForm]           = useState(() => buildDefault(areas, defaultAreaId));
  const [dragOver, setDragOver]   = useState(false);
  const [errors, setErrors]       = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError]   = useState('');

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (submitError)   setSubmitError('');
  };

  // ── Validate ──────────────────────────────────────────────────────────────
  const validate = () => {
    const errs = {};
    if (!form.areaId)                               errs.areaId       = 'Vui lòng chọn khu canh tác.';
    if (!form.activityType)                         errs.activityType = 'Vui lòng chọn loại hoạt động.';
    if (!form.date)                                 errs.date         = 'Vui lòng chọn ngày thực hiện.';
    if (!form.content.trim() || form.content.trim().length < 2)
                                                    errs.content      = 'Nội dung phải có ít nhất 2 ký tự.';
    return errs;
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const body = {
        activityType: ACTIVITY_TYPE_ENUM[form.activityType],
        activityDate: form.date,
        content:      form.content.trim(),
        performer:    form.performer.trim(),
        note:         form.note.trim(),
        // images: [] — upload ảnh thật sẽ bổ sung ở bước sau
      };

      await apiClient.post(
        `/cultivation-areas/${form.areaId}/farming-logs`,
        body
      );

      // Reset form về default
      setForm(buildDefault(areas, defaultAreaId));
      setErrors({});

      // Thông báo page để reload bảng
      if (onSave) onSave();
    } catch (err) {
      console.error('[FarmingLogForm] submit error:', err);
      const msg = err.response?.data?.message || 'Không thể tạo nhật ký canh tác. Vui lòng thử lại.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Cancel ────────────────────────────────────────────────────────────────
  const handleCancel = () => {
    setForm(buildDefault(areas, defaultAreaId));
    setErrors({});
    setSubmitError('');
    if (onCancel) onCancel();
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white shrink-0">
        <h2 className="text-sm font-extrabold text-slate-900">Ghi nhật ký canh tác</h2>
        <p className="text-xs text-slate-500 mt-0.5">Ghi lại hoạt động canh tác trong ngày</p>
      </div>

      {/* ── Scrollable body ──────────────────────────────────────────────────── */}
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {/* API submit error */}
          {submitError && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-xs font-semibold px-3 py-2.5 rounded-xl">
              {submitError}
            </div>
          )}

          {/* Khu canh tác */}
          <Field label="Khu canh tác" required error={errors.areaId}>
            <div className="relative">
              <select
                id="farminglog-area"
                value={form.areaId}
                onChange={(e) => handleChange('areaId', e.target.value)}
                disabled={isSubmitting}
                className={`${inputClass(errors.areaId)} appearance-none pr-8 disabled:opacity-60`}
              >
                <option value="">-- Chọn khu canh tác --</option>
                {areas.map((a) => {
                  const id = a.id || a._id;
                  return <option key={id} value={id}>{a.name}</option>;
                })}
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
                    disabled={isSubmitting}
                    onClick={() => handleChange('activityType', type)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all text-center cursor-pointer disabled:opacity-60 ${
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
              disabled={isSubmitting}
              className={`${inputClass(errors.date)} disabled:opacity-60`}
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
              disabled={isSubmitting}
              className={`${inputClass(errors.content)} resize-none disabled:opacity-60`}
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
              disabled={isSubmitting}
              className={`${inputClass(false)} disabled:opacity-60`}
            />
          </Field>

          {/* Hình ảnh minh chứng — UI giữ nguyên, chưa upload thật */}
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
              disabled={isSubmitting}
              className={`${inputClass(false)} resize-none disabled:opacity-60`}
            />
          </Field>

        </div>

        {/* ── Footer cố định ──────────────────────────────────────────────────── */}
        <div className="shrink-0 px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex gap-3">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSubmitting}
            className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-colors disabled:opacity-60"
          >
            Hủy
          </button>
          <button
            type="submit"
            id="farminglog-submit"
            disabled={isSubmitting}
            className="flex-1 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 active:bg-emerald-800 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Đang lưu...
              </>
            ) : (
              'Lưu nhật ký'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
